(function () {
  'use strict';
  const { captureDOM, rasterPatches, pixelAt } = globalThis.KurokoRepresentation;
  const root = document.documentElement;
  const source = document.querySelector('#site-content');
  const surface = document.querySelector('#ai-view');
  const toggle = document.querySelector('#ai-version');
  const tabs = [...surface.querySelectorAll('[data-channel]')];
  const canvas = document.querySelector('#ai-canvas');
  const context = canvas.getContext('2d');
  const nodePicker = document.querySelector('#ai-node');
  const imagePicker = document.querySelector('#ai-image');
  const patchSize = document.querySelector('#ai-patch-size');
  const byteOffset = document.querySelector('#ai-byte-offset');
  const metrics = document.querySelector('#ai-metrics');
  const dataView = document.querySelector('#ai-data');
  const media = globalThis.KurokoFlowMedia;
  let active = false;
  let channel = 'dom';
  let snapshot = null;
  let selectedNode = null;
  let selectedPatch = 0;
  let selectedByte = 0;
  let selectedPixel = null;
  let raster = null;
  let rasterState = 'idle';
  let imageRequest = 0;
  let modeRequest = 0;
  let queued = false;
  let width = 0;
  let height = 0;
  let hits = [];
  let imagePlanes = [];
  let byteCapacity = 0;
  let optionKey = '';
  const hex = value => value.toString(16).padStart(2, '0').toUpperCase();
  const label = record => `${record.id} / ${record.tag}${record.elementId ? `#${record.elementId}` : ''}`;

  for (const item of media) {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = globalThis.KurokoFlows.projects.find(project => project.id === item.id).name;
    imagePicker.append(option);
  }

  function measure() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    width = bounds.width;
    height = bounds.height;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.imageSmoothingEnabled = false;
  }

  function readDOM() {
    const section = source.querySelector(`#${CSS.escape(root.dataset.chapter || 'signal')}`) || source.querySelector('section');
    const previous = snapshot?.section;
    snapshot = captureDOM(section);
    if (previous !== snapshot.section || !snapshot.records.some(record => record.id === selectedNode)) {
      selectedNode = (snapshot.records.find(record => record.inViewport && /^h[1-3]$/.test(record.tag)) || snapshot.records[0]).id;
      byteOffset.value = '0';
    }
    const key = `${snapshot.section}:${snapshot.records.map(record => label(record)).join('|')}`;
    if (key !== optionKey) {
      optionKey = key;
      nodePicker.replaceChildren(...snapshot.records.map(record => {
        const option = document.createElement('option');
        option.value = record.id;
        option.textContent = label(record);
        return option;
      }));
    }
    nodePicker.value = selectedNode;
    document.querySelector('#ai-title').textContent = `${channel === 'pixels' ? 'RGBA8' : channel === 'text' ? 'UTF-8' : 'DOM'} / ${snapshot.section}`;
    document.querySelector('#ai-scope').textContent = `${snapshot.viewport.width} x ${snapshot.viewport.height} / DPR ${snapshot.viewport.devicePixelRatio}`;
  }

  function showMetrics(entries) {
    metrics.replaceChildren(...entries.map(([name, value]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = name;
      detail.textContent = String(value);
      row.append(term, detail);
      return row;
    }));
  }

  function selectedRecord() {
    return snapshot.records.find(record => record.id === selectedNode) || snapshot.records[0];
  }

  function inspect() {
    document.querySelector('#ai-retry').hidden = channel !== 'pixels' || rasterState !== 'error';
    if (channel === 'pixels') {
      if (!raster) {
        showMetrics([['Resource', imagePicker.selectedOptions[0]?.textContent || ''], ['State', rasterState]]);
        dataView.textContent = rasterState === 'error' ? 'Image data unavailable.' : 'Decoding source image.';
        return;
      }
      const patch = raster.field.patches[selectedPatch];
      showMetrics([['Raster', `${raster.width} x ${raster.height} x 4`], ['Storage', 'RGBA8 / [y, x, channel]'], ['Color space', 'sRGB / canvas decode'], ['File bytes', raster.file.bytes], ['SHA-256', raster.file.sha256], ['Patch', `[${patch.column}, ${patch.row}] / ${patch.count} px`]]);
      dataView.textContent = JSON.stringify({ bounds: [patch.x, patch.y, patch.width, patch.height], meanRGBA: patch.mean, minRGBA: patch.minimum, maxRGBA: patch.maximum, pixel: selectedPixel }, null, 2);
      return;
    }
    const record = selectedRecord();
    if (channel === 'text') {
      showMetrics([['Node', record.id], ['Encoding', 'UTF-8'], ['Bytes', record.text.byteLength], ['Code points', record.text.codePoints.length], ['Tokenizer', 'Not applied']]);
      dataView.textContent = JSON.stringify({ source: record.label.source, text: record.text.text, byteOffset: selectedByte, byte: record.text.bytes[selectedByte] ?? null, codePoints: record.text.codePoints.map(value => `U+${value.toString(16).toUpperCase().padStart(4, '0')}`) }, null, 2);
    } else {
      showMetrics([['Node', record.id], ['Element', record.tag], ['Ancestor', record.parent || 'snapshot root'], ['Label source', record.label.source], ['Box / CSS px', Object.values(record.bounds).map(value => value.toFixed(2)).join(', ')]]);
      dataView.textContent = JSON.stringify({ elementId: record.elementId, roleAttribute: record.roleAttribute, label: record.label.value, attributes: record.attributes, state: record.state, media: record.media, css: record.css }, null, 2);
    }
  }

  function caption(text, horizontal = 12, vertical = 20) {
    context.fillStyle = '#98aea2';
    context.font = '11px "IBM Plex Mono"';
    context.fillText(text, horizontal, vertical);
  }

  function drawDOM() {
    const scaleX = (width - 40) / snapshot.viewport.width;
    const scaleY = (height - 68) / snapshot.viewport.height;
    const left = 20;
    const top = 36;
    const rectangle = record => ({ x: left + record.bounds.x * scaleX, y: top + record.bounds.y * scaleY, width: record.bounds.width * scaleX, height: record.bounds.height * scaleY });
    const visible = snapshot.records.filter(record => record.inViewport && record.id !== 'n0000');
    const parents = new Set(visible.map(record => record.parent));
    const labels = [];
    caption(`reference_dom / ${visible.length} visible / ${snapshot.records.length} sampled`);
    context.save();
    context.beginPath();
    context.rect(left, top, width - 40, height - 68);
    context.clip();
    for (const record of visible) {
      const parent = visible.find(item => item.id === record.parent);
      if (!parent) continue;
      const start = rectangle(parent);
      const end = rectangle(record);
      context.strokeStyle = record.id === selectedNode ? '#527764' : '#18281f';
      context.lineWidth = .7;
      context.beginPath();
      context.moveTo(start.x + start.width / 2, start.y + start.height / 2);
      context.lineTo(end.x + end.width / 2, end.y + end.height / 2);
      context.stroke();
    }
    for (const record of visible) {
      const bounds = rectangle(record);
      const selected = record.id === selectedNode;
      const color = ['button', 'input', 'a'].includes(record.tag) ? '#e9bc8e' : ['img', 'video', 'canvas'].includes(record.tag) ? '#a2dbc4' : '#c5dbce';
      context.strokeStyle = selected ? color : '#304839';
      context.lineWidth = selected ? 1.5 : .7;
      context.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
      const textBounds = { x: bounds.x + 2, y: bounds.y + 1, width: Math.min(bounds.width - 4, 150), height: bounds.height > 30 ? 28 : 12 };
      const collides = labels.some(other => Math.min(textBounds.x + textBounds.width, other.x + other.width) > Math.max(textBounds.x, other.x) && Math.min(textBounds.y + textBounds.height, other.y + other.height) > Math.max(textBounds.y, other.y));
      if ((selected || !parents.has(record.id)) && !collides && bounds.width > 65 && bounds.height > 12) {
        labels.push(textBounds);
        context.save();
        context.beginPath();
        context.rect(bounds.x + 2, bounds.y + 1, Math.max(1, bounds.width - 4), Math.max(1, bounds.height - 2));
        context.clip();
        context.font = '10px "IBM Plex Mono"';
        context.fillStyle = color;
        context.fillText(`${record.id} <${record.tag}>`, bounds.x + 4, bounds.y + 11);
        if (bounds.height > 30) {
          context.fillStyle = '#769584';
          context.fillText(record.text.bytes.slice(0, Math.floor(bounds.width / 19)).map(hex).join(' '), bounds.x + 4, bounds.y + 26);
        }
        context.restore();
      }
      hits.push({ ...bounds, id: record.id });
    }
    context.restore();
    document.querySelector('#ai-plane-stamp').textContent = `normalized viewport / scale [${scaleX.toFixed(3)}, ${scaleY.toFixed(3)}] / DOM ancestry`;
  }

  function drawText() {
    const record = selectedRecord();
    const columns = Math.max(4, Math.floor((width - 32) / 52));
    const rows = Math.max(1, Math.floor((height - 88) / 52));
    const count = columns * rows;
    byteCapacity = count;
    byteOffset.max = String(Math.max(0, record.text.byteLength - count));
    byteOffset.disabled = Number(byteOffset.max) === 0;
    const offset = Math.min(Number(byteOffset.value), Number(byteOffset.max));
    caption(`utf8[${record.id}] / ${record.text.byteLength} bytes`);
    for (const [index, byte] of record.text.bytes.slice(offset, offset + count).entries()) {
      const horizontal = 12 + index % columns * 52;
      const vertical = 50 + Math.floor(index / columns) * 52;
      const address = offset + index;
      context.fillStyle = address === selectedByte ? '#1d3528' : '#0f1c14';
      context.fillRect(horizontal, vertical, 44, 44);
      context.fillStyle = address === selectedByte ? '#e9bc8e' : '#a2dbc4';
      context.font = '20px "IBM Plex Mono"';
      context.fillText(hex(byte), horizontal + 9, vertical + 23);
      context.fillStyle = '#829b8c';
      context.font = '8px "IBM Plex Mono"';
      context.fillText(address.toString(16).padStart(4, '0'), horizontal + 9, vertical + 37);
      hits.push({ x: horizontal, y: vertical, width: 44, height: 44, byte: address });
    }
    document.querySelector('#ai-plane-stamp').textContent = `offset 0x${offset.toString(16).padStart(4, '0')} / Unicode text encoding / no model tokenization`;
  }

  function drawPixels() {
    caption(raster ? `${raster.file.name} / ${raster.width} x ${raster.height}` : `resource / ${rasterState}`);
    if (!raster) return;
    const gap = width < 500 ? 8 : 24;
    const scale = Math.min((width - 24 - gap * 3) / (raster.width * 4), (height - 104) / raster.height);
    const left = (width - (raster.width * scale * 4 + gap * 3)) / 2;
    const top = 58;
    for (let channelIndex = 0; channelIndex < 4; channelIndex += 1) {
      const plane = { x: left + channelIndex * (raster.width * scale + gap), y: top, width: raster.width * scale, height: raster.height * scale, scale, channel: 'RGBA'[channelIndex] };
      imagePlanes.push(plane);
      caption(`${plane.channel} / ${channelIndex}`, plane.x, top - 12);
      for (const patch of raster.field.patches) {
        const horizontal = plane.x + patch.x * scale;
        const vertical = top + patch.y * scale;
        const patchWidth = patch.width * scale;
        const patchHeight = patch.height * scale;
        const value = Math.round(patch.mean[channelIndex]);
        const rgb = channelIndex === 3 ? [value, value, value] : [0, 1, 2].map(component => component === channelIndex ? value : 0);
        context.fillStyle = `rgb(${rgb.join(',')})`;
        context.fillRect(horizontal + .5, vertical + .5, Math.max(.5, patchWidth - 1), Math.max(.5, patchHeight - 1));
        if (patchWidth > 22 && patchHeight > 22) {
          const linear = rgb.map(component => component / 255 <= .04045 ? component / 255 / 12.92 : ((component / 255 + .055) / 1.055) ** 2.4);
          const luminance = linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
          context.fillStyle = luminance > .179 ? '#000' : '#fff';
          context.font = '9px "IBM Plex Mono"';
          context.fillText(hex(value), horizontal + 4, vertical + patchHeight / 2 + 3);
        }
        if (patch.index === selectedPatch) {
          context.strokeStyle = '#e9bc8e';
          context.lineWidth = 1;
          context.strokeRect(horizontal, vertical, patchWidth, patchHeight);
        }
        hits.push({ x: horizontal, y: vertical, width: patchWidth, height: patchHeight, patch: patch.index, plane });
      }
    }
    canvas.dataset.planes = JSON.stringify(imagePlanes);
    document.querySelector('#ai-plane-stamp').textContent = `${raster.field.columns} x ${raster.field.rows} blocks / mean RGBA / ${raster.field.patchSize}px source patches`;
  }

  function draw() {
    if (!active || !snapshot || !width || !height) return;
    context.clearRect(0, 0, width, height);
    hits = [];
    imagePlanes = [];
    if (channel === 'pixels') drawPixels();
    else if (channel === 'text') drawText();
    else drawDOM();
    canvas.setAttribute('aria-label', channel === 'pixels' ? `RGBA channel fields for ${imagePicker.selectedOptions[0]?.textContent || 'image'}` : `${channel === 'text' ? 'UTF-8 bytes' : 'Measured DOM geometry'} for ${snapshot.section}; selected ${selectedRecord().id}`);
    canvas.dataset.channel = channel;
    inspect();
  }

  function schedule() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!active) return;
      readDOM();
      draw();
    });
  }

  async function loadImage() {
    const request = ++imageRequest;
    const item = media.find(recording => recording.id === imagePicker.value);
    raster = null;
    rasterState = 'decoding';
    selectedPatch = 0;
    selectedPixel = null;
    draw();
    try {
      const response = await fetch(new URL(item.poster, document.baseURI));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const bytes = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const bitmap = await createImageBitmap(blob);
      if (request !== imageRequest) { bitmap.close(); return; }
      const sample = document.createElement('canvas');
      sample.width = bitmap.width;
      sample.height = bitmap.height;
      const sampler = sample.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true });
      sampler.drawImage(bitmap, 0, 0);
      const pixels = sampler.getImageData(0, 0, sample.width, sample.height).data;
      bitmap.close();
      raster = { width: sample.width, height: sample.height, pixels, file: { name: item.poster, bytes: bytes.byteLength, mime: blob.type, sha256: [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('') }, field: rasterPatches(pixels, sample.width, sample.height, Number(patchSize.value)) };
      rasterState = 'ready';
    } catch (error) {
      if (request !== imageRequest) return;
      rasterState = 'error';
    }
    draw();
  }

  function selectChannel(next) {
    channel = next;
    tabs.forEach(tab => {
      const selected = tab.dataset.channel === channel;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    document.querySelector('#ai-surface').setAttribute('aria-labelledby', `ai-tab-${channel}`);
    document.querySelector('#ai-node-control').hidden = channel === 'pixels';
    document.querySelector('#ai-media-controls').hidden = channel !== 'pixels';
    document.querySelector('#ai-byte-control').hidden = channel !== 'text';
    if (active) readDOM();
    if (channel === 'pixels' && !raster && rasterState !== 'decoding') loadImage();
    draw();
  }

  async function setMode(next) {
    const request = ++modeRequest;
    if (next) await document.fonts.ready;
    if (request !== modeRequest) return;
    active = next;
    toggle.checked = active;
    source.inert = active;
    if (active) source.setAttribute('aria-hidden', 'true');
    else source.removeAttribute('aria-hidden');
    root.classList.toggle('is-ai', active);
    surface.hidden = !active;
    const url = new URL(location.href);
    if (active) url.searchParams.set('view', 'ai');
    else url.searchParams.delete('view');
    try { history.replaceState(null, '', url); } catch {}
    document.dispatchEvent(new CustomEvent('kuroko:representation', { detail: { active } }));
    if (active) {
      const current = [...source.querySelectorAll('.flow-piece')].find(article => !article.inert && article.getBoundingClientRect().top < innerHeight && article.getBoundingClientRect().bottom > 0);
      if (current && !raster) imagePicker.value = current.id;
      readDOM();
      measure();
      selectChannel(channel);
    } else if (surface.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    globalThis.KurokoStory.requestFrame();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectChannel(tab.dataset.channel));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      selectChannel(tabs[next].dataset.channel);
      tabs[next].focus();
    });
  });
  toggle.addEventListener('change', () => setMode(toggle.checked));
  nodePicker.addEventListener('change', () => { selectedNode = nodePicker.value; selectedByte = 0; byteOffset.value = '0'; draw(); });
  imagePicker.addEventListener('change', loadImage);
  document.querySelector('#ai-retry').addEventListener('click', loadImage);
  patchSize.addEventListener('input', () => {
    document.querySelector('#ai-patch-value').textContent = `${patchSize.value} px`;
    if (!raster) return;
    raster.field = rasterPatches(raster.pixels, raster.width, raster.height, Number(patchSize.value));
    selectedPatch = 0;
    selectedPixel = null;
    draw();
  });
  byteOffset.addEventListener('input', draw);
  canvas.addEventListener('pointerdown', event => {
    const bounds = canvas.getBoundingClientRect();
    const horizontal = event.clientX - bounds.left;
    const vertical = event.clientY - bounds.top;
    const hit = hits.filter(item => horizontal >= item.x && horizontal < item.x + item.width && vertical >= item.y && vertical < item.y + item.height).sort((first, second) => first.width * first.height - second.width * second.height)[0];
    if (!hit) return;
    if (channel === 'pixels') {
      selectedPatch = hit.patch;
      const horizontalPixel = Math.min(raster.width - 1, Math.max(0, Math.floor((horizontal - hit.plane.x) / hit.plane.scale)));
      const verticalPixel = Math.min(raster.height - 1, Math.max(0, Math.floor((vertical - hit.plane.y) / hit.plane.scale)));
      selectedPixel = pixelAt(raster.pixels, raster.width, raster.height, horizontalPixel, verticalPixel);
    } else if (channel === 'text') selectedByte = hit.byte;
    else { selectedNode = hit.id; nodePicker.value = selectedNode; }
    draw();
  });
  canvas.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    if (channel === 'pixels' && raster) {
      const step = event.key === 'ArrowUp' || event.key === 'ArrowDown' ? raster.field.columns : 1;
      selectedPatch = Math.max(0, Math.min(raster.field.patches.length - 1, selectedPatch + direction * step));
      selectedPixel = null;
    } else if (channel === 'text') {
      selectedByte = Math.max(0, Math.min(selectedRecord().text.byteLength - 1, selectedByte + direction));
      if (selectedByte < Number(byteOffset.value)) byteOffset.value = String(selectedByte);
      else if (selectedByte >= Number(byteOffset.value) + byteCapacity) byteOffset.value = String(selectedByte - byteCapacity + 1);
    }
    else {
      const index = snapshot.records.findIndex(record => record.id === selectedNode);
      selectedNode = snapshot.records[Math.max(0, Math.min(snapshot.records.length - 1, index + direction))].id;
      nodePicker.value = selectedNode;
    }
    draw();
  });
  document.addEventListener('kuroko:frame', schedule);
  new ResizeObserver(() => { if (active) { measure(); schedule(); } }).observe(canvas.parentElement);
  globalThis.KurokoAI = Object.freeze({ setMode, get active() { return active; }, get snapshot() { return snapshot; }, get raster() { return raster ? { file: raster.file, ...raster.field, selectedPixel } : null; } });
  document.querySelector('.view-switch').hidden = false;
  if (new URLSearchParams(location.search).get('view') === 'ai') setMode(true);
}());