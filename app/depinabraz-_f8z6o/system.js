(function () {
  'use strict';
  const { promptInputs, tasks, readyTasks, buildTrace, inspectElement } = globalThis.KurokoSystem;
  const descriptions = globalThis.KurokoModel.agents;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.querySelector('#execution-canvas');
  const context = canvas.getContext('2d');
  const field = document.querySelector('#execution-field');
  const nodes = document.querySelector('#execution-nodes');
  const progress = document.querySelector('#execution-progress');
  const capacity = document.querySelector('#execution-capacity');
  const toggle = document.querySelector('#execution-toggle');
  const inspector = document.querySelector('#execution-inspector');
  let trace = buildTrace(tasks,3);
  let selected = 'Router';
  let tick = 0;
  let tickStart = performance.now();
  let visible = false;
  let paused = false;
  let pinned = false;
  let frame = 0;
  let bounds = [];
  let connections = [];
  let revision = null;
  let width = 0;
  let height = 0;
  let lastTick = -1;
  let selectedInput = null;
  let transferring = false;
  let aiVersion = false;

  for(const input of promptInputs){
    const button=document.createElement('button');
    button.type='button';button.dataset.promptInput=input.id;
    button.setAttribute('aria-label',`Inspect ${input.text} requirements`);
    button.setAttribute('aria-pressed','false');
    button.title=`${input.requirement} ${input.owners.join(', ')}.`;
    button.style.setProperty('--input-color',input.color);
    const label=document.createElement('span');label.className='project-input-label';label.textContent=input.text;
    button.append(label);document.querySelector('#project-inputs').append(button);
    button.addEventListener('click',()=>{
      globalThis.KurokoProject.showView('tasks');
      selectedInput=input.id;selected=input.owners[0];pinned=true;paused=true;
      document.querySelectorAll('[data-prompt-input]').forEach(control=>control.setAttribute('aria-pressed',String(control===button)));
      field.style.setProperty('--input-color',input.color);
      nodes.querySelectorAll('[data-task]').forEach(node=>{node.dataset.related=String(input.owners.includes(node.dataset.task));});
      const position=bounds[tasks.findIndex(task=>task.id===selected)];
      const pane=document.querySelector('.execution-scroll');
      pane.scrollTo({left:Math.max(0,position.x-pane.clientWidth*.35),behavior:reduced.matches?'instant':'smooth'});
      describe();resume();
      document.dispatchEvent(new CustomEvent('kuroko:prompt-input',{detail:{id:input.id}}));
    });
  }

  for(const task of tasks){
    const button=document.createElement('button');
    button.type='button';button.className='execution-node';button.dataset.task=task.id;
    button.setAttribute('aria-label',`B ${task.id}: ${descriptions.find(agent=>agent.name===task.id).action}`);
    button.setAttribute('aria-pressed',String(task.id===selected));
    button.title=`B ${task.id}\nNeeds: ${task.needs.join(', ')||'none'}\nWrites: ${task.artifact}`;
    button.innerHTML=`<strong>${task.id}</strong><span class="node-artifact">${task.artifact}</span><span class="node-port node-input" aria-hidden="true"></span><span class="node-port node-output" aria-hidden="true"></span>`;
    button.addEventListener('click',()=>{pinned=selected===task.id?!pinned:true;selected=task.id;describe();paint(performance.now());});
    nodes.append(button);
  }
  const source=document.querySelector('#execution-source');
  readyTasks.toString().split('\n').forEach((line,index)=>{
    const row=document.createElement('span');row.className='source-line';row.dataset.line=String(index+1).padStart(2,'0');row.textContent=line;source.append(row);
  });

  function roundedPath(points){
    const vertices=points.filter((point,index)=>!index||point.x!==points[index-1].x||point.y!==points[index-1].y);
    let path=`M ${vertices[0].x} ${vertices[0].y}`;
    for(let index=1;index<vertices.length-1;index+=1){
      const previous=vertices[index-1],corner=vertices[index],next=vertices[index+1];
      const before=Math.hypot(corner.x-previous.x,corner.y-previous.y);
      const after=Math.hypot(next.x-corner.x,next.y-corner.y);
      const radius=Math.min(7,before/2,after/2);
      const entry={x:corner.x+(previous.x-corner.x)*radius/before,y:corner.y+(previous.y-corner.y)*radius/before};
      const exit={x:corner.x+(next.x-corner.x)*radius/after,y:corner.y+(next.y-corner.y)*radius/after};
      path+=` L ${entry.x} ${entry.y} Q ${corner.x} ${corner.y} ${exit.x} ${exit.y}`;
    }
    const end=vertices.at(-1);
    return `${path} L ${end.x} ${end.y}`;
  }

  function cable(origin,destination,returning=false){
    const from=tasks.findIndex(task=>task.id===origin),to=tasks.findIndex(task=>task.id===destination);
    const start=bounds[from].output,end=bounds[to].input;
    const columns=tasks[to].column-tasks[from].column;
    let path;
    if(columns===1&&!returning){
      const reach=(end.x-start.x)*.55;
      path=`M ${start.x} ${start.y} C ${start.x+reach} ${start.y} ${end.x-reach} ${end.y} ${end.x} ${end.y}`;
    }else{
      const preceding=bounds.filter((box,index)=>tasks[index].column===tasks[to].column&&box.y<bounds[to].y);
      const previousBottom=Math.max(0,...preceding.map(box=>box.y+box.height));
      const clearance=Math.min(10,(bounds[to].y-previousBottom)/2);
      const corridor=columns===0&&!returning?bounds[to].y-clearance:returning||start.y+end.y>height?height-12:12;
      path=roundedPath([start,{x:start.x+16,y:start.y},{x:start.x+16,y:corridor},{x:end.x-16,y:corridor},{x:end.x-16,y:end.y},end]);
    }
    const metric=document.createElementNS('http://www.w3.org/2000/svg','path');
    metric.setAttribute('d',path);
    return {from:origin,to:destination,path,shape:new Path2D(path),metric,length:metric.getTotalLength()};
  }

  function measure(){
    width=field.clientWidth;height=field.clientHeight;
    if(!width||!height)return;
    const scale=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);context.setTransform(scale,0,0,scale,0,0);
    tasks.forEach((task,index)=>{
      const button=nodes.children[index];
      button.style.left=`${28+task.column*(width-56-button.offsetWidth)/5}px`;
      button.style.top=`${24+task.row*(height-48-button.offsetHeight)/5.6}px`;
    });
    const fieldBounds=field.getBoundingClientRect();
    const socket=element=>{
      const box=element.getBoundingClientRect();
      return {x:box.left+box.width/2-fieldBounds.left,y:box.top+box.height/2-fieldBounds.top};
    };
    bounds=[...nodes.children].map(button=>{
      const box=button.getBoundingClientRect();
      return {x:box.left-fieldBounds.left,y:box.top-fieldBounds.top,width:box.width,height:box.height,input:socket(button.querySelector('.node-input')),output:socket(button.querySelector('.node-output'))};
    });
    connections=tasks.flatMap(task=>task.needs.map(dependency=>cable(dependency,task.id)));
    revision=cable('Critic','Visual',true);
    canvas.dataset.connections=JSON.stringify(connections.map(({from,to,path})=>({from,to,path})));
    paint(performance.now());
  }

  function describe(){
    const task=tasks.find(task=>task.id===selected);
    const description=descriptions.find(agent=>agent.name===selected);
    nodes.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.task===selected)));
    document.querySelector('#execution-role').textContent=description.action;
    document.querySelector('#execution-detail').textContent=description.detail;
    document.querySelector('#execution-inspector-title').textContent=`B ${task.id}`;
    document.querySelector('#execution-inspector-action').textContent=description.action;
    const snapshot=trace[tick];
    const requirements=promptInputs.filter(input=>input.owners.includes(task.id)&&(!selectedInput||input.id===selectedInput)).map(input=>input.requirement);
    document.querySelector('#execution-contract').textContent=JSON.stringify({role:`B ${task.id}`,requirements,reads:task.needs.map(id=>tasks.find(item=>item.id===id).artifact),writes:task.artifact,state:snapshot.completed.includes(task.id)?'complete':snapshot.active.includes(task.id)?'running':'waiting'},null,2);
    const element=nodes.querySelector(`[data-task="${selected}"]`);
    document.querySelector('#element-readout').textContent=JSON.stringify(inspectElement(element));
  }

  function paint(now){
    const current=trace[tick];
    context.clearRect(0,0,width,height);
    const movement=reduced.matches||paused?0.55:Math.min(1,(now-tickStart)/1050);
    for(const connection of connections){
      const active=current.active.includes(connection.to);
      const inspected=pinned&&(connection.to===selected||connection.from===selected);
      context.strokeStyle=active?'#e4c494':inspected?'#c8d8d0':'#606b65';
      context.lineWidth=active||inspected?1.5:1;
      context.stroke(connection.shape);
      if(active){
        const point=connection.metric.getPointAtLength(connection.length*movement);
        context.fillStyle='#f2dfb4';
        context.beginPath();context.arc(point.x,point.y,2.5,0,Math.PI*2);context.fill();
      }
    }
    const reviewing=current.active.includes('Critic')||selected==='Critic';
    document.querySelector('.execution-feedback').hidden=!reviewing;
    if(revision&&reviewing){
      context.save();context.strokeStyle='#91bbc9';context.lineWidth=1;context.setLineDash([3,6]);context.stroke(revision.shape);context.restore();
    }
    if(lastTick!==tick){
      lastTick=tick;
      if(!pinned&&current.active.length){
        selected=current.active[0];
        if(innerWidth<=1100){
          const position=bounds[tasks.findIndex(task=>task.id===selected)];
          const pane=document.querySelector('.execution-scroll');
          pane.scrollTo({left:Math.max(0,position.x-pane.clientWidth*.35),behavior:reduced.matches?'instant':'smooth'});
        }
      }
      nodes.querySelectorAll('button').forEach(button=>{button.dataset.state=current.active.includes(button.dataset.task)?'running':current.completed.includes(button.dataset.task)?'complete':'waiting';});
      document.querySelector('#execution-tick').textContent=String(tick).padStart(2,'0');
      document.querySelector('#execution-active').textContent=String(current.active.length).padStart(2,'0');
      document.querySelector('#execution-count').textContent=String(current.completed.length).padStart(2,'0');
      document.querySelector('#execution-status').textContent=`${current.completed.length} of ${tasks.length} complete`;
      document.querySelector('#execution-result').textContent=JSON.stringify(current.active);
      document.querySelector('#artifact-ledger').textContent=current.artifacts.slice(-4).join('  /  ')||'No artifacts yet. Dependencies first.';
      progress.value=String(tick);
      describe();
    }
  }

  function animate(now){
    frame=0;
    if(!visible||paused||transferring||aiVersion||inspector.open||reduced.matches||document.visibilityState!=='visible')return;
    if(now-tickStart>=1050){tick=(tick+1)%trace.length;tickStart=now;}
    paint(now);frame=requestAnimationFrame(animate);
  }
  function resume(){
    if(frame)cancelAnimationFrame(frame);frame=0;
    if(visible&&!paused&&!transferring&&!aiVersion&&!inspector.open&&!reduced.matches&&document.visibilityState==='visible'){tickStart=performance.now();frame=requestAnimationFrame(animate);}
    toggle.setAttribute('aria-label',paused?'Play execution model':'Pause execution model');
    toggle.innerHTML=`<img class="icon" src="assets/icons/${paused?'play':'pause'}.svg" width="24" height="24" alt="">`;
    paint(performance.now());
  }
  progress.max=String(trace.length-1);
  progress.addEventListener('input',()=>{paused=true;tick=Number(progress.value);tickStart=performance.now();resume();});
  capacity.addEventListener('input',()=>{trace=buildTrace(tasks,Number(capacity.value));document.querySelector('#capacity-value').textContent=capacity.value;tick=0;lastTick=-1;progress.max=String(trace.length-1);resume();});
  toggle.addEventListener('click',()=>{paused=!paused;resume();});
  document.querySelector('#execution-inspect').addEventListener('click',()=>{globalThis.KurokoStory.openDialog(inspector);resume();});
  inspector.addEventListener('close',resume);
  document.querySelector('.execution-scroll').addEventListener('pointerdown',()=>{paused=true;resume();});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;resume();},{threshold:.12}).observe(document.querySelector('#execution-panel'));
  document.addEventListener('kuroko:project-view',event=>{if(event.detail.view==='files'){visible=false;resume();}else measure();});
  document.addEventListener('kuroko:prompt-handoff',event=>{transferring=event.detail.active;resume();});
  document.addEventListener('kuroko:representation',event=>{aiVersion=event.detail.active;resume();});
  reduced.addEventListener('change',()=>{tick=reduced.matches?trace.length-1:0;lastTick=-1;resume();});
  document.addEventListener('visibilitychange',resume);
  addEventListener('resize',measure,{passive:true});
  new ResizeObserver(measure).observe(field);
  globalThis.KurokoNodeGraph=Object.freeze({roundedPath});
  document.fonts.ready.then(measure);
  if(reduced.matches)tick=trace.length-1;
  measure();describe();
}());