/* ScienceXplor — Pure 2D Animated Water Cycle Engine
 *
 * Provides three cohesive 2D views (zero WebGL / zero 3D):
 * 1. Animated Landscape (default): Native SVG watershed illustration + live Canvas 2D
 *    hydrology particle engine (documented as technical fallback artwork in CREDITS.md).
 * 2. USGS Natural Diagram: Public Domain USGS illustration with animated SVG overlays.
 * 3. Vector Cross-Section: Wikimedia Commons CC BY-SA 4.0 vector diagram with hotspots.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const VIEW_MODES = Object.freeze({
  landscape: {
    id: 'landscape',
    label: 'Animated Landscape',
    credit: 'ScienceXplor native SVG/Canvas scientific illustration (technical fallback)',
    pins: {
      evaporation: { x: 82, y: 51 },
      transpiration: { x: 52, y: 47 },
      condensation: { x: 53, y: 17 },
      precipitation: { x: 30, y: 27 },
      runoff: { x: 33, y: 52 },
      infiltration: { x: 46, y: 76 },
      collection: { x: 84, y: 69 },
    },
  },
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

function elSvg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

function addLinearGradient(defs, id, stops, coords = { x1: '0%', y1: '0%', x2: '0%', y2: '100%' }) {
  const g = elSvg('linearGradient', { id, ...coords });
  stops.forEach(([offset, color, opacity]) => {
    const s = elSvg('stop', { offset, 'stop-color': color });
    if (opacity !== undefined) s.setAttribute('stop-opacity', String(opacity));
    g.appendChild(s);
  });
  defs.appendChild(g);
}

function addRadialGradient(defs, id, stops) {
  const g = elSvg('radialGradient', { id, cx: '50%', cy: '50%', r: '50%' });
  stops.forEach(([offset, color, opacity]) => {
    const s = elSvg('stop', { offset, 'stop-color': color });
    if (opacity !== undefined) s.setAttribute('stop-opacity', String(opacity));
    g.appendChild(s);
  });
  defs.appendChild(g);
}

function buildLandscapeSVG() {
  const svg = elSvg('svg', {
    class: 'd2-landscape-svg',
    viewBox: '0 0 1200 680',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': 'Interactive 2D scientific watershed illustration with sun, clouds, snow-capped mountains, forest, river, lake, ocean, soil layers, and groundwater aquifer',
  });

  const defs = elSvg('defs');
  addLinearGradient(defs, 'wc-sky-grad', [
    ['0%', '#4c94cf'],
    ['52%', '#8dcbf0'],
    ['100%', '#e1f2fb'],
  ]);
  addRadialGradient(defs, 'wc-sun-halo', [
    ['0%', '#fff7c2', 0.95],
    ['38%', '#ffd166', 0.48],
    ['100%', '#ffd166', 0],
  ]);
  addLinearGradient(defs, 'wc-ocean-grad', [
    ['0%', '#0284c7'],
    ['35%', '#0369a1'],
    ['100%', '#0c3b61'],
  ]);
  addLinearGradient(defs, 'wc-mtn-light', [
    ['0%', '#6b7e94'],
    ['100%', '#445569'],
  ]);
  addLinearGradient(defs, 'wc-mtn-dark', [
    ['0%', '#46576c'],
    ['100%', '#2c394a'],
  ]);
  addLinearGradient(defs, 'wc-snow-grad', [
    ['0%', '#ffffff'],
    ['100%', '#d7e9f7'],
  ]);
  addLinearGradient(defs, 'wc-hill-back', [
    ['0%', '#5ba36d'],
    ['100%', '#3e7f54'],
  ]);
  addLinearGradient(defs, 'wc-land-top', [
    ['0%', '#4ea256'],
    ['100%', '#2f7a44'],
  ]);
  addLinearGradient(defs, 'wc-soil-top', [
    ['0%', '#8b623f'],
    ['100%', '#6f4b2f'],
  ]);
  addLinearGradient(defs, 'wc-soil-sub', [
    ['0%', '#a48461'],
    ['100%', '#84684a'],
  ]);
  addLinearGradient(defs, 'wc-aquifer-grad', [
    ['0%', '#0ea5e9', 0.85],
    ['60%', '#0284c7', 0.9],
    ['100%', '#0369a1', 0.95],
  ]);
  addLinearGradient(defs, 'wc-bedrock-grad', [
    ['0%', '#3f4957'],
    ['100%', '#222a35'],
  ]);
  addLinearGradient(defs, 'wc-cloud-light', [
    ['0%', '#ffffff'],
    ['100%', '#d8e7f4'],
  ]);
  addLinearGradient(defs, 'wc-cloud-rain', [
    ['0%', '#cbd5e1'],
    ['100%', '#64748b'],
  ]);
  svg.appendChild(defs);

  // Sky backdrop
  svg.appendChild(elSvg('rect', { x: 0, y: 0, width: 1200, height: 470, fill: 'url(#wc-sky-grad)' }));

  // Sun & rays (left side so energy leads into the landscape cleanly)
  const sunGroup = elSvg('g', { class: 'wc-sun-group' });
  const sunHalo = elSvg('circle', { cx: 140, cy: 108, r: 108, fill: 'url(#wc-sun-halo)', class: 'wc-sun-pulse' });
  const raysPos = elSvg('g', { transform: 'translate(140 108)' });
  const raysGroup = elSvg('g', { class: 'wc-sun-rays' });
  for (let i = 0; i < 12; i += 1) {
    const angle = (i * 30 * Math.PI) / 180;
    const x1 = Math.cos(angle) * 52;
    const y1 = Math.sin(angle) * 52;
    const x2 = Math.cos(angle) * 86;
    const y2 = Math.sin(angle) * 86;
    raysGroup.appendChild(
      elSvg('line', {
        x1: x1.toFixed(1),
        y1: y1.toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: '#fde68a',
        'stroke-width': i % 2 === 0 ? '4.5' : '2.8',
        'stroke-linecap': 'round',
        opacity: '0.82',
      })
    );
  }
  raysPos.appendChild(raysGroup);
  const sunBeams = elSvg('g', { class: 'wc-sun-beams', opacity: '0.2' });
  [
    'M168 148 L880 410 L965 410 L185 135 Z',
    'M176 128 L1040 410 L1145 410 L186 112 Z',
    'M162 152 L600 390 L670 390 L175 142 Z',
  ].forEach((d) => sunBeams.appendChild(elSvg('path', { d, fill: '#fef08a' })));

  const sunCore = elSvg('circle', { cx: 140, cy: 108, r: 42, fill: '#fbbf24', stroke: '#fef08a', 'stroke-width': '4' });
  sunGroup.append(sunBeams, sunHalo, raysPos, sunCore);
  svg.appendChild(sunGroup);

  // Drifting background cloud layer
  const cloudDrift1 = elSvg('g', { class: 'wc-cloud-layer wc-cloud-slow', 'data-zone': 'condensation' });
  const drawCloud = (parent, cx, cy, scale, fillRef) => {
    const g = elSvg('g', { transform: `translate(${cx} ${cy}) scale(${scale})` });
    g.append(
      elSvg('ellipse', { cx: 0, cy: 8, rx: 68, ry: 22, fill: fillRef }),
      elSvg('circle', { cx: -32, cy: -2, r: 26, fill: fillRef }),
      elSvg('circle', { cx: -4, cy: -14, r: 34, fill: fillRef }),
      elSvg('circle', { cx: 30, cy: -4, r: 25, fill: fillRef })
    );
    parent.appendChild(g);
    return g;
  };
  drawCloud(cloudDrift1, 900, 102, 0.85, 'url(#wc-cloud-light)');
  drawCloud(cloudDrift1, 690, 108, 1.05, 'url(#wc-cloud-light)');
  svg.appendChild(cloudDrift1);

  // Main condensation/rain cloud cluster (darkens smoothly with humidity)
  const cloudMain = elSvg('g', { class: 'wc-cloud-layer wc-cloud-main', 'data-zone': 'condensation' });
  drawCloud(cloudMain, 480, 118, 1.22, 'url(#wc-cloud-rain)');
  drawCloud(cloudMain, 345, 134, 1.08, 'url(#wc-cloud-rain)');
  drawCloud(cloudMain, 578, 132, 0.92, 'url(#wc-cloud-light)');
  svg.appendChild(cloudMain);

  // Distant foothills
  svg.appendChild(
    elSvg('path', {
      d: 'M0 400 Q150 300 320 350 Q480 285 650 365 Q780 390 860 420 L0 420 Z',
      fill: 'url(#wc-hill-back)',
      opacity: '0.78',
    })
  );

  // Snow-capped mountains (left-center)
  const mtnGroup = elSvg('g', { 'data-zone': 'precipitation' });
  // Back peak
  mtnGroup.append(
    elSvg('polygon', { points: '55,405 185,175 315,405', fill: 'url(#wc-mtn-dark)' }),
    elSvg('polygon', { points: '185,175 245,280 210,275 188,295 168,268 142,278', fill: 'url(#wc-snow-grad)' })
  );
  // Hero peak
  mtnGroup.append(
    elSvg('polygon', { points: '175,412 315,152 465,412', fill: 'url(#wc-mtn-light)' }),
    elSvg('polygon', { points: '315,152 465,412 325,412', fill: 'url(#wc-mtn-dark)' }),
    elSvg('polygon', { points: '315,152 380,272 350,262 326,292 296,260 272,274 248,278', fill: 'url(#wc-snow-grad)' })
  );
  // Right ridge
  mtnGroup.append(
    elSvg('polygon', { points: '0,415 80,265 180,415', fill: 'url(#wc-mtn-light)' }),
    elSvg('polygon', { points: '80,265 112,320 92,318 76,336 58,318', fill: 'url(#wc-snow-grad)' })
  );
  svg.appendChild(mtnGroup);

  // Foreground ocean basin (right side)
  const oceanGroup = elSvg('g', { 'data-zone': 'collection' });
  oceanGroup.appendChild(elSvg('rect', { x: 790, y: 405, width: 410, height: 275, fill: 'url(#wc-ocean-grad)' }));
  // Animated surface wave ribbons
  [
    { y: 408, stroke: '#bae6fd', w: 4, cls: 'wc-wave-a' },
    { y: 422, stroke: '#38bdf8', w: 3, cls: 'wc-wave-b' },
    { y: 444, stroke: '#7dd3fc', w: 2.5, cls: 'wc-wave-a' },
  ].forEach((wv) => {
    oceanGroup.appendChild(
      elSvg('path', {
        d: `M770 ${wv.y} Q825 ${wv.y - 7} 880 ${wv.y} T990 ${wv.y} T1100 ${wv.y} T1210 ${wv.y} T1320 ${wv.y}`,
        fill: 'none',
        stroke: wv.stroke,
        'stroke-width': wv.w,
        'stroke-linecap': 'round',
        opacity: '0.82',
        class: wv.cls,
      })
    );
  });
  svg.appendChild(oceanGroup);

  // Green land slope & valley floor
  const landGroup = elSvg('g', { 'data-zone': 'runoff' });
  landGroup.appendChild(
    elSvg('path', {
      d: 'M0 390 Q175 370 340 395 Q520 415 680 395 Q760 388 830 410 L820 448 L0 448 Z',
      fill: 'url(#wc-land-top)',
    })
  );
  // Mountain lake nestled in valley
  landGroup.appendChild(
    elSvg('ellipse', { cx: 458, cy: 405, rx: 52, ry: 11, fill: '#38bdf8', stroke: '#bae6fd', 'stroke-width': '2' })
  );
  // Snowmelt stream & winding river to ocean
  landGroup.appendChild(
    elSvg('path', {
      d: 'M302 252 Q285 318 335 352 Q395 385 426 402 M482 406 Q565 422 652 409 Q730 396 818 416',
      fill: 'none',
      stroke: '#0ea5e9',
      'stroke-width': '16',
      'stroke-linecap': 'round',
    })
  );
  landGroup.appendChild(
    elSvg('path', {
      d: 'M302 252 Q285 318 335 352 Q395 385 426 402 M482 406 Q565 422 652 409 Q730 396 818 416',
      fill: 'none',
      stroke: '#bae6fd',
      'stroke-width': '4',
      'stroke-dasharray': '16 14',
      'stroke-linecap': 'round',
      class: 'wc-flow-stream',
    })
  );
  svg.appendChild(landGroup);

  // Geological Cutaway Layers (Soil → Unsaturated Zone → Water Table → Aquifer → Bedrock)
  const geoGroup = elSvg('g', { 'data-zone': 'infiltration' });
  geoGroup.appendChild(
    elSvg('path', { d: 'M0 432 Q310 426 610 434 Q745 436 820 442 L820 486 L0 486 Z', fill: 'url(#wc-soil-top)' })
  );
  geoGroup.appendChild(
    elSvg('path', { d: 'M0 484 L820 484 L820 550 L0 550 Z', fill: 'url(#wc-soil-sub)' })
  );
  // Subtle soil pebbles / porosity dots
  for (let i = 0; i < 36; i += 1) {
    const px = 28 + (i * 22.1) % 765;
    const py = 496 + ((i * 17) % 42);
    geoGroup.appendChild(elSvg('circle', { cx: px.toFixed(0), cy: py.toFixed(0), r: (i % 3) + 1.8, fill: '#6b533b', opacity: '0.45' }));
  }
  // Saturated Groundwater Aquifer
  geoGroup.appendChild(
    elSvg('path', { d: 'M0 548 Q260 542 540 546 Q700 548 830 538 L830 618 Q540 622 0 612 Z', fill: 'url(#wc-aquifer-grad)' })
  );
  // Dashed Water Table boundary label line
  geoGroup.appendChild(
    elSvg('path', {
      d: 'M0 548 Q260 542 540 546 Q700 548 806 539',
      fill: 'none',
      stroke: '#e0f2fe',
      'stroke-width': '2',
      'stroke-dasharray': '7 6',
      opacity: '0.85',
    })
  );
  // Groundwater flow ribbons into the ocean
  [560, 602].forEach((y, idx) => {
    geoGroup.appendChild(
      elSvg('path', {
        d: `M24 ${y} Q300 ${y - 4} 560 ${y + 2} T842 ${y - 6}`,
        fill: 'none',
        stroke: '#bae6fd',
        'stroke-width': '3.5',
        'stroke-dasharray': '18 18',
        'stroke-linecap': 'round',
        class: idx === 0 ? 'wc-flow-ground' : 'wc-flow-ground wc-delay-1',
      })
    );
  });
  // Impermeable Bedrock base
  geoGroup.appendChild(
    elSvg('path', { d: 'M0 612 Q420 618 825 612 L825 680 L0 680 Z', fill: 'url(#wc-bedrock-grad)' })
  );
  svg.appendChild(geoGroup);

  // Subtle geological layer captions (scientific diagram clarity)
  const layerTextAttrs = {
    'font-family': 'JetBrains Mono, ui-monospace, monospace',
    'font-size': '11',
    'font-weight': '600',
    'letter-spacing': '0.06em',
  };
  const lblSoil = elSvg('text', { x: 20, y: 465, fill: '#fef3c7', ...layerTextAttrs });
  lblSoil.textContent = 'TOPSOIL';
  const lblUnsat = elSvg('text', { x: 20, y: 518, fill: '#f8fafc', ...layerTextAttrs });
  lblUnsat.textContent = 'PERMEABLE SOIL & GRAVEL';
  const lblWT = elSvg('text', { x: 18, y: 540, fill: '#e0f2fe', ...layerTextAttrs });
  lblWT.textContent = 'WATER TABLE';
  const lblAq = elSvg('text', { x: 20, y: 586, fill: '#ffffff', ...layerTextAttrs });
  lblAq.textContent = 'GROUNDWATER AQUIFER → OCEAN';
  const lblRock = elSvg('text', { x: 20, y: 650, fill: '#cbd5e1', ...layerTextAttrs });
  lblRock.textContent = 'IMPERMEABLE BEDROCK';
  const lblOcean = elSvg('text', { x: 960, y: 590, fill: '#e0f2fe', ...layerTextAttrs });
  lblOcean.textContent = 'OCEAN STORAGE';
  svg.append(lblSoil, lblUnsat, lblWT, lblAq, lblRock, lblOcean);

  // Trees & roots (Transpiration zone)
  const forestGroup = elSvg('g', { 'data-zone': 'transpiration' });
  const drawConifer = (x, y, s) => {
    const pos = elSvg('g', { transform: `translate(${x} ${y}) scale(${s})` });
    const sway = elSvg('g', { class: 'wc-tree-sway' });
    sway.append(
      elSvg('rect', { x: -4, y: -12, width: 8, height: 18, fill: '#5d3e24' }),
      elSvg('polygon', { points: '0,-68 -24,-34 24,-34', fill: '#1e6b3c' }),
      elSvg('polygon', { points: '0,-52 -28,-16 28,-16', fill: '#15803d' }),
      elSvg('polygon', { points: '0,-34 -32,-2 32,-2', fill: '#166534' })
    );
    pos.appendChild(sway);
    forestGroup.appendChild(pos);
  };
  const drawDeciduous = (x, y, s) => {
    const pos = elSvg('g', { transform: `translate(${x} ${y}) scale(${s})` });
    // Subtle roots reaching into topsoil (stationary)
    pos.appendChild(
      elSvg('path', {
        d: 'M0 6 Q-12 24 -24 44 M0 8 Q2 30 -4 52 M0 6 Q14 26 26 42',
        fill: 'none',
        stroke: '#785535',
        'stroke-width': '2.4',
        'stroke-linecap': 'round',
        opacity: '0.85',
      })
    );
    const sway = elSvg('g', { class: 'wc-tree-sway wc-delay-1' });
    sway.append(
      elSvg('rect', { x: -5, y: -22, width: 10, height: 28, fill: '#5c3c22', rx: 2 }),
      elSvg('circle', { cx: 0, cy: -42, r: 24, fill: '#16a34a' }),
      elSvg('circle', { cx: -16, cy: -32, r: 16, fill: '#15803d' }),
      elSvg('circle', { cx: 16, cy: -30, r: 16, fill: '#22c55e' }),
      elSvg('circle', { cx: -4, cy: -52, r: 15, fill: '#4ade80', opacity: '0.65' })
    );
    pos.appendChild(sway);
    forestGroup.appendChild(pos);
  };

  drawConifer(532, 396, 0.82);
  drawDeciduous(594, 412, 0.96);
  drawConifer(650, 405, 0.9);
  drawDeciduous(705, 402, 0.86);
  drawConifer(118, 396, 0.72);
  drawDeciduous(195, 394, 0.76);
  svg.appendChild(forestGroup);

  // Subtle Evaporation wave highlight zone
  const evapZone = elSvg('g', { 'data-zone': 'evaporation', opacity: '0.78' });
  [
    'M895 398 Q883 345 900 296 Q918 245 896 196',
    'M980 398 Q968 338 986 286 Q1004 238 982 190',
    'M1065 398 Q1052 346 1072 292 Q1086 244 1066 196',
  ].forEach((d, idx) => {
    evapZone.appendChild(
      elSvg('path', {
        d,
        fill: 'none',
        stroke: 'rgba(255,255,255,0.72)',
        'stroke-width': '3',
        'stroke-dasharray': '12 16',
        'stroke-linecap': 'round',
        class: `d2-flow-rise d2-delay-${idx}`,
      })
    );
  });
  svg.appendChild(evapZone);

  // Guided Cycle Flow Arrows (toggleable via Arrows button)
  const arrowsGroup = elSvg('g', { class: 'wc-arrows-group' });
  const arrowMarker = elSvg('marker', {
    id: 'wc-arrow-head',
    viewBox: '0 0 10 10',
    refX: '7',
    refY: '5',
    markerWidth: '6',
    markerHeight: '6',
    orient: 'auto-start-reverse',
  });
  arrowMarker.appendChild(elSvg('path', { d: 'M0 1 L9 5 L0 9 Z', fill: '#0f2438', opacity: '0.78' }));
  defs.appendChild(arrowMarker);

  [
    'M980 175 Q785 52 570 96', // Ocean vapor -> Cloud advection
    'M375 340 Q412 372 440 385', // Mountain runoff -> lake
    'M658 492 L658 538', // Soil infiltration -> Aquifer
  ].forEach((d) => {
    arrowsGroup.appendChild(
      elSvg('path', {
        d,
        fill: 'none',
        stroke: '#0f2438',
        'stroke-width': '3',
        'stroke-dasharray': '10 10',
        'stroke-linecap': 'round',
        opacity: '0.62',
        'marker-end': 'url(#wc-arrow-head)',
        class: 'd2-flow-side',
      })
    );
  });
  svg.appendChild(arrowsGroup);

  return { svg, sunBeams, raysGroup, arrowsGroup, cloudMain };
}

function buildUSGSOverlay() {
  const overlay = elSvg('svg', {
    class: 'd2-anim-overlay',
    viewBox: '0 0 1000 620',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });

  const evapGroup = elSvg('g', { class: 'd2-layer d2-evap' });
  [
    'M790 420 Q775 350 798 280 Q820 220 790 165',
    'M845 435 Q830 365 855 295 Q880 230 850 175',
    'M900 410 Q882 340 908 270 Q925 225 898 180',
  ].forEach((d, idx) => {
    evapGroup.appendChild(
      elSvg('path', {
        d,
        fill: 'none',
        stroke: 'rgba(255,255,255,0.86)',
        'stroke-width': '5',
        'stroke-linecap': 'round',
        'stroke-dasharray': '18 22',
        class: `d2-flow-rise d2-delay-${idx}`,
      })
    );
  });

  const rainGroup = elSvg('g', { class: 'd2-layer d2-rain' });
  for (let i = 0; i < 18; i += 1) {
    const x = 190 + (i % 9) * 28;
    const y = 125 + Math.floor(i / 9) * 40;
    rainGroup.appendChild(
      elSvg('line', {
        x1: x,
        y1: y,
        x2: x - 12,
        y2: y + 34,
        stroke: 'rgba(219,234,254,0.9)',
        'stroke-width': '3',
        'stroke-linecap': 'round',
        class: `d2-rain-drop d2-delay-${i % 4}`,
      })
    );
  }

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

  const arrowsGroup = elSvg('g', { class: 'd2-layer d2-arrows' });
  arrowsGroup.appendChild(
    elSvg('path', {
      d: 'M835 160 Q580 55 320 110',
      fill: 'none',
      stroke: 'rgba(255,255,255,0.75)',
      'stroke-width': '4',
      'stroke-dasharray': '14 14',
      class: 'd2-flow-side',
    })
  );

  overlay.append(evapGroup, rainGroup, transpGroup, infilGroup, arrowsGroup);
  return { overlay, arrowsGroup };
}

function createParticles() {
  const rand = (min, max) => min + Math.random() * (max - min);
  return {
    evap: Array.from({ length: 28 }, () => ({
      x: rand(835, 1170),
      y: rand(165, 404),
      vy: rand(26, 48),
      r: rand(2.5, 5.2),
      phase: rand(0, Math.PI * 2),
    })),
    transp: Array.from({ length: 18 }, () => ({
      x: rand(525, 725),
      y: rand(195, 365),
      vy: rand(20, 36),
      r: rand(2.2, 4.2),
      phase: rand(0, Math.PI * 2),
    })),
    rain: Array.from({ length: 44 }, () => ({
      x: rand(355, 595),
      y: rand(152, 408),
      vy: rand(165, 250),
      len: rand(10, 17),
    })),
    snow: Array.from({ length: 24 }, () => ({
      x: rand(120, 395),
      y: rand(155, 320),
      vy: rand(26, 48),
      r: rand(1.8, 3.6),
      phase: rand(0, Math.PI * 2),
    })),
    infil: Array.from({ length: 20 }, () => ({
      x: rand(425, 745),
      y: rand(435, 548),
      vy: rand(18, 32),
      r: rand(2.4, 4.0),
    })),
    groundwater: Array.from({ length: 18 }, () => ({
      x: rand(30, 810),
      y: rand(558, 608),
      vx: rand(28, 48),
      r: rand(2.5, 4.2),
    })),
    runoff: Array.from({ length: 16 }, () => ({
      t: Math.random(),
      speed: rand(0.14, 0.24),
    })),
  };
}

function sampleRunoffPath(t) {
  // Smooth piecewise curve from mountain snowpack -> lake -> ocean
  if (t < 0.45) {
    const u = t / 0.45;
    return {
      x: 302 + u * 124,
      y: 254 + u * 146 - Math.sin(u * Math.PI) * 14,
    };
  }
  const u = (t - 0.45) / 0.55;
  return {
    x: 482 + u * 334,
    y: 406 + Math.sin(u * Math.PI * 2) * 8 + u * 8,
  };
}

export function createDiagram2D({ root, stages, onSelectStage }) {
  let diagramKey = 'landscape';
  let activeStageId = null;
  let paused = false;
  let speed = 1;
  let zoom = 1;
  let showLabels = true;
  let showArrows = true;
  let showRays = true;
  let weather = { tempC: 28, humidity: 68, windMs: 4.5 };
  let replayBoost = 0;
  let userMotionOverride = false;
  let disposed = false;

  let rafId = null;
  let lastTs = 0;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const particles = createParticles();

  root.textContent = '';

  const stageWrap = document.createElement('div');
  stageWrap.className = 'd2-stage-wrap';

  const frame = document.createElement('div');
  frame.className = 'd2-frame d2-frame--landscape';

  const viewport = document.createElement('div');
  viewport.className = 'd2-zoom-viewport';

  // View 1: Cohesive Animated 2D Watershed Landscape (SVG + live Canvas particles)
  const landscapeBox = document.createElement('div');
  landscapeBox.className = 'd2-landscape-box';
  const landParts = buildLandscapeSVG();
  const fxCanvas = document.createElement('canvas');
  fxCanvas.className = 'd2-fx-canvas';
  fxCanvas.width = 1200;
  fxCanvas.height = 680;
  fxCanvas.setAttribute('aria-hidden', 'true');
  const ctx = fxCanvas.getContext('2d');
  landscapeBox.append(landParts.svg, fxCanvas);

  // Views 2 & 3: Real public-domain USGS & Wikimedia CC BY-SA 4.0 diagrams
  const img = document.createElement('img');
  img.className = 'd2-img';
  img.decoding = 'async';
  img.hidden = true;
  const usgsParts = buildUSGSOverlay();
  usgsParts.overlay.classList.add('is-muted');

  // Shared clickable pins layer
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

  viewport.append(landscapeBox, img, usgsParts.overlay, pinsLayer);
  frame.appendChild(viewport);

  // Switcher & attribution footer inside 2D stage
  const bar = document.createElement('div');
  bar.className = 'd2-bar';

  const switchGroup = document.createElement('div');
  switchGroup.className = 'd2-switch';
  switchGroup.setAttribute('role', 'group');
  switchGroup.setAttribute('aria-label', 'Diagram view mode');
  const creditEl = document.createElement('span');
  creditEl.className = 'd2-credit';

  const switchButtons = {};
  Object.values(VIEW_MODES).forEach((mode) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'd2-switch-btn';
    b.textContent = mode.label;
    b.addEventListener('click', () => setDiagram(mode.id));
    switchGroup.appendChild(b);
    switchButtons[mode.id] = b;
  });

  bar.append(switchGroup, creditEl);
  stageWrap.append(frame, bar);
  root.appendChild(stageWrap);

  function setDiagram(key) {
    diagramKey = VIEW_MODES[key] ? key : 'landscape';
    const d = VIEW_MODES[diagramKey];
    const isLandscape = diagramKey === 'landscape';

    landscapeBox.hidden = !isLandscape;
    img.hidden = isLandscape;
    if (!isLandscape) {
      img.src = d.src;
      img.alt = d.alt;
    }

    creditEl.textContent = isLandscape ? d.credit : `Base diagram: ${d.credit}`;
    Object.entries(switchButtons).forEach(([id, btn]) => {
      const on = id === diagramKey;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });

    pinButtons.forEach((btn, id) => {
      const p = d.pins[id] || { x: 50, y: 50 };
      btn.style.left = `${p.x}%`;
      btn.style.top = `${p.y}%`;
    });

    frame.classList.toggle('d2-frame--landscape', diagramKey === 'landscape');
    frame.classList.toggle('d2-frame--usgs', diagramKey === 'usgs');
    frame.classList.toggle('d2-frame--vector', diagramKey === 'vector');
    usgsParts.overlay.classList.toggle('is-muted', diagramKey !== 'usgs');
    syncState();
  }

  function isFrozen() {
    return paused || (prefersReduced && !userMotionOverride);
  }

  function syncState() {
    frame.classList.toggle('is-paused', isFrozen());
    pinsLayer.classList.toggle('is-hidden', !showLabels);
    landParts.arrowsGroup.classList.toggle('is-hidden', !showArrows);
    usgsParts.arrowsGroup.classList.toggle('is-hidden', !showArrows);
    landParts.sunBeams.classList.toggle('is-hidden', !showRays);
    landParts.raysGroup.classList.toggle('is-hidden', !showRays);

    viewport.style.transform = zoom === 1 ? '' : `scale(${zoom.toFixed(2)})`;
    frame.dataset.activeStage = activeStageId || '';

    // Highlight focused SVG zone softly
    landParts.svg.querySelectorAll('[data-zone]').forEach((zone) => {
      const id = zone.getAttribute('data-zone');
      zone.classList.toggle('is-zone-active', Boolean(activeStageId) && id === activeStageId);
      zone.classList.toggle('is-zone-dim', Boolean(activeStageId) && id !== activeStageId);
    });

    pinButtons.forEach((btn, id) => {
      const isAct = activeStageId === id;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    // Cloud darkness responds smoothly to humidity
    const humNorm = (weather.humidity - 20) / 75;
    landParts.cloudMain.setAttribute('opacity', String((0.76 + humNorm * 0.24).toFixed(2)));
  }

  function drawParticles(dt) {
    if (disposed || !ctx || diagramKey !== 'landscape') return;
    ctx.clearRect(0, 0, 1200, 680);

    const tempFactor = 0.5 + (weather.tempC - 10) / 35; // ~0.5 to 1.5
    const humFactor = 0.35 + (weather.humidity - 20) / 75; // ~0.35 to 1.35
    const windShift = (weather.windMs - 2) * 5.2;
    const boost = replayBoost > 0 ? 1.55 : 1;
    const step = (isFrozen() || document.hidden) ? 0 : dt * speed * boost;
    if (replayBoost > 0 && !isFrozen() && !document.hidden) replayBoost = Math.max(0, replayBoost - dt);

    const alphaFor = (stageId, base) => {
      if (!activeStageId) return base;
      return activeStageId === stageId ? Math.min(1, base * 1.35) : base * 0.22;
    };

    // 1. Evaporation rising vapor (ocean -> sky)
    ctx.save();
    ctx.fillStyle = `rgba(240, 249, 255, ${alphaFor('evaporation', 0.85)})`;
    particles.evap.forEach((p) => {
      if (step > 0) {
        p.y -= p.vy * tempFactor * step;
        p.x += Math.sin(p.y * 0.035 + p.phase) * 14 * step - windShift * 0.28 * step;
        if (p.y < 148 || p.x < 795) {
          p.y = 402;
          p.x = 835 + Math.random() * 335;
        }
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (activeStageId === 'evaporation' ? 1.25 : 1), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 2. Transpiration rising mist (trees -> sky)
    ctx.save();
    ctx.fillStyle = `rgba(187, 247, 208, ${alphaFor('transpiration', 0.84)})`;
    particles.transp.forEach((p) => {
      if (step > 0) {
        p.y -= p.vy * (0.65 + tempFactor * 0.4) * step;
        p.x += Math.sin(p.y * 0.04 + p.phase) * 10 * step;
        if (p.y < 165) {
          p.y = 365;
          p.x = 525 + Math.random() * 200;
        }
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (activeStageId === 'transpiration' ? 1.28 : 1), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 3. Precipitation — Rain streaks over forest & valley (no per-frame allocation)
    const visibleRain = Math.round(particles.rain.length * Math.min(1, humFactor * 0.92));
    ctx.save();
    ctx.strokeStyle = `rgba(219, 234, 254, ${alphaFor('precipitation', 0.88)})`;
    ctx.lineWidth = activeStageId === 'precipitation' ? 2.8 : 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < visibleRain; i += 1) {
      const d = particles.rain[i];
      if (step > 0) {
        d.y += d.vy * humFactor * step;
        d.x -= windShift * 1.1 * step;
        if (d.y > 410 || d.x < 280) {
          d.y = 148;
          d.x = 355 + Math.random() * 255;
        }
      }
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - Math.max(2, windShift * 0.35), d.y + d.len);
    }
    ctx.stroke();
    ctx.restore();

    // 4. Precipitation — Snowflakes over high alpine peaks
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${alphaFor('precipitation', 0.92)})`;
    particles.snow.forEach((s) => {
      if (step > 0) {
        s.y += s.vy * step;
        s.x += Math.sin(s.y * 0.04 + s.phase) * 16 * step;
        if (s.y > 325) {
          s.y = 148;
          s.x = 120 + Math.random() * 275;
        }
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 5. Runoff droplets streaming down snowmelt & river
    ctx.save();
    ctx.fillStyle = `rgba(224, 242, 254, ${alphaFor('runoff', 0.92)})`;
    particles.runoff.forEach((r) => {
      if (step > 0) r.t = (r.t + r.speed * step) % 1;
      const pt = sampleRunoffPath(r.t);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, activeStageId === 'runoff' ? 4.8 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 6. Infiltration droplets percolating down through soil pores
    ctx.save();
    ctx.fillStyle = `rgba(125, 211, 252, ${alphaFor('infiltration', 0.88)})`;
    particles.infil.forEach((d) => {
      if (step > 0) {
        d.y += d.vy * step;
        if (d.y > 548) {
          d.y = 432;
          d.x = 425 + Math.random() * 320;
        }
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, activeStageId === 'infiltration' ? d.r * 1.3 : d.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 7. Groundwater flowing through saturated aquifer toward ocean
    ctx.save();
    ctx.fillStyle = `rgba(186, 230, 253, ${alphaFor('infiltration', 0.9)})`;
    particles.groundwater.forEach((g) => {
      if (step > 0) {
        g.x += g.vx * step;
        if (g.x > 820) {
          g.x = 24;
          g.y = 556 + Math.random() * 50;
        }
      }
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function tick(ts) {
    if (disposed) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    drawParticles(dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (!disposed && rafId === null && !isFrozen()) {
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  setDiagram('landscape');
  drawParticles(0);
  ensureLoop();

  return {
    setDiagram,
    focusStage(id) {
      if (disposed) return;
      activeStageId = id;
      syncState();
      if (isFrozen()) drawParticles(0);
    },
    replayStage(id) {
      if (disposed) return;
      activeStageId = id;
      replayBoost = 2.6;
      paused = false;
      userMotionOverride = true;
      syncState();
      ensureLoop();
    },
    clearFocus() {
      if (disposed) return;
      activeStageId = null;
      syncState();
      if (isFrozen()) drawParticles(0);
    },
    setPaused(flag) {
      if (disposed) return;
      paused = Boolean(flag);
      if (!paused) userMotionOverride = true;
      syncState();
      if (!paused) ensureLoop();
      else drawParticles(0);
    },
    setSpeed(val) {
      if (disposed) return;
      const num = Number(val);
      speed = Number.isFinite(num) && num > 0 ? num : 1;
    },
    setWeather(next) {
      if (disposed) return;
      weather = { ...weather, ...next };
      syncState();
    },
    setLayer(name, enabled) {
      if (disposed) return;
      if (name === 'labels') showLabels = Boolean(enabled);
      if (name === 'arrows') showArrows = Boolean(enabled);
      if (name === 'rays') showRays = Boolean(enabled);
      syncState();
    },
    zoom(factor) {
      if (disposed) return;
      zoom = Math.max(1, Math.min(1.8, zoom * factor));
      syncState();
    },
    resetView() {
      if (disposed) return;
      zoom = 1;
      activeStageId = null;
      replayBoost = 0;
      syncState();
      if (isFrozen()) drawParticles(0);
    },
    dispose() {
      disposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = null;
      root.textContent = '';
    },
  };
}
