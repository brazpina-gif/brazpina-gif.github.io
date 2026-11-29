(function () {
  'use strict';
  const { lerp, smooth, clamp, phase } = globalThis.KurokoModel;
  const { promptInputs } = globalThis.KurokoSystem;
  const root = document.documentElement;
  const origin = document.querySelector('#intent .scene-pin');
  const destination = document.querySelector('#system .scene-pin');
  const sources = [...origin.querySelectorAll('.brief-word')];
  const targets = [...destination.querySelectorAll('.project-input-label')];
  const pane = destination.querySelector('.execution-scroll');
  const transfer = document.createElement('div');
  transfer.id = 'prompt-transfer';
  transfer.className = 'prompt-transfer';
  transfer.setAttribute('aria-hidden','true');
  transfer.hidden = true;
  const words = sources.map(source => {
    const word = document.createElement('span');
    word.className = 'prompt-transfer-word';
    word.textContent = source.textContent;
    transfer.append(word);
    return word;
  });
  document.body.append(transfer);
  const links = document.createElement('canvas');
  links.id = 'prompt-connections';
  links.className = 'prompt-links';
  links.setAttribute('aria-hidden','true');
  destination.prepend(links);
  const context = links.getContext('2d');
  let active = false;
  let geometry = null;

  function drawLinks() {
    links.hidden = document.querySelector('#execution-panel').hidden;
    if (links.hidden) return;
    const bounds = destination.getBoundingClientRect();
    const clip = pane.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1,2);
    links.width = Math.round(bounds.width * scale);
    links.height = Math.round(bounds.height * scale);
    context.setTransform(scale,0,0,scale,0,0);
    const selection = destination.querySelector('[data-prompt-input][aria-pressed="true"]')?.dataset.promptInput;
    const routes = [];
    const endpoints = [];
    promptInputs.forEach((input,index) => {
      if (selection && selection !== input.id) return;
      const source = targets[index].getBoundingClientRect();
      const owners = selection ? input.owners : input.owners.slice(0,1);
      for (const owner of owners) {
        const target = destination.querySelector(`[data-task="${owner}"] .node-input`).getBoundingClientRect();
        if (target.left < clip.left || target.right > clip.right || target.top < clip.top || target.bottom > clip.bottom) continue;
        const start = { x: source.left + source.width / 2 - bounds.left, y: source.bottom + 8 - bounds.top };
        const end = { x: target.left + target.width / 2 - bounds.left, y: target.top + target.height / 2 - bounds.top };
        const bridge = clip.top - bounds.top + 10;
        const path = globalThis.KurokoNodeGraph.roundedPath([start,{x:start.x,y:bridge},{x:end.x-16,y:bridge},{x:end.x-16,y:end.y},end]);
        context.strokeStyle = input.color;
        context.globalAlpha = selection ? .6 : .3;
        context.lineWidth = 1;
        context.stroke(new Path2D(path));
        routes.push({ input: input.id, owner });
        endpoints.push({ owner, path });
      }
    });
    links.dataset.routes = JSON.stringify(routes);
    links.dataset.endpoints = JSON.stringify(endpoints);
    links.hidden = routes.length === 0;
  }

  function measure() {
    const originBounds = origin.getBoundingClientRect();
    const destinationBounds = destination.getBoundingClientRect();
    geometry = sources.map((source,index) => {
      const from = source.getBoundingClientRect();
      const to = targets[index].getBoundingClientRect();
      const style = getComputedStyle(source);
      const scale = new DOMMatrixReadOnly(style.transform).a;
      Object.assign(words[index].style, {
        width: `${from.width}px`, height: `${from.height}px`,
        fontFamily: style.fontFamily, fontWeight: style.fontWeight,
        fontSize: `${parseFloat(style.fontSize) * scale}px`,
        lineHeight: `${from.height}px`, color: style.color
      });
      return {
        from: { left: from.left, top: from.top - originBounds.top, width: from.width },
        to: { left: to.left, top: to.top - destinationBounds.top, width: to.width }
      };
    });
  }

  function setActive(next) {
    if (active === next) return;
    active = next;
    if (active) measure();
    root.classList.toggle('is-prompt-transferring',active);
    transfer.hidden = !active;
    destination.inert = active;
    if (!active) {
      origin.style.removeProperty('transform');
      origin.style.removeProperty('opacity');
      destination.style.removeProperty('transform');
      destination.style.removeProperty('opacity');
      links.style.removeProperty('opacity');
      geometry = null;
    }
    document.dispatchEvent(new CustomEvent('kuroko:prompt-handoff',{ detail: { active } }));
  }

  document.addEventListener('kuroko:frame',event => {
    const { scroll, viewport, layout, reduced } = event.detail;
    const scene = layout.find(item => item.element.id === 'system');
    const start = scene.top - viewport.height;
    const progress = (scroll - start) / viewport.height;
    setActive(!reduced && !root.classList.contains('is-linear') && progress >= 0 && progress < 1);
    if (!active) return;
    if (!geometry) measure();
    const travel = smooth(clamp(progress));
    transfer.dataset.progress = String(progress);
    transfer.style.setProperty('--prompt-line',String(1 - phase(progress,.7,1)));
    words.forEach((word,index) => {
      const { from, to } = geometry[index];
      word.style.transform = `translate3d(${lerp(from.left,to.left,travel)}px,${lerp(from.top,to.top,travel)}px,0) scale(${lerp(1,to.width / from.width,travel)})`;
    });
    origin.style.transform = `translate3d(0,${scroll - start}px,0)`;
    origin.style.opacity = String(1 - phase(progress,.04,.36));
    destination.style.transform = `translate3d(0,${scroll - scene.top}px,0)`;
    destination.style.opacity = String(phase(progress,.42,.88));
    links.style.opacity = String(phase(progress,.95,1));
  });

  document.addEventListener('kuroko:project-view',drawLinks);
  document.addEventListener('kuroko:prompt-input',drawLinks);
  pane.addEventListener('scroll',drawLinks,{ passive: true });
  new ResizeObserver(drawLinks).observe(destination);
  addEventListener('resize',() => { geometry = null; drawLinks(); },{ passive: true });
  document.fonts.ready.then(() => { geometry = null; drawLinks(); globalThis.KurokoStory.requestFrame(); });
  drawLinks();
}());