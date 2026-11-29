(function () {
  'use strict';

  const projects = [
    { id: 'kizami', name: 'Kizami 16', origin: 'studio-built', material: 'Sound', journey: ['Compose', 'Edit', 'Listen'], thesis: 'Compose and save a four-track phrase.' },
    { id: 'yurumi', name: 'Yurumi 01', origin: 'studio-built', material: 'Time', journey: ['Delay', 'Compare', 'Replan'], thesis: 'Replan the day around a fixed booking.' },
    { id: 'awase', name: 'Awase 2', origin: 'studio-built', material: 'Feeling', journey: ['Feel', 'Refine', 'Keep'], thesis: 'Record a feeling in a private journal.' },
    { id: 'tally', name: 'Tally', origin: 'studio-evolved', material: 'Money', journey: ['Review spending', 'Record a purchase', 'Check the budget'], thesis: 'Track spending against the household budget.' },
    { id: 'dos', name: 'Dos', origin: 'studio-evolved', material: 'Reading', journey: ['Choose a chapter', 'Read', 'Log progress', 'Plan', 'Customize'], thesis: 'Set a reading pace and keep your place.' }
  ];

  function stepAtTime(steps, time) {
    if (!Array.isArray(steps) || steps.length === 0) return -1;
    const current = Number.isFinite(time) ? Math.max(0, time) : 0;
    let selected = 0;
    for (let index = 0; index < steps.length; index += 1) {
      if (current + 0.001 >= steps[index].start) selected = index;
    }
    return selected;
  }

  function originLabel(project) {
    return project.origin === 'studio-built' ? 'Built with Studio B' : 'Existing product / Evolving with Studio B';
  }

  globalThis.KurokoFlows = Object.freeze({ projects: Object.freeze(projects), stepAtTime, originLabel });
}());