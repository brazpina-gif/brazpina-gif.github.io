(function () {
  'use strict';
  const promptInputs = [
    { id: 'music', text: 'music studio', requirement: 'Four tracks share one transport.', owners: ['Product', 'Experience', 'Build'], color: '#b1cbd8' },
    { id: 'phone', text: 'phone', requirement: 'Pitch and timing fit one phone screen.', owners: ['Experience', 'Navigation', 'Grid', 'Build'], color: '#edeeeb' },
    { id: 'saved', text: 'every take saved.', requirement: 'Save and reopen named compositions.', owners: ['Build', 'Quality', 'Production'], color: '#e2ac8e' }
  ];
  const tasks = [
    { id: 'Router', needs: [], column: 0, row: 0, artifact: 'route.json', scope: 'runtime' },
    { id: 'Organizer', needs: ['Router'], column: 0, row: 2, artifact: 'project-map.json', scope: 'workspace' },
    { id: 'Radar', needs: ['Router'], column: 0, row: 4, artifact: 'research.md', scope: 'evidence' },
    { id: 'Product', needs: ['Radar', 'Organizer'], column: 1, row: 1, artifact: 'brief.md', scope: 'product' },
    { id: 'Brand', needs: ['Product'], column: 1, row: 3, artifact: 'thesis.md', scope: 'identity' },
    { id: 'Naming', needs: ['Product'], column: 1, row: 5, artifact: 'name.md', scope: 'identity' },
    { id: 'Experience', needs: ['Product'], column: 2, row: 0, artifact: 'interaction-map.md', scope: 'structure' },
    { id: 'Navigation', needs: ['Experience'], column: 2, row: 2, artifact: 'mechanism.ts', scope: 'structure' },
    { id: 'Content', needs: ['Experience'], column: 2, row: 4, artifact: 'strings.json', scope: 'language' },
    { id: 'Visual', needs: ['Brand', 'Experience'], column: 3, row: 0, artifact: 'design-language.md', scope: 'language' },
    { id: 'Type', needs: ['Visual'], column: 3, row: 1.4, artifact: 'type-census.json', scope: 'language' },
    { id: 'Grid', needs: ['Visual'], column: 3, row: 2.8, artifact: 'grid-census.json', scope: 'language' },
    { id: 'Systems', needs: ['Type', 'Grid', 'Content', 'Naming', 'Navigation'], column: 3, row: 4.2, artifact: 'tokens.css', scope: 'components' },
    { id: 'Motion', needs: ['Systems'], column: 3, row: 5.6, artifact: 'motion.ts', scope: 'behaviour' },
    { id: 'Build', needs: ['Motion'], column: 4, row: 1, artifact: 'application', scope: 'implementation' },
    { id: 'Quality', needs: ['Build'], column: 4, row: 3, artifact: 'tests.json', scope: 'verification' },
    { id: 'Critic', needs: ['Build'], column: 4, row: 5, artifact: 'critique.md', scope: 'verification' },
    { id: 'Production', needs: ['Quality', 'Critic'], column: 5, row: 1.5, artifact: 'checkpoint.json', scope: 'continuity' },
    { id: 'Memory', needs: ['Production'], column: 5, row: 4, artifact: 'learning-proposal.json', scope: 'continuity' }
  ];

  function readyTasks(tasks, done, limit) {
    return tasks.filter(task =>
      !done.has(task.id) &&
      task.needs.every(id => done.has(id))
    ).slice(0, limit);
  }

  function buildTrace(tasks, capacity = 3) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('Capacity must be a positive integer');
    const identifiers = new Set(tasks.map(task => task.id));
    if (identifiers.size !== tasks.length) throw new Error('Task identifiers must be unique');
    if (tasks.some(task => task.needs.some(id => !identifiers.has(id)))) throw new Error('A dependency is missing');
    const completed = new Set();
    const trace = [];
    while (completed.size < tasks.length) {
      const active = readyTasks(tasks, completed, capacity);
      if (!active.length) throw new Error('Dependencies contain a cycle');
      trace.push({ tick: trace.length, completed: [...completed], active: active.map(task => task.id), artifacts: tasks.filter(task => completed.has(task.id)).map(task => task.artifact) });
      active.forEach(task => completed.add(task.id));
    }
    trace.push({ tick: trace.length, completed: [...completed], active: [], artifacts: tasks.map(task => task.artifact) });
    return trace;
  }

  function inspectElement(element) {
    const bounds = element.getBoundingClientRect();
    return {
      role: element.getAttribute('role') || element.tagName.toLowerCase(),
      name: element.getAttribute('aria-label') || element.textContent.trim().slice(0, 64),
      bounds: [bounds.x, bounds.y, bounds.width, bounds.height].map(Math.round),
      actionable: element.matches('button, a, input'),
      state: element.getAttribute('aria-current') || element.getAttribute('aria-pressed') || 'available'
    };
  }

  globalThis.KurokoSystem = Object.freeze({ promptInputs, tasks, readyTasks, buildTrace, inspectElement });
}());