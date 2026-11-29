(function () {
  'use strict';
  const { clamp, lerp, phase, smooth } = globalThis.KurokoModel;
  const root = document.documentElement;
  const object = document.querySelector('#object');
  const work = document.querySelector('#work');
  const objectPin = object.querySelector('.scene-pin');
  const workPin = work.querySelector('.scene-pin');
  const source = object.querySelector('.object-capture > img');
  const screen = work.querySelector('#kizami .flow-screen');
  const video = screen.querySelector('video');
  const filmCaption = work.querySelector('#kizami figcaption');
  const flowWindow = work.querySelector('.flow-window');
  const footer = work.querySelector('.flow-footer');
  const transfer = document.createElement('img');
  transfer.id = 'kizami-transfer';
  transfer.className = 'kizami-transfer';
  transfer.alt = '';
  transfer.setAttribute('aria-hidden', 'true');
  transfer.hidden = true;
  document.body.append(transfer);
  let active = false;
  let geometry = null;
  let frame = 0;
  let lastTime = 0;
  let targetProgress = 0;
  let visualProgress = 0;
  let previousProgress = null;
  let position = null;

  function measure() {
    const from = source.getBoundingClientRect();
    const to = screen.getBoundingClientRect();
    const fromStyle = getComputedStyle(source);
    const toStyle = getComputedStyle(screen);
    geometry = {
      from: { left: from.left, top: from.top - objectPin.getBoundingClientRect().top, width: from.width, height: from.height, stroke: parseFloat(fromStyle.outlineWidth), outset: parseFloat(fromStyle.outlineOffset) },
      to: { left: to.left, top: to.top - workPin.getBoundingClientRect().top, width: to.width, height: to.height, stroke: parseFloat(toStyle.outlineWidth), outset: parseFloat(toStyle.outlineOffset) }
    };
    transfer.style.width = `${geometry.from.width}px`;
    transfer.style.height = `${geometry.from.height}px`;
  }

  function holdFrame() {
    video.pause();
    if (video.readyState >= 2) {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      source.src = canvas.toDataURL('image/png');
    }
    transfer.src = source.src;
  }

  function setActive(next) {
    if (next === active) return;
    active = next;
    if (active) {
      holdFrame();
      measure();
    }
    root.classList.toggle('is-transferring', active);
    transfer.hidden = !active;
    flowWindow.inert = active;
    footer.inert = active;
    if (!active) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      objectPin.style.removeProperty('transform');
      objectPin.style.removeProperty('opacity');
      workPin.style.removeProperty('transform');
      workPin.style.removeProperty('opacity');
      filmCaption.style.removeProperty('opacity');
      geometry = null;
    }
    document.dispatchEvent(new CustomEvent('kuroko:handoff', { detail: { active } }));
  }

  function paint() {
    if (!geometry) measure();
    const travel = smooth(visualProgress);
    const { from, to } = geometry;
    const left = lerp(from.left, to.left, travel);
    const top = lerp(from.top, to.top, travel);
    const scale = lerp(1, to.width / from.width, travel);
    transfer.dataset.progress = String(visualProgress);
    transfer.dataset.target = String(targetProgress);
    transfer.dataset.settled = String(visualProgress === targetProgress);
    transfer.style.transform = `translate3d(${left}px,${top}px,0) scale(${scale})`;
    transfer.style.outlineWidth = `${lerp(from.stroke,to.stroke,travel) / scale}px`;
    transfer.style.outlineOffset = `${lerp(from.outset,to.outset,travel) / scale}px`;
    objectPin.style.transform = `translate3d(0,${Math.max(0,position.scroll - position.start)}px,0)`;
    objectPin.style.opacity = String(1 - phase(visualProgress, .04, .36));
    workPin.style.transform = `translate3d(0,${Math.min(0,position.scroll - position.top)}px,0)`;
    workPin.style.opacity = String(phase(visualProgress, .42, .88));
    filmCaption.style.opacity = String(phase(visualProgress, .88, 1));
  }

  function animate(now) {
    frame = 0;
    if (!active) return;
    const delta = Math.max(0,now - lastTime);
    lastTime = now;
    visualProgress = lerp(visualProgress,targetProgress,1 - Math.exp(-delta / 60));
    if (Math.abs(visualProgress - targetProgress) < .0001) visualProgress = targetProgress;
    paint();
    if (visualProgress === targetProgress) {
      if (position.progress < 0 || position.progress >= 1) setActive(false);
    } else frame = requestAnimationFrame(animate);
  }

  document.addEventListener('kuroko:frame', event => {
    const { scroll, viewport, layout, reduced } = event.detail;
    const scene = layout.find(item => item.element === work);
    const start = scene.top - viewport.height;
    const progress = (scroll - start) / viewport.height;
    const prior = previousProgress;
    previousProgress = progress;
    position = { scroll, start, top: scene.top, progress };
    if (reduced || root.classList.contains('is-linear') || progress < -.15 || progress > 1.6) {
      setActive(false);
      return;
    }
    targetProgress = clamp(progress);
    if (!active) {
      if (progress < 0 || progress >= 1) return;
      visualProgress = prior !== null && prior >= 1 ? 1 : prior !== null && prior <= 0 ? 0 : targetProgress;
      setActive(true);
    }
    paint();
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  });

  addEventListener('resize', () => { geometry = null; }, { passive: true });
  document.fonts.ready.then(() => { geometry = null; globalThis.KurokoStory.requestFrame(); });
}());