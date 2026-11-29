(function () {
  'use strict';
  const { phase, progressAt, lerp, clamp } = globalThis.KurokoModel;
  const scene = document.querySelector('#intent');
  const field = scene.querySelector('.brief-field');
  const heading = scene.querySelector('#intent-title');
  const words = [...scene.querySelectorAll('.brief-word')];
  const slots = [...scene.querySelectorAll('.brief-slot')];
  const parts = [...scene.querySelectorAll('.brief-decision')];
  const tracks = [...scene.querySelectorAll('.brief-track')];
  const reveals = [[.2,.54],[.32,.68],[.44,.82]];
  let geometry = [];
  let measuredLinear;
  const cursor = document.createElement('span');
  cursor.className = 'brief-caret';
  cursor.setAttribute('aria-hidden','true');
  cursor.hidden = true;
  field.append(cursor);
  const segmenter = new Intl.Segmenter('en',{ granularity: 'grapheme' });
  const walker = document.createTreeWalker(heading,NodeFilter.SHOW_TEXT);
  const glyphs = [];
  let node;
  let scheduled = 120;
  while ((node = walker.nextNode())) {
    for (const { segment, index } of segmenter.segment(node.textContent)) {
      const range = document.createRange();
      range.setStart(node,index);
      range.setEnd(node,index + segment.length);
      glyphs.push({ range, at: scheduled, parent: node.parentElement });
      scheduled += segment === ',' ? 180 : segment === ' ' ? 20 : 34;
    }
  }
  const spoken = [...heading.childNodes].map(child => child.nodeName === 'BR' ? ' ' : child.textContent).join('').replace(/\s+/g,' ').trim();
  heading.setAttribute('aria-label',spoken);
  heading.dataset.typing = 'pending';
  heading.dataset.typedCount = '0';
  heading.style.clipPath = 'inset(0 100% 0 0)';
  let typeBoxes = [];
  let typeMetrics;
  let typed = 0;
  let elapsed = 0;
  let previousTime = null;
  let typeFrame = 0;
  let typeVisible = false;
  let typeComplete = false;
  let fontsReady = false;

  function drawTyping() {
    if (typeComplete || !typeMetrics || !typeBoxes.length) return;
    const box = typeBoxes[Math.max(0,typed - 1)];
    const row = Math.max(0,Math.floor((box.top + box.height / 2) / typeMetrics.lineHeight));
    const top = row * typeMetrics.lineHeight;
    const bottom = Math.min(typeMetrics.height,(row + 1) * typeMetrics.lineHeight);
    const right = typed ? clamp(box.right + .5,0,typeMetrics.width) : 0;
    heading.style.clipPath = typed ? `polygon(0 0,100% 0,100% ${top}px,${right}px ${top}px,${right}px ${bottom}px,0 ${bottom}px)` : 'inset(0 100% 0 0)';
    heading.dataset.typedCount = String(typed);
    cursor.style.height = `${typeMetrics.fontSize * .9}px`;
    cursor.style.backgroundColor = box.color;
    cursor.style.transform = `translate3d(${typeMetrics.left + Math.min(typed ? right : box.left,typeMetrics.width - 2)}px,${typeMetrics.top + top + (typeMetrics.lineHeight - typeMetrics.fontSize * .9) / 2}px,0)`;
  }

  function finishTyping() {
    if (typeComplete) return;
    typeComplete = true;
    typed = glyphs.length;
    heading.dataset.typing = 'complete';
    heading.dataset.typedCount = String(typed);
    heading.style.removeProperty('clip-path');
    cursor.hidden = true;
    if (typeFrame) cancelAnimationFrame(typeFrame);
    typeFrame = 0;
    globalThis.KurokoStory.requestFrame();
  }

  function type(now) {
    typeFrame = 0;
    if (previousTime !== null) elapsed += now - previousTime;
    previousTime = now;
    const count = glyphs.filter(glyph => glyph.at <= elapsed).length;
    if (count !== typed) { typed = count; drawTyping(); }
    if (typed === glyphs.length) finishTyping();
    else typeFrame = requestAnimationFrame(type);
  }

  function syncTyping() {
    if (typeComplete) return;
    const running = fontsReady && typeVisible && !document.documentElement.classList.contains('is-ai') && document.visibilityState === 'visible' && !document.querySelector('dialog[open]');
    cursor.hidden = !running;
    if (running && !typeFrame) {
      heading.dataset.typing = 'typing';
      previousTime = null;
      drawTyping();
      typeFrame = requestAnimationFrame(type);
    } else if (!running && typeFrame) {
      cancelAnimationFrame(typeFrame);
      typeFrame = 0;
      previousTime = null;
    }
  }

  function measure() {
    measuredLinear = document.documentElement.classList.contains('is-linear');
    const transforms = words.map(word => word.style.transform);
    words.forEach(word => { word.style.transform = ''; });
    geometry = words.map((word,index) => {
      const from = word.getBoundingClientRect();
      const to = slots[index].getBoundingClientRect();
      return { left: to.left - from.left, top: to.top - from.top, scale: to.width / from.width };
    });
    const headingBounds = heading.getBoundingClientRect();
    const fieldBounds = field.getBoundingClientRect();
    const style = getComputedStyle(heading);
    typeMetrics = { left: headingBounds.left - fieldBounds.left, top: headingBounds.top - fieldBounds.top, width: headingBounds.width, height: headingBounds.height, lineHeight: parseFloat(style.lineHeight), fontSize: parseFloat(style.fontSize) };
    typeBoxes = [];
    for (const glyph of glyphs) {
      const bounds = glyph.range.getBoundingClientRect();
      typeBoxes.push(bounds.height ? { left: bounds.left - headingBounds.left, top: bounds.top - headingBounds.top, right: bounds.right - headingBounds.left, height: bounds.height, color: getComputedStyle(glyph.parent).color } : typeBoxes.at(-1));
    }
    words.forEach((word,index) => { word.style.transform = transforms[index]; });
    drawTyping();
    globalThis.KurokoStory.requestFrame();
  }

  document.addEventListener('kuroko:frame', event => {
    const { scroll, viewport, layout, reduced } = event.detail;
    const entry = layout.find(item => item.element === scene);
    const linear = reduced || document.documentElement.classList.contains('is-linear');
    if (linear !== measuredLinear) measure();
    const position = progressAt(scroll, entry.top, entry.height, viewport.height);
    typeVisible = scroll >= entry.top - viewport.height * .3 && scroll < entry.top + viewport.height;
    if (linear || position > .08) finishTyping();
    syncTyping();
    const progress = linear ? 1 : typeComplete ? position : 0;
    field.style.setProperty('--brief-glue', String(linear ? 1 : 1 - phase(progress,.03,.19)));
    field.style.setProperty('--brief-title', String(phase(progress,.48,.78)));
    field.style.setProperty('--brief-playhead', `${8 + phase(progress,.28,.9) * 84}%`);
    const travel = phase(progress,.14,.7);
    const fit = phase(progress,.02,.24);
    words.forEach((word,index) => {
      const reveal = linear ? 1 : phase(progress, ...reveals[index]);
      const rect = geometry[index];
      word.style.transform = linear || !rect ? '' : `translate3d(${rect.left * travel}px,${rect.top * travel}px,0) scale(${lerp(1,rect.scale,fit)})`;
      word.style.setProperty('--brief-reveal', String(linear ? 0 : reveal));
      parts[index].style.setProperty('--brief-reveal', String(reveal));
    });
    const alignment = linear ? 1 : phase(progress,.08,.48);
    tracks.forEach((track,index) => { track.style.transform = `translateX(${(index - 1.5) * 10 * (1 - alignment)}px)`; });
  });

  addEventListener('resize', measure, { passive: true });
  document.addEventListener('visibilitychange',syncTyping);
  document.addEventListener('kuroko:representation',syncTyping);
  new MutationObserver(syncTyping).observe(document.body,{ subtree: true, attributes: true, attributeFilter: ['open'] });
  document.fonts.ready.then(() => { fontsReady = true; measure(); syncTyping(); });
  measure();
}());