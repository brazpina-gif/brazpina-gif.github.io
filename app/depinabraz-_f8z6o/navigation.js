(function () {
  'use strict';
  const { clamp, lerp, phase } = globalThis.KurokoModel;
  const root = document.documentElement;
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [...document.querySelectorAll('main > section[data-chapter]')];
  const identity = document.querySelector('.identity');
  let layout = [];
  let viewport = { width: innerWidth, height: innerHeight };
  let requested = false;
  let reduced = motionQuery.matches;
  let lastFocus;

  function measure() {
    viewport = { width: innerWidth, height: innerHeight };
    root.classList.toggle('is-linear', reduced || innerHeight < 680);
    layout = scenes.map(element => ({ element, top: element.getBoundingClientRect().top + scrollY, height: element.offsetHeight }));
    requestFrame();
  }

  function render() {
    requested = false;
    const scroll = scrollY;
    let active = 0;
    layout.forEach((scene, index) => {
      if (scroll + innerHeight * 0.4 >= scene.top) active = index;
    });
    root.dataset.chapter = scenes[active].id;
    const opening = clamp(scroll / innerHeight);
    identity.style.transform = reduced ? '' : `translateY(-46%) translate3d(0,${-opening * 64}px,0) scale(${lerp(1, 0.92, opening)})`;
    identity.style.opacity = reduced ? '1' : String(1 - phase(opening, 0.15, 0.75));
    document.querySelector('#reading-progress').style.transform = `scaleX(${clamp(scroll / Math.max(1, root.scrollHeight - innerHeight))})`;
    const readout = document.querySelector('#viewport-readout');
    if (readout) readout.textContent = `viewport.read()  [${innerWidth}, ${innerHeight}]`;
    document.dispatchEvent(new CustomEvent('kuroko:frame', { detail: { scroll, viewport, layout, reduced } }));
  }

  function requestFrame() {
    if (requested) return;
    requested = true;
    requestAnimationFrame(render);
  }

  function openDialog(dialog) {
    lastFocus = document.activeElement;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  }

  document.querySelector('.index-toggle').addEventListener('click', () => openDialog(document.querySelector('#index-dialog')));
  document.querySelector('[data-open-sources]').addEventListener('click', () => openDialog(document.querySelector('#source-dialog')));
  document.querySelectorAll('dialog').forEach(dialog => {
    const close = dialog.querySelector('[data-close-dialog]');
    close.className = 'icon-button';
    close.setAttribute('aria-label', 'Close');
    close.title = 'Close';
    close.innerHTML = '<img class="icon" src="assets/icons/dismiss.svg" width="24" height="24" alt="">';
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); dialog.close(); } });
    dialog.addEventListener('close', () => { document.body.style.overflow = ''; lastFocus?.focus({ preventScroll: true }); });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  });
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    const destination = target.id === 'relations' ? document.querySelector('#system') : target;
    if (destination.id === 'system') globalThis.KurokoProject?.showView(target.id === 'relations' ? 'files' : 'tasks');
    const heading = root.classList.contains('is-ai') ? document.querySelector('#ai-title') : target.id === 'relations' ? document.querySelector('#project-files-tab') : destination.querySelector('h1,h2,[tabindex="-1"]');
    const dialog = link.closest('dialog');
    if (dialog?.open) { lastFocus = heading; dialog.close(); }
    destination.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    try { history.replaceState(null, '', link.getAttribute('href')); } catch {}
    heading?.focus({ preventScroll: true });
  }));
  motionQuery.addEventListener('change', event => { reduced = event.matches; root.classList.toggle('is-reduced', reduced); measure(); });
  addEventListener('scroll', requestFrame, { passive: true });
  addEventListener('resize', measure, { passive: true });
  document.fonts.ready.then(measure);
  root.classList.add('is-enhanced');
  root.classList.toggle('is-reduced', reduced);
  globalThis.KurokoStory = Object.freeze({ measure, requestFrame, openDialog });
  measure();
}());