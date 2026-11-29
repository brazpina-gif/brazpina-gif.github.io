(function () {
  'use strict';
  const clamp = (value, minimum = 0, maximum = 1) => Math.min(maximum, Math.max(minimum, value));
  const lerp = (start, end, progress) => start + (end - start) * progress;
  const smooth = value => {
    const progress = clamp(value);
    return progress * progress * (3 - 2 * progress);
  };
  const phase = (value, start, end) => smooth((value - start) / (end - start));
  const progressAt = (scroll, top, height, viewport) => clamp((scroll - top) / Math.max(1, height - viewport));
  const galleryPosition = (progress, count) => {
    const travel = clamp(progress) * count;
    const index = Math.min(count - 1, Math.floor(travel));
    const local = clamp(travel - index);
    return Math.min(count - 1, index + phase(local, 0.66, 1));
  };
  const agents = [
    { name: 'Radar', group: 'inquiry', action: 'Investigate the opportunity.', artifact: 'Research dossier', detail: 'Studies the problem, compares existing alternatives and gathers evidence for or against the idea.' },
    { name: 'Product', group: 'inquiry', action: 'Define the product.', artifact: 'Product brief', detail: 'Sets the audience, scope and acceptance criteria for the first version.' },
    { name: 'Naming', group: 'identity', action: 'Name the product.', artifact: 'Name and number', detail: 'Develops the name and its number. Commercial clearance is checked separately.' },
    { name: 'Brand', group: 'identity', action: 'Set the positioning.', artifact: 'Thesis and lineage', detail: 'Connects the product purpose to its positioning, design references and visual direction.' },
    { name: 'Experience', group: 'structure', action: 'Map the user journey.', artifact: 'Interaction map', detail: 'Defines the main flows, interface states and recovery paths.' },
    { name: 'Navigation', group: 'structure', action: 'Design the navigation.', artifact: 'Operable mechanism', detail: 'Designs movement through the product, including keyboard, switch and Reduced Motion access.' },
    { name: 'Content', group: 'structure', action: 'Write the interface copy.', artifact: 'State-aware copy', detail: 'Names sections and controls, writes actions and error messages, and checks accessible labels.' },
    { name: 'Visual', group: 'language', action: 'Direct the visual language.', artifact: 'Design language', detail: 'Defines composition and colour, then checks them in a working specimen.' },
    { name: 'Type', group: 'language', action: 'Set and verify the typography.', artifact: 'Type census', detail: 'Chooses font roles and measures the rendered text, including enlarged text and loaded font files.' },
    { name: 'Grid', group: 'language', action: 'Define and measure the grid.', artifact: 'Spatial census', detail: 'Sets spacing units and alignment rules, then measures edges and gaps in the rendered interface.' },
    { name: 'Systems', group: 'language', action: 'Maintain tokens and components.', artifact: 'Tokens and components', detail: 'Maintains shared tokens, component states and catalogues. Figma exports require a separate import check.' },
    { name: 'Motion', group: 'language', action: 'Design transitions and feedback.', artifact: 'Motion behaviour', detail: 'Connects states through movement and provides a complete Reduced Motion alternative.' },
    { name: 'Build', group: 'execution', action: 'Build the application.', artifact: 'Running software', detail: 'Implements the workflow, storage, integrations and error handling on the requested platform.' },
    { name: 'Quality', group: 'evaluation', action: 'Verify the behavior.', artifact: 'Verification evidence', detail: 'Checks function, data integrity, accessibility and builds. Records which requirements have been tested.' },
    { name: 'Critic', group: 'evaluation', action: 'Review the rendered interface.', artifact: 'Rendered critique', detail: 'Reviews hierarchy, legibility and interaction in the rendered screens. Reports design findings alongside technical results.' },
    { name: 'Organizer', group: 'continuity', action: 'Organize project files.', artifact: 'Project map', detail: 'Maintains project directories, artifact destinations and delivery indexes. Coordinates renames with the active owners.' },
    { name: 'Production', group: 'continuity', action: 'Plan and checkpoint the work.', artifact: 'Tasks and checkpoints', detail: 'Tracks dependencies, ownership and delivery state. Execution resumes in an active session.' },
    { name: 'Router', group: 'continuity', action: 'Choose an execution route.', artifact: 'Execution route', detail: 'Assesses complexity and available capabilities. Records the execution environment when it can be verified.' },
    { name: 'Memory', group: 'continuity', action: 'Review proposed learning.', artifact: 'Reviewed learning proposal', detail: 'Reviews the user turns supplied to it. The master approves and saves learned rules; there is no background listener.' }
  ];
  globalThis.KurokoModel = Object.freeze({ clamp, lerp, smooth, phase, progressAt, galleryPosition, agents });
}());