(function () {
  'use strict';
  const { projects, stepAtTime, originLabel } = globalThis.KurokoFlows;
  const media = globalThis.KurokoFlowMedia.map(recording => ({ ...recording, ...projects.find(project => project.id === recording.id) }));
  const { galleryPosition, progressAt, clamp } = globalThis.KurokoModel;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.querySelector('#work');
  const reel = document.querySelector('#flow-reel');
  const dialog = document.querySelector('#flow-dialog');
  const inspectVideo = document.querySelector('#flow-inspect-video');
  const inspectPoster = document.querySelector('#flow-inspect-poster');
  const inspectToggle = document.querySelector('#flow-inspect-toggle');
  const inspectRange = document.querySelector('#flow-inspect-range');
  const controllers = [];
  let activeIndex = 0;
  let frameData;
  let inspected = null;
  let inspectPending = false;
  let paused = false;
  let transferring = false;
  let aiVersion = false;
  const clock = value => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
  const icon = name => `<img class="icon" src="assets/icons/${name}.svg" width="24" height="24" alt="">`;

  for (const [index, item] of media.entries()) {
    const article = document.createElement('article');
    article.className = 'flow-piece';
    article.id = item.id;
    article.dataset.project = item.id;
    article.innerHTML = `<div class="flow-heading"><h3>${item.name}</h3><p>${item.thesis}</p><span class="flow-origin mono" data-origin="${item.origin}">${originLabel(item)}</span></div>
      <figure class="flow-film"><button type="button" class="flow-screen" aria-label="Expand ${item.name} recorded flow"><img src="${item.poster}" alt="${item.name}: ${item.journey.join(', ')}. Actual recorded application flow." width="${item.width}" height="${item.height}" loading="lazy" decoding="async"><video class="flow-video" data-src="${item.mp4}" data-fallback="${item.webm}" poster="${item.poster}" width="${item.width}" height="${item.height}" playsinline muted loop preload="none" aria-hidden="true" hidden></video></button><figcaption class="mono">${item.origin === 'studio-built' ? 'iOS simulator' : 'Web application'} / Recorded interaction</figcaption></figure>
      <div class="flow-observer"><ol class="flow-steps">${item.steps.map((step, stepIndex) => `<li><button type="button" data-step="${stepIndex}" aria-label="${item.name}: ${step.label}"><span class="flow-step-label">${step.label}</span><small>${clock(step.start)}</small></button></li>`).join('')}</ol><div class="flow-receipt"><span class="mono">video.currentTime</span><pre class="mono"><code data-receipt></code></pre><p class="mono quiet">${item.origin === 'studio-evolved' ? 'Isolated session / Demo data' : 'Native build / Synthetic fixture'}</p></div></div>
      <div class="flow-transport"><button type="button" class="icon-button" data-play aria-label="Play ${item.name} flow" title="Play ${item.name} flow">${icon('play')}</button><label class="flow-scrub"><span class="visually-hidden">${item.name} recording position</span><input type="range" min="0" max="${item.duration}" value="0" step="0.05" aria-label="${item.name} recording position"></label><span class="mono flow-clock">00:00 / ${clock(item.duration)}</span><button type="button" class="icon-button" data-expand aria-label="Expand ${item.name} recorded flow" title="Expand recorded flow">${icon('zoom_in')}</button></div>`;
    reel.append(article);
    const controller = { item, article, video: article.querySelector('video'), toggle: article.querySelector('[data-play]'), range: article.querySelector('input'), inView: false, pending: false, failed: false, fallback: false, reducedTime: 0, desired: false };
    controllers.push(controller);
    controller.video.muted = true;
    controller.toggle.addEventListener('click', () => { paused = !controller.video.paused; sync(); });
    article.querySelectorAll('.flow-screen,[data-expand]').forEach(button => button.addEventListener('click', () => inspect(controller)));
    article.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => seek(controller, item.steps[Number(button.dataset.step)].start)));
    controller.range.addEventListener('input', () => seek(controller, Number(controller.range.value)));
    controller.video.addEventListener('timeupdate', () => read(controller));
    controller.video.addEventListener('loadeddata', () => { controller.video.classList.add('is-ready'); read(controller); });
    controller.video.addEventListener('play', () => read(controller));
    controller.video.addEventListener('pause', () => read(controller));
    controller.video.addEventListener('error', () => {
      if (!controller.fallback) { controller.fallback = true; controller.pending = false; controller.video.src = item.webm; controller.video.load(); }
      else controller.failed = true;
      sync();
    });
    read(controller);
  }

  function load(controller) {
    if (!controller.video.hasAttribute('src')) controller.video.src = controller.item.mp4;
  }

  function seek(controller, time) {
    if (reduced.matches) {
      controller.reducedTime = time;
      controller.article.querySelector('.flow-screen>img').src = controller.item.steps[stepAtTime(controller.item.steps, time)].poster;
      read(controller);
      return;
    }
    load(controller);
    const apply = () => { controller.video.currentTime = clamp(time, 0, controller.item.duration - 0.05); read(controller); };
    if (controller.video.readyState) apply();
    else controller.video.addEventListener('loadedmetadata', apply, { once: true });
  }

  function read(controller) {
    const { item, article, video } = controller;
    const time = reduced.matches ? controller.reducedTime : video.currentTime;
    const step = stepAtTime(item.steps, time);
    article.querySelectorAll('[data-step]').forEach(button => {
      const selected = Number(button.dataset.step) === step;
      button.classList.toggle('is-active', selected);
      if (selected) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
    });
    article.querySelector('[data-receipt]').textContent = `source: ${item.origin === 'studio-built' ? 'native' : 'web'}\nframe:  ${String(Math.floor(time * 30)).padStart(4, '0')}\nstep:   ${String(step + 1).padStart(2, '0')} / ${String(item.steps.length).padStart(2, '0')}\nstate:  ${reduced.matches ? 'still frame' : video.paused ? 'paused' : 'playing'}`;
    article.querySelector('.flow-clock').textContent = `${clock(time)} / ${clock(item.duration)}`;
    controller.range.value = String(time);
    const command = `${video.paused ? 'Play' : 'Pause'} ${item.name} flow`;
    controller.toggle.setAttribute('aria-label', command);
    controller.toggle.title = command;
    controller.toggle.innerHTML = icon(video.paused ? 'play' : 'pause');
  }

  function sync() {
    const modalOpen = Boolean(document.querySelector('dialog[open]'));
    for (const controller of controllers) {
      const available = !reduced.matches && !controller.failed;
      controller.video.hidden = !available;
      controller.toggle.disabled = reduced.matches || controller.failed;
      controller.range.disabled = reduced.matches || controller.failed;
      const play = available && controller.inView && !controller.article.inert && !(transferring && controller.item.id === 'kizami') && !paused && !aiVersion && !modalOpen && document.visibilityState === 'visible';
      controller.desired = play;
      if (!play) controller.video.pause();
      else if (controller.video.paused && !controller.pending) {
        load(controller);
        controller.pending = true;
        controller.video.play().then(() => { if (!controller.desired) controller.video.pause(); }).catch(() => {}).finally(() => { controller.pending = false; read(controller); });
      }
    }
    if (!dialog.open || reduced.matches || document.visibilityState !== 'visible') inspectVideo.pause();
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const controller = controllers.find(item => item.article.querySelector('.flow-screen') === entry.target);
      controller.inView = entry.isIntersecting && entry.intersectionRatio > 0.22;
    }
    sync();
  }, { threshold: [0, 0.22, 0.5] });
  controllers.forEach(controller => observer.observe(controller.article.querySelector('.flow-screen')));
  document.addEventListener('kuroko:representation', event => { aiVersion = event.detail.active; sync(); });

  function inspect(controller) {
    inspected = controller;
    document.querySelector('#flow-dialog-title').textContent = `${controller.item.name} / Recorded flow`;
    document.querySelector('#flow-inspect-origin').textContent = originLabel(controller.item);
    inspectPoster.src = reduced.matches ? controller.article.querySelector('.flow-screen>img').src : controller.item.poster;
    inspectPoster.alt = `${controller.item.name}, actual recorded interface`;
    inspectPoster.width = controller.item.width;
    inspectPoster.height = controller.item.height;
    inspectVideo.poster = controller.item.poster;
    inspectVideo.hidden = reduced.matches;
    inspectRange.max = String(controller.item.duration);
    inspectRange.disabled = reduced.matches;
    inspectToggle.disabled = reduced.matches;
    const start = controller.video.currentTime;
    globalThis.KurokoStory.openDialog(dialog);
    if (!reduced.matches) {
      inspectVideo.src = controller.fallback ? controller.item.webm : controller.item.mp4;
      inspectVideo.muted = true;
      inspectVideo.addEventListener('loadedmetadata', () => { inspectVideo.currentTime = start; if (dialog.open && !paused && !reduced.matches) inspectVideo.play().catch(() => {}); }, { once: true });
      inspectVideo.load();
    }
    sync();
  }

  inspectVideo.addEventListener('timeupdate', () => {
    inspectRange.value = String(inspectVideo.currentTime);
    document.querySelector('#flow-inspect-clock').textContent = `${clock(inspectVideo.currentTime)} / ${clock(inspected?.item.duration ?? 0)}`;
  });
  const updateInspector = () => {
    inspectToggle.innerHTML = icon(inspectVideo.paused ? 'play' : 'pause');
    inspectToggle.setAttribute('aria-label', `${inspectVideo.paused ? 'Play' : 'Pause'} expanded flow`);
  };
  inspectVideo.addEventListener('play', updateInspector);
  inspectVideo.addEventListener('pause', updateInspector);
  inspectVideo.addEventListener('error', () => {
    if (inspected && !inspectVideo.currentSrc.endsWith('.webm') && !inspectPending) {
      inspectPending = true;
      inspectVideo.src = inspected.item.webm;
      inspectVideo.play().catch(() => {}).finally(() => { inspectPending = false; });
    }
  });
  inspectToggle.addEventListener('click', () => {
    paused = !inspectVideo.paused;
    if (paused) inspectVideo.pause(); else inspectVideo.play().catch(() => {});
  });
  inspectRange.addEventListener('input', () => { if (inspectVideo.readyState) inspectVideo.currentTime = Number(inspectRange.value); });
  dialog.addEventListener('close', () => {
    if (inspected?.video.readyState) inspected.video.currentTime = inspectVideo.currentTime;
    inspectVideo.pause(); sync();
  });

  const tabs = document.querySelector('#flow-index');
  media.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.name;
    button.addEventListener('click', () => go(index));
    tabs.append(button);
  });

  function go(index) {
    if (!frameData) return;
    if (document.documentElement.classList.contains('is-linear')) {
      controllers[index].article.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' });
      return;
    }
    const scene = frameData.layout.find(item => item.element === stage);
    scrollTo({ top: scene.top + (scene.height - innerHeight) * ((index + 0.25) / media.length), behavior: 'smooth' });
  }
  document.querySelector('#flow-previous').addEventListener('click', () => go(Math.max(0, activeIndex - 1)));
  document.querySelector('#flow-next').addEventListener('click', () => {
    if (activeIndex === media.length - 1) document.querySelector('#unfinished').scrollIntoView({ behavior: 'smooth' });
    else go(activeIndex + 1);
  });

  document.addEventListener('kuroko:frame', event => {
    frameData = event.detail;
    const scene = frameData.layout.find(item => item.element === stage);
    const linear = document.documentElement.classList.contains('is-linear');
    const position = galleryPosition(progressAt(frameData.scroll, scene.top, scene.height, innerHeight), media.length);
    activeIndex = Math.min(media.length - 1, Math.round(position));
    reel.style.transform = linear ? '' : `translate3d(${-position * reel.parentElement.clientWidth}px,0,0)`;
    controllers.forEach((controller, index) => { controller.article.inert = !linear && index !== activeIndex; });
    [...tabs.children].forEach((button, index) => { if (index === activeIndex) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current'); });
    document.querySelector('#flow-counter').textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(media.length).padStart(2, '0')}`;
    document.querySelector('#flow-previous').disabled = activeIndex === 0;
    sync();
  });
  new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  document.addEventListener('kuroko:handoff', event => { transferring = event.detail.active; sync(); });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  addEventListener('pagehide', () => { controllers.forEach(controller => controller.video.pause()); inspectVideo.pause(); });
  globalThis.KurokoStory.measure();
}());