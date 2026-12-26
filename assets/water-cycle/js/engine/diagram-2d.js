/* ScienceXplor — Interactive Animated 2D Scientific Cross-Section Engine */

const DIAGRAMS = Object.freeze({
  usgs: {
    id: 'usgs',
    label: 'USGS Natural Diagram',
    src: '../assets/water-cycle/2d/usgs-water-cycle.jpg',
    alt: 'Public domain USGS natural water cycle cross-section showing sun, ocean, clouds, rain over mountains, rivers, and underground aquifers',
    credit: 'U.S. Geological Survey (Public Domain)',
    pins: {
      evaporation: { x: 84, y: 50 },
      transpiration: { x: 56, y: 60 },
      condensation: { x: 55, y: 20 },
      precipitation: { x: 28, y: 28 },
      runoff: { x: 35, y: 54 },
      infiltration: { x: 22, y: 74 },
      collection: { x: 74, y: 78 },
    },
  },
  vector: {
    id: 'vector',
    label: 'Vector Cross-Section',
    src: '../assets/water-cycle/2d/water-cycle-diagram.svg',
    alt: 'Labeled vector cross-section diagram of the water cycle from Wikimedia Commons showing evaporation, evapotranspiration, condensation, precipitation, snowmelt, runoff, and infiltration',
    credit: 'Wikimedia Commons (CC BY-SA 4.0)',
    pins: {
      evaporation: { x: 43, y: 63 },
      transpiration: { x: 75, y: 49 },
      condensation: { x: 66, y: 17 },
      precipitation: { x: 26, y: 31 },
      runoff: { x: 56, y: 56 },
      infiltration: { x: 27, y: 56 },
      collection: { x: 80, y: 72 },
    },
  },
});

const SVG_NS = 'http://www.w3.org/2000/svg';

function elSvg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

export function createDiagram2D({ root, stages, onSelectStage }) {
  let diagramKey = 'usgs';
  let activeStageId = null;
  let paused = false;
  let showLabels = true;
  let showArrows = true;

  root.textContent = '';

  const stageWrap = document.createElement('div');
  stageWrap.className = 'd2-stage-wrap';

  const frame = document.createElement('div');
  frame.className = 'd2-frame';

  const img = document.createElement('img');
  img.className = 'd2-img';
  img.decoding = 'async';

  // Animated transparent SVG overlay for live hydrologic motion
  const overlay = elSvg('svg', {
    class: 'd2-anim-overlay',
    viewBox: '0 0 1000 620',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });

  // Animated evaporation wisps (right/ocean side on USGS)
  const evapGroup = elSvg('g', { class: 'd2-layer d2-evap' });
  [
    'M790 420 Q775 350 798 280 Q820 220 790 165',
    'M845 435 Q830 365 855 295 Q880 230 850 175',
    'M900 410 Q882 340 908 270 Q925 225 898 180',
  ].forEach((d, idx) => {
    const p = elSvg('path', {
      d,
      fill: 'none',
      stroke: 'rgba(255,255,255,0.85)',
      'stroke-width': '5',
      'stroke-linecap': 'round',
      'stroke-dasharray': '18 22',
      class: `d2-flow-rise d2-delay-${idx}`,
    });
    evapGroup.appendChild(p);
  });

  // Animated falling raindrops
  const rainGroup = elSvg('g', { class: 'd2-layer d2-rain' });
  for (let i = 0; i < 18; i += 1) {
    const x = 190 + (i % 9) * 28;
    const y = 125 + Math.floor(i / 9) * 40;
    rainGroup.appendChild(
      elSvg('line', {
        x1: x, y1: y, x2: x - 12, y2: y + 34,
        stroke: 'rgba(219,234,254,0.9)',
        'stroke-width': '3',
        'stroke-linecap': 'round',
        class: `d2-rain-drop d2-delay-${i % 4}`,
      })
    );
  }

  // Transpiration wisps rising above vegetation
  const transpGroup = elSvg('g', { class: 'd2-layer d2-transp' });
  ['M520 410 Q510 355 525 300', 'M565 405 Q575 350 560 295', 'M610 420 Q600 365 615 315'].forEach((d, idx) => {
    transpGroup.appendChild(
      elSvg('path', {
        d,
        fill: 'none',
        stroke: 'rgba(134,239,172,0.9)',
        'stroke-width': '4',
        'stroke-linecap': 'round',
        'stroke-dasharray': '12 18',
        class: `d2-flow-rise d2-delay-${idx}`,
      })
    );
  });

  // Glowing aquifer stream arrow along bottom
  const infilGroup = elSvg('g', { class: 'd2-layer d2-infil' });
  infilGroup.appendChild(
    elSvg('path', {
      d: 'M150 470 Q310 530 510 535 Q650 538 770 505',
      fill: 'none',
      stroke: '#22d3ee',
      'stroke-width': '6',
      'stroke-linecap': 'round',
      'stroke-dasharray': '22 18',
      class: 'd2-flow-side',
    })
  );

  // Outer hydrologic cycle direction guide (path runs ocean x=835 → land x=320)
  const arrowsGroup = elSvg('g', { class: 'd2-layer d2-arrows' });
  arrowsGroup.appendChild(
    elSvg('path', {
      d: 'M835 160 Q580 55 320 110',
      fill: 'none',
      stroke: 'rgba(255,255,255,0.72)',
      'stroke-width': '4',
      'stroke-dasharray': '14 14',
      class: 'd2-flow-side',
    })
  );

  overlay.append(evapGroup, rainGroup, transpGroup, infilGroup, arrowsGroup);

  const pinsLayer = document.createElement('div');
  pinsLayer.className = 'd2-pins-layer';

  const pinButtons = new Map();
  stages.forEach((stage) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'd2-pin';
    btn.dataset.stageId = stage.id;
    btn.setAttribute('aria-label', `Inspect ${stage.name}`);
    btn.setAttribute('aria-pressed', 'false');
    const num = document.createElement('span');
    num.className = 'd2-pin-num';
    num.style.backgroundColor = stage.color;
    num.textContent = String(stage.order);
    const lbl = document.createElement('span');
    lbl.className = 'd2-pin-text';
    lbl.textContent = stage.shortLabel;
    btn.append(num, lbl);
    btn.addEventListener('click', () => {
      if (onSelectStage) onSelectStage(stage.id);
    });
    pinsLayer.appendChild(btn);
    pinButtons.set(stage.id, btn);
  });

  frame.append(img, overlay, pinsLayer);

  // Switcher & attribution footer inside 2D stage
  const bar = document.createElement('div');
  bar.className = 'd2-bar';

  const switchGroup = document.createElement('div');
  switchGroup.className = 'd2-switch';
  const creditEl = document.createElement('span');
  creditEl.className = 'd2-credit';

  const switchButtons = {};
  Object.values(DIAGRAMS).forEach((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'd2-switch-btn';
    b.textContent = d.label;
    b.addEventListener('click', () => setDiagram(d.id));
    switchGroup.appendChild(b);
    switchButtons[d.id] = b;
  });

  bar.append(switchGroup, creditEl);
  stageWrap.append(frame, bar);
  root.appendChild(stageWrap);

  function setDiagram(key) {
    diagramKey = DIAGRAMS[key] ? key : 'usgs';
    const d = DIAGRAMS[diagramKey];
    img.src = d.src;
    img.alt = d.alt;
    creditEl.textContent = `Base diagram: ${d.credit}`;
    Object.entries(switchButtons).forEach(([id, btn]) => {
      btn.classList.toggle('is-active', id === diagramKey);
      btn.setAttribute('aria-pressed', id === diagramKey ? 'true' : 'false');
    });
    // Position pins to match the active illustration
    pinButtons.forEach((btn, id) => {
      const p = d.pins[id] || { x: 50, y: 50 };
      btn.style.left = `${p.x}%`;
      btn.style.top = `${p.y}%`;
    });
    frame.classList.toggle('d2-frame--usgs', diagramKey === 'usgs');
    frame.classList.toggle('d2-frame--vector', diagramKey === 'vector');
    // Only show animated overlay streams positioned for the USGS base (vector SVG already has static labels)
    overlay.classList.toggle('is-muted', diagramKey === 'vector');
  }

  function syncState() {
    frame.classList.toggle('is-paused', paused);
    pinsLayer.classList.toggle('is-hidden', !showLabels);
    arrowsGroup.classList.toggle('is-hidden', !showArrows);
    pinButtons.forEach((btn, id) => {
      const isAct = activeStageId === id;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
    frame.dataset.activeStage = activeStageId || '';
  }

  setDiagram('usgs');
  syncState();

  return {
    focusStage(id) {
      activeStageId = id;
      syncState();
    },
    clearFocus() {
      activeStageId = null;
      syncState();
    },
    setPaused(flag) {
      paused = Boolean(flag);
      syncState();
    },
    setLayer(name, enabled) {
      if (name === 'labels') showLabels = Boolean(enabled);
      if (name === 'arrows') showArrows = Boolean(enabled);
      syncState();
    },
    dispose() {
      root.textContent = '';
    },
  };
}
