(function () {
  'use strict';
  const { lerp, phase, progressAt } = globalThis.KurokoModel;
  const field = document.querySelector('#relations-field');
  const canvas = document.querySelector('#relation-connections');
  const context = canvas.getContext('2d');
  const nodes = [...field.querySelectorAll('[data-relation]')];
  const object = document.querySelector('#object-field');
  const cells = [...document.querySelectorAll('.assembly-cell')];
  const capture = document.querySelector('.object-capture');
  const receipts = [
    ['Contract', 'Every task has an owner, a boundary and an expected artifact.'],
    ['Context', 'Each specialist receives the brief and the files relevant to its task.'],
    ['Review', 'Quality checks the behavior. Critic inspects the rendered interface.'],
    ['Revision', 'A finding changes a decision. The work returns to the responsible discipline.'],
    ['Continuity', 'The project map, tasks and checkpoint preserve what happened and what remains.']
  ];
  const stages = [
    ['Four tracks', 'Compose, edit and play a musical phrase on a phone.'],
    ['Sixteen steps', 'Pitch and timing share one grid. The transport keeps all four tracks together.'],
    ['A shared set of controls', 'Type, spacing and state colors carry through the instrument.'],
    ['The native instrument', 'Edit a note, play the phrase and save the composition.']
  ];
  let geometry = [];
  let width = 0;
  let height = 0;
  let assemblySpread = 0;

  function measure() {
    const bounds = field.getBoundingClientRect();
    width = bounds.width; height = bounds.height;
    const scale = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    geometry = nodes.map(node => { const rect = node.getBoundingClientRect(); return { x: rect.left - bounds.left + rect.width / 2, y: rect.top - bounds.top + rect.height / 2, width: rect.width, height: rect.height }; });
    const grid = document.querySelector('.assembly-grid');
    assemblySpread = Math.min(grid.clientWidth * .18, Math.max(0, (grid.parentElement.clientWidth - grid.clientWidth) / 2));
    globalThis.KurokoStory.requestFrame();
  }

  function relations(progress, linear) {
    context.clearRect(0, 0, width, height);
    const receipt = receipts[linear ? 4 : Math.min(4, Math.floor(progress * 5))];
    document.querySelector('#receipt-index').textContent = receipt[0];
    document.querySelector('#receipt-text').textContent = receipt[1];
    const active = linear ? 7 : Math.ceil(phase(progress, 0, 0.65) * 7);
    for (const [index, [from, to]] of [[0,1],[0,2],[1,3],[2,3],[3,4],[4,5],[5,6]].entries()) {
      const start = geometry[from], end = geometry[to];
      if (!start || !end) continue;
      const horizontal = Math.abs(end.x - start.x) > Math.abs(end.y - start.y) * 1.15;
      const directionX = end.x >= start.x ? 1 : -1, directionY = end.y >= start.y ? 1 : -1;
      const startX = horizontal ? start.x + directionX * (start.width / 2 + 12) : start.x;
      const endX = horizontal ? end.x - directionX * (end.width / 2 + 12) : end.x;
      const startY = horizontal ? start.y : start.y + directionY * (start.height / 2 + 9);
      const endY = horizontal ? end.y : end.y - directionY * (end.height / 2 + 9);
      context.strokeStyle = index < active ? '#687b86' : '#282e32'; context.lineWidth = 1;
      context.beginPath(); context.moveTo(startX, startY);
      if (horizontal) context.bezierCurveTo(lerp(startX,endX,.5),startY,lerp(startX,endX,.5),endY,endX,endY);
      else context.bezierCurveTo(startX,lerp(startY,endY,.5),endX,lerp(startY,endY,.5),endX,endY);
      context.stroke();
    }
    nodes.forEach((node,index) => node.classList.toggle('is-current', index === Math.min(active,6)));
    const returning = linear ? 1 : phase(progress,.56,.78);
    const evaluation = geometry[5], decision = geometry[3];
    context.save(); context.globalAlpha = returning; context.strokeStyle = '#e2ac8e'; context.setLineDash([3,5]); context.beginPath();
    if (innerWidth <= 700) {
      context.moveTo(evaluation.x+evaluation.width/2+6,evaluation.y);
      context.bezierCurveTo(width*.47,evaluation.y,width*.47,decision.y,decision.x+decision.width/2+6,decision.y);
    } else {
      context.moveTo(evaluation.x,evaluation.y+evaluation.height/2+10);
      context.bezierCurveTo(evaluation.x,height*.98,decision.x,height*.98,decision.x,decision.y+decision.height/2+10);
    }
    context.stroke(); context.restore();
    document.querySelector('.return-label').style.opacity = String(returning);
  }

  function assemble(progress, linear) {
    const stage = linear ? 3 : Math.min(3,Math.floor(progress*4));
    object.dataset.phase = String(stage);
    document.querySelector('#object-caption-title').textContent = stages[stage][0];
    document.querySelector('#object-caption-text').textContent = stages[stage][1];
    document.querySelectorAll('[data-build-stage]').forEach((element,index) => element.classList.toggle('is-current',index===stage));
    const align = phase(progress,.05,.43), reveal = linear ? 1 : phase(progress,.72,.94);
    cells.forEach((cell,index) => {
      const column = index%4, row=Math.floor(index/4);
      cell.style.transform=`translate3d(${(column-1.5)/1.5*assemblySpread*(1-align)}px,${((column%2?1:-1)*30+(row-1.5)*22)*(1-align)}px,0)`;
      cell.style.opacity=String(1-reveal);
      cell.querySelector('strong').style.opacity=String(phase(progress,.25,.53));
    });
    capture.style.opacity=String(reveal);
    capture.style.transform=linear?'':`translate3d(0,${(1-reveal)*24}px,0) scale(${lerp(.91,1,reveal)})`;
    document.querySelector('.assembly-dimension').style.opacity=String(1-reveal);
  }

  document.addEventListener('kuroko:frame',event=>{
    const {scroll,viewport,layout,reduced}=event.detail;
    const linear=reduced||viewport.height<680;
    for(const scene of layout){
      const visible=scroll+viewport.height>=scene.top&&scroll<=scene.top+scene.height;
      if(!visible&&!linear)continue;
      const progress=linear?1:progressAt(scroll,scene.top,scene.height,viewport.height);
      if(scene.element.id==='system'&&!document.querySelector('#relations').hidden)relations(progress,linear);
      if(scene.element.id==='object')assemble(progress,linear);
    }
  });
  addEventListener('resize',measure,{passive:true});
  document.addEventListener('kuroko:project-view',measure);
  document.fonts.ready.then(measure);
  measure();
}());