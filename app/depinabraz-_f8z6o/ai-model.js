(function () {
  'use strict';

  function textBytes(text) {
    const bytes = [...new TextEncoder().encode(text)];
    return { encoding: 'UTF-8', text, codePoints: [...text].map(character => character.codePointAt(0)), byteLength: bytes.length, bytes };
  }

  function checkRaster(data, width, height) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || data.length !== width * height * 4) {
      throw new Error('Expected width * height * 4 RGBA8 samples');
    }
  }

  function rasterPatches(data, width, height, size) {
    checkRaster(data, width, height);
    if (!Number.isInteger(size) || size < 1) throw new Error('Patch size must be a positive integer');
    const columns = Math.ceil(width / size);
    const rows = Math.ceil(height / size);
    const patches = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const left = column * size;
        const top = row * size;
        const patchWidth = Math.min(size, width - left);
        const patchHeight = Math.min(size, height - top);
        const sum = [0, 0, 0, 0];
        const minimum = [255, 255, 255, 255];
        const maximum = [0, 0, 0, 0];
        for (let vertical = top; vertical < top + patchHeight; vertical += 1) {
          for (let horizontal = left; horizontal < left + patchWidth; horizontal += 1) {
            const offset = (vertical * width + horizontal) * 4;
            for (let channel = 0; channel < 4; channel += 1) {
              const value = data[offset + channel];
              sum[channel] += value;
              minimum[channel] = Math.min(minimum[channel], value);
              maximum[channel] = Math.max(maximum[channel], value);
            }
          }
        }
        const count = patchWidth * patchHeight;
        patches.push({ index: patches.length, column, row, x: left, y: top, width: patchWidth, height: patchHeight, count, mean: sum.map(value => value / count), minimum, maximum });
      }
    }
    return { width, height, channels: 'RGBA8', order: '[y, x, channel]', patchSize: size, columns, rows, patches };
  }

  function pixelAt(data, width, height, horizontal, vertical) {
    checkRaster(data, width, height);
    if (![horizontal, vertical].every(Number.isInteger) || horizontal < 0 || vertical < 0 || horizontal >= width || vertical >= height) {
      throw new Error('Pixel coordinates are outside the raster');
    }
    const offset = (vertical * width + horizontal) * 4;
    return { x: horizontal, y: vertical, offset, rgba: [...data.slice(offset, offset + 4)] };
  }

  function labelOf(element) {
    const reference = element.getAttribute('aria-labelledby');
    if (reference) return { source: 'aria-labelledby', value: reference.split(/\s+/).map(id => element.ownerDocument.getElementById(id)?.textContent ?? '').join(' ').trim() };
    if (element.hasAttribute('aria-label')) return { source: 'aria-label', value: element.getAttribute('aria-label') };
    if (element.hasAttribute('alt')) return { source: 'alt', value: element.getAttribute('alt') };
    return { source: 'normalized textContent', value: element.textContent.replace(/\s+/g, ' ').trim() };
  }

  function captureDOM(section) {
    const view = section.ownerDocument.defaultView;
    const elements = [section, ...section.querySelectorAll('h1,h2,h3,p,a,button,input,img,video,canvas,dt,dd,[role]')];
    const identifiers = new Map(elements.map((element, index) => [element, `n${index.toString(16).padStart(4, '0')}`]));
    const records = elements.map(element => {
      const bounds = element.getBoundingClientRect();
      const css = view.getComputedStyle(element);
      let parent = element.parentElement;
      while (parent && !identifiers.has(parent)) parent = parent.parentElement;
      let opacity = 1;
      let rendered = bounds.width > 0 && bounds.height > 0;
      for (let ancestor = element; ancestor && ancestor !== section.parentElement; ancestor = ancestor.parentElement) {
        const style = view.getComputedStyle(ancestor);
        opacity *= Number(style.opacity);
        if (style.display === 'none' || style.visibility === 'hidden') rendered = false;
      }
      const label = labelOf(element);
      const attributes = Object.fromEntries([...element.attributes].filter(attribute => attribute.name.startsWith('aria-') || ['type', 'href', 'min', 'max', 'step'].includes(attribute.name)).map(attribute => [attribute.name, attribute.value]));
      const media = element.matches('img,video') ? {
        resource: (element.currentSrc || element.getAttribute('src') || element.getAttribute('data-src') || '').replace(/^data:([^,]+),.*/, 'data:$1,[embedded]'),
        width: element.naturalWidth ?? element.videoWidth,
        height: element.naturalHeight ?? element.videoHeight
      } : null;
      return {
        id: identifiers.get(element), parent: identifiers.get(parent) ?? null,
        elementId: element.id || null, tag: element.localName,
        roleAttribute: element.getAttribute('role'), label, attributes,
        bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
        css: { display: css.display, visibility: css.visibility, opacity, color: css.color, font: css.font, clipPath: css.clipPath },
        inViewport: rendered && opacity > .01 && bounds.right > 0 && bounds.left < view.innerWidth && bounds.bottom > 0 && bounds.top < view.innerHeight,
        state: element.matches('input') ? { value: element.value, checked: element.checked, disabled: element.disabled } : null,
        media, text: textBytes(label.value)
      };
    });
    return { source: 'Reference DOM / selected semantic elements', parentRelation: 'Nearest captured ancestor', geometry: 'Axis-aligned CSS bounding boxes; not pixel occlusion or the browser accessibility tree', section: section.id, viewport: { width: view.innerWidth, height: view.innerHeight, devicePixelRatio: view.devicePixelRatio }, scroll: { x: view.scrollX, y: view.scrollY }, records };
  }

  globalThis.KurokoRepresentation = Object.freeze({ textBytes, rasterPatches, pixelAt, captureDOM });
}());