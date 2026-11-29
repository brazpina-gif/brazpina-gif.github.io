(function () {
  'use strict';
  const tabs = [...document.querySelectorAll('.project-tabs [role="tab"]')];
  const panels = [document.querySelector('#execution-panel'), document.querySelector('#relations')];
  const section = document.querySelector('#system');

  function showView(view, focus = false) {
    const selected = view === 'files' ? 1 : 0;
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', String(index === selected));
      tab.tabIndex = index === selected ? 0 : -1;
      panels[index].hidden = index !== selected;
    });
    document.querySelector('#element-readout').hidden = selected === 1;
    section.dataset.view = selected === 1 ? 'files' : 'tasks';
    if (focus) tabs[selected].focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('kuroko:project-view', { detail: { view: section.dataset.view } }));
    globalThis.KurokoStory.measure();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => showView(index === 1 ? 'files' : 'tasks'));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const selected = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
      showView(selected === 1 ? 'files' : 'tasks', true);
    });
  });

  document.querySelector('.project-tabs').hidden = false;
  globalThis.KurokoProject = Object.freeze({ showView });
  showView(location.hash === '#relations' ? 'files' : 'tasks');
  if (location.hash === '#relations') {
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      scrollTo({ top: section.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    }));
  }
}());