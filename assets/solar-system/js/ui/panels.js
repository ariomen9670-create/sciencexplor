/* ScienceXplor — Safe DOM Panel Renderers (zero innerHTML, strict CSP clean) */
import {
  SUN,
  PLANETS,
  ALL_MOONS,
  DATA_AS_OF,
  KM_PER_AU,
  formatKm,
  formatLightTime,
} from '../data/bodies.js';
import { SPACECRAFT } from '../data/spacecraft.js';
import { ISRO_MISSIONS } from '../data/isro-missions.js';
import { HIDDEN_FACTS } from '../data/hidden-facts.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function addMiniStat(grid, label, value) {
  const box = el('div', 'mini-stat');
  box.append(el('span', 'mini-stat-label', label), el('span', 'mini-stat-value', value));
  grid.appendChild(box);
}

function addListBlock(parent, title, items) {
  const block = el('div', 'panel-block');
  block.appendChild(el('h3', '', title));
  const ul = el('ul');
  items.forEach((item) => ul.appendChild(el('li', '', item)));
  block.appendChild(ul);
  parent.appendChild(block);
}

function addTextBlock(parent, title, text) {
  const block = el('div', 'panel-block');
  block.append(el('h3', '', title), el('p', '', text));
  parent.appendChild(block);
}

function makeSourceLink(url, label) {
  const a = el('a', 'source-link', `${label} ↗`);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

export function renderBodyInspector({ body, bodyEl, headKicker, headTitle, headSub, onSelectMoon, onOpenDistances, onOpenCompareSizes }) {
  headKicker.textContent = body.kind === 'star' ? 'Star · Origin of System' : `Planet #${body.order} · ${body.classification}`;
  headTitle.textContent = body.name;
  headSub.textContent = body.tagline;
  bodyEl.textContent = '';

  const grid = el('div', 'metrics-2col');
  addMiniStat(grid, 'Mean Diameter', `${body.diameterKm.toLocaleString('en-US')} km`);
  addMiniStat(grid, 'Distance from Sun', body.distanceKm === 0 ? '0 km (Center)' : `${body.distanceAU.toFixed(3)} AU (${formatKm(body.distanceKm)})`);
  addMiniStat(grid, 'Light Travel Time', body.distanceKm === 0 ? '0 s' : formatLightTime(body.distanceKm));
  addMiniStat(grid, 'Orbital Period', body.orbitalPeriodLabel);
  addMiniStat(grid, 'Rotation Period', body.rotationPeriodLabel);
  addMiniStat(grid, 'Surface Gravity', body.gravityLabel);
  addMiniStat(grid, 'Temperature', body.temperatureLabel);
  addMiniStat(grid, 'Known Moons', body.moonsDateNote);
  bodyEl.appendChild(grid);

  const scaleNote = el('p', 'callout-note', 'Visual scale in the 3D scene is log-compressed so every planet and moon stays visible. The measurements above are real NASA/JPL physical figures.');
  bodyEl.appendChild(scaleNote);

  addTextBlock(bodyEl, 'Atmosphere', body.atmosphere);
  addTextBlock(bodyEl, 'Composition & Structure', body.composition);

  const actionRow = el('div', 'inspector-actions');
  if (body.kind === 'planet' && onOpenDistances) {
    const compareBtn = el('button', 'dock-btn dock-btn--primary', `Compare distance →`);
    compareBtn.type = 'button';
    compareBtn.addEventListener('click', () => onOpenDistances(body.id));
    actionRow.appendChild(compareBtn);
  }
  if (onOpenCompareSizes) {
    const sizeBtn = el('button', 'dock-btn', `Compare size →`);
    sizeBtn.type = 'button';
    sizeBtn.addEventListener('click', () => onOpenCompareSizes(body.id));
    actionRow.appendChild(sizeBtn);
  }
  if (actionRow.childElementCount > 0) {
    bodyEl.appendChild(actionRow);
  }

  if (body.moons && body.moons.length > 0) {
    const mBlock = el('div', 'panel-block');
    mBlock.appendChild(el('h3', '', `Explorable Moons (${body.moons.length} featured)`));
    const chips = el('div', 'chip-row');
    body.moons.forEach((m) => {
      const btn = el('button', 'entity-chip', m.name);
      btn.type = 'button';
      btn.addEventListener('click', () => onSelectMoon(m.id));
      chips.appendChild(btn);
    });
    mBlock.appendChild(chips);
    bodyEl.appendChild(mBlock);
  }

  addListBlock(bodyEl, 'Key Scientific Discoveries', body.discoveries);
  addListBlock(bodyEl, 'Hidden Facts', body.hiddenFacts);
  bodyEl.appendChild(makeSourceLink(body.sourceUrl, 'Official NASA Science reference'));
}

export function renderMoonInspector({ moon, bodyEl, headKicker, headTitle, headSub, onSelectPlanet }) {
  const parent = PLANETS.find((p) => p.id === moon.parentId);
  headKicker.textContent = `Natural Satellite · Orbits ${parent ? parent.name : moon.parentId}`;
  headTitle.textContent = moon.name;
  headSub.textContent = moon.retrograde ? 'Retrograde orbit (circles opposite planet rotation)' : 'Natural moon — distinct from artificial satellites';
  bodyEl.textContent = '';

  const grid = el('div', 'metrics-2col');
  addMiniStat(grid, 'Diameter', `${moon.diameterKm.toLocaleString('en-US')} km`);
  addMiniStat(grid, 'Avg. Distance from Planet', `${moon.distanceFromPlanetKm.toLocaleString('en-US')} km`);
  addMiniStat(grid, 'Orbital Period', `${moon.orbitalPeriodDays} Earth days`);
  addMiniStat(grid, 'Orbit Type', moon.retrograde ? 'Retrograde' : moon.eccentric ? 'High eccentricity' : 'Prograde');
  bodyEl.appendChild(grid);

  addTextBlock(bodyEl, 'Overview', moon.summary);
  addTextBlock(bodyEl, 'Composition', moon.composition);
  addListBlock(bodyEl, 'Notable Scientific Facts', moon.facts);

  if (parent) {
    const backBtn = el('button', 'dock-btn', `← Back to ${parent.name}`);
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => onSelectPlanet(parent.id));
    bodyEl.appendChild(backBtn);
    bodyEl.appendChild(makeSourceLink(parent.sourceUrl, `NASA ${parent.name} Moons reference`));
  }
}

export function renderSpacecraftInspector({ craft, bodyEl, headKicker, headTitle, headSub, viewer }) {
  headKicker.textContent = `Artificial Spacecraft · ${craft.category}`;
  headTitle.textContent = craft.name;
  headSub.textContent = `${craft.agency} · Launched ${craft.launchDate}`;
  bodyEl.textContent = '';

  const pill = el('span', `status-pill status-pill--${craft.statusKind}`, craft.status);
  bodyEl.appendChild(pill);

  // Lazy-loaded real NASA GLB 3D Model Viewer
  const wrap = el('div', 'glb-stage-wrap');
  const stage = el('div', 'glb-stage');
  const cap = el('div', 'glb-caption');
  const capText = el('span', '', 'Initializing NASA 3D GLB viewer…');
  const spinBtn = el('button', 'dock-btn', 'Pause spin');
  spinBtn.type = 'button';
  let spinning = true;
  spinBtn.setAttribute('aria-pressed', 'false');
  spinBtn.addEventListener('click', () => {
    spinning = !spinning;
    viewer.setAutoSpin(spinning);
    spinBtn.textContent = spinning ? 'Pause spin' : 'Auto-spin';
    spinBtn.setAttribute('aria-pressed', String(!spinning));
  });
  cap.append(capText, spinBtn);
  wrap.append(stage, cap);
  bodyEl.appendChild(wrap);

  addTextBlock(bodyEl, 'Trajectory (Scientifically Honest)', craft.trajectoryLabel);
  addTextBlock(bodyEl, 'Mission Purpose', craft.purpose);
  addListBlock(bodyEl, 'Major Discoveries & Milestones', craft.discoveries);
  addTextBlock(bodyEl, 'Scientific Importance', craft.importance);
  bodyEl.appendChild(makeSourceLink(craft.sourceUrl, 'Official NASA mission page'));

  return { stage, capText };
}

export function renderMoonsDirectory(container, onSelectMoon) {
  container.textContent = '';
  container.appendChild(el('p', 'callout-note', `Showing 19 featured major moons across 6 planets. Official planetary moon counts reflect NASA Science & IAU Minor Planet Center updates as of ${DATA_AS_OF}.`));

  PLANETS.filter((p) => p.moons.length > 0).forEach((planet) => {
    const section = el('section', 'panel-block');
    section.appendChild(el('h3', '', `${planet.name} — ${planet.moonsDateNote}`));
    const grid = el('div', 'card-grid-3');
    planet.moons.forEach((m) => {
      const card = el('article', 'data-card');
      card.append(
        el('h4', '', m.name),
        el('p', '', `${m.diameterKm.toLocaleString('en-US')} km dia · ${m.orbitalPeriodDays} d orbit`),
        el('p', '', m.summary)
      );
      const btn = el('button', 'dock-btn', 'Inspect Moon →');
      btn.type = 'button';
      btn.addEventListener('click', () => onSelectMoon(m.id));
      card.appendChild(btn);
      grid.appendChild(card);
    });
    section.appendChild(grid);
    container.appendChild(section);
  });
}

export function renderSpacecraftCatalog(container, onSelectSpacecraft) {
  container.textContent = '';
  container.appendChild(el('p', 'callout-note', 'Artificial satellites & probes are displayed separately from natural moons. Select any spacecraft to inspect its real NASA 3D Resources (.glb) model in 360° and review its true trajectory (e.g., JWST operates at Sun–Earth L2; Voyager 1 & 2 travel in interstellar space).'));

  const grid = el('div', 'card-grid-2');
  SPACECRAFT.forEach((sc) => {
    const card = el('article', 'data-card');
    card.append(
      el('span', `status-pill status-pill--${sc.statusKind}`, sc.status),
      el('h3', '', sc.name),
      el('p', '', `${sc.agency} · ${sc.launchYear} · ${sc.trajectoryLabel}`),
      el('p', '', sc.purpose)
    );
    const btn = el('button', 'dock-btn dock-btn--primary', 'Open 3D GLB Model →');
    btn.type = 'button';
    btn.addEventListener('click', () => onSelectSpacecraft(sc.id));
    card.appendChild(btn);
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

export function renderDistancesPanel(container, initialA = 'earth', initialB = 'mars') {
  container.textContent = '';
  container.appendChild(
    el('p', 'callout-note', 'Planetary orbits are elliptical, so real planet-to-planet distance changes constantly! Average orbital spacing below is NOT the same as instantaneous distance, and the 3D scene uses log-compressed visual distances rather than true physical scale.')
  );

  // Interactive Comparison Controls
  const controls = el('div', 'compare-controls');
  const selA = el('select');
  const selB = el('select');
  PLANETS.forEach((p) => {
    const oA = el('option', '', p.name);
    oA.value = p.id;
    const oB = el('option', '', p.name);
    oB.value = p.id;
    selA.appendChild(oA);
    selB.appendChild(oB);
  });
  selA.value = PLANETS.some((p) => p.id === initialA) ? initialA : 'earth';
  selB.value = PLANETS.some((p) => p.id === initialB) ? initialB : 'mars';

  const lblA = el('label', '', 'Planet A ');
  lblA.appendChild(selA);
  const lblB = el('label', '', 'Planet B ');
  lblB.appendChild(selB);
  controls.append(lblA, lblB);
  container.appendChild(controls);

  const resultBox = el('div', 'card-grid-3');
  resultBox.setAttribute('aria-live', 'polite');
  container.appendChild(resultBox);

  function updateComparison() {
    const a = PLANETS.find((p) => p.id === selA.value);
    const b = PLANETS.find((p) => p.id === selB.value);
    resultBox.textContent = '';
    if (!a || !b) return;
    const avgGapAU = Math.abs(a.distanceAU - b.distanceAU);
    const avgGapKm = avgGapAU * KM_PER_AU;
    const closestApproachAU = a.id === b.id
      ? 0
      : Math.max(0, a.perihelionAU > b.aphelionAU ? a.perihelionAU - b.aphelionAU : b.perihelionAU > a.aphelionAU ? b.perihelionAU - a.aphelionAU : 0);
    const maxDistAU = a.id === b.id ? 0 : a.aphelionAU + b.aphelionAU;

    const addBox = (lbl, val, sub) => {
      const c = el('div', 'data-card');
      c.append(el('span', 'mini-stat-label', lbl), el('h3', '', val), el('p', '', sub));
      resultBox.appendChild(c);
    };

    addBox('Avg. Orbital Gap', `${avgGapAU.toFixed(3)} AU`, `${formatKm(avgGapKm)} · Light: ${formatLightTime(avgGapKm)}`);
    addBox('Closest Possible (Same Side)', `${closestApproachAU.toFixed(3)} AU`, `${formatKm(closestApproachAU * KM_PER_AU)} (elliptical est.)`);
    addBox('Farthest Possible (Opposite Sides)', `${maxDistAU.toFixed(3)} AU`, `${formatKm(maxDistAU * KM_PER_AU)} · Light: ${formatLightTime(maxDistAU * KM_PER_AU)}`);
  }

  selA.addEventListener('change', updateComparison);
  selB.addEventListener('change', updateComparison);
  updateComparison();

  // Visual Sun-to-Planet AU Bars
  const barsBlock = el('div', 'panel-block');
  barsBlock.appendChild(el('h3', '', 'Average Distance From Sun & Neighboring Orbit Spacing'));
  const maxAU = 30.047;
  PLANETS.forEach((p, idx) => {
    const row = el('div', 'dist-row');
    row.appendChild(el('strong', '', `${p.order}. ${p.name}`));
    const track = el('div', 'dist-track');
    const fill = el('div', 'dist-fill');
    fill.style.width = `${Math.max(2, (p.distanceAU / maxAU) * 100).toFixed(2)}%`;
    track.appendChild(fill);
    row.appendChild(track);
    const deltaText = idx > 0 ? ` (+${(p.distanceAU - PLANETS[idx - 1].distanceAU).toFixed(2)} AU)` : '';
    row.appendChild(el('span', 'dist-num', `${p.distanceAU.toFixed(2)} AU · ${formatLightTime(p.distanceKm)}${deltaText}`));
    barsBlock.appendChild(row);
  });
  container.appendChild(barsBlock);
}

export function renderHiddenFactsPanel(container) {
  container.textContent = '';

  const dayIdx = Math.floor(Date.now() / 86400000) % HIDDEN_FACTS.length;
  const fotd = HIDDEN_FACTS[dayIdx];
  const fotdCard = el('div', 'callout-note');
  const fotdStrong = el('strong', '', `Fact of the Day (${fotd.category}): ${fotd.title} — `);
  fotdCard.append(fotdStrong, document.createTextNode(`${fotd.body} (${fotd.source})`));
  container.appendChild(fotdCard);

  const cats = ['All', ...new Set(HIDDEN_FACTS.map((f) => f.category))];
  const chipRow = el('div', 'chip-row');
  const grid = el('div', 'card-grid-2');

  let activeCat = 'All';
  function renderGrid() {
    grid.textContent = '';
    HIDDEN_FACTS.filter((f) => activeCat === 'All' || f.category === activeCat).forEach((fact) => {
      const card = el('article', 'data-card');
      card.append(
        el('span', 'status-pill status-pill--active', fact.category),
        el('h3', '', fact.title),
        el('p', '', fact.body),
        el('span', 'mini-stat-label', `Source: ${fact.source}`)
      );
      grid.appendChild(card);
    });
    Array.from(chipRow.children).forEach((btn) => {
      const active = btn.getAttribute('data-cat') === activeCat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  cats.forEach((cat) => {
    const b = el('button', 'dock-btn', cat);
    b.type = 'button';
    b.setAttribute('data-cat', cat);
    b.setAttribute('aria-pressed', String(cat === 'All'));
    b.addEventListener('click', () => {
      activeCat = cat;
      renderGrid();
    });
    chipRow.appendChild(b);
  });

  container.append(chipRow, grid);
  renderGrid();
}

export function renderISROPanel(container) {
  container.textContent = '';
  container.appendChild(
    el('p', 'callout-note', 'Verified against ISRO official mission archives and the Department of Space Year-End Review (December 2026). Upcoming missions such as Gaganyaan (uncrewed G1 pending launch) and Venus Orbiter Mission (Shukrayaan, targeted March 2028) are explicitly labeled Upcoming — never presented as completed achievements.')
  );

  const timeline = el('div', 'isro-timeline');
  ISRO_MISSIONS.forEach((m) => {
    const card = el('article', m.image ? 'isro-card' : 'isro-card isro-card--text');
    if (m.image) {
      const fig = el('figure', 'isro-photo-wrap');
      const img = el('img', 'isro-photo');
      img.src = m.image;
      img.alt = `${m.name} — ISRO official mission visual`;
      img.loading = 'eager';
      fig.append(img, el('figcaption', '', m.imageCredit || 'ISRO (GODL-India)'));
      card.appendChild(fig);
    }

    const content = el('div');
    content.style.display = 'flex';
    content.style.flexDirection = 'column';
    content.style.gap = '8px';

    const topRow = el('div', 'chip-row');
    topRow.append(
      el('span', 'isro-year', `${m.year} · ${m.launchDate}`),
      el('span', `status-pill status-pill--${m.statusKind}`, m.status)
    );
    content.append(
      topRow,
      el('h3', '', m.name),
      el('p', '', `${m.category} · Launch Vehicle: ${m.vehicle}`),
      el('p', '', `Objective: ${m.objective}`),
      el('p', '', m.details)
    );
    const achList = el('ul');
    achList.style.margin = '4px 0';
    achList.style.paddingLeft = '18px';
    achList.style.color = '#cbd5e1';
    achList.style.fontSize = '13px';
    m.achievements.forEach((a) => achList.appendChild(el('li', '', a)));
    content.append(
      achList,
      el('p', '', `Discoveries / Impact: ${m.discoveries}`),
      makeSourceLink(m.sourceUrl, 'Official ISRO / PIB reference')
    );
    card.appendChild(content);
    timeline.appendChild(card);
  });
  container.appendChild(timeline);
}

export function renderCreditsPanel(container) {
  container.textContent = '';
  const items = [
    {
      title: 'NASA 3D Resources (Public Domain)',
      body: 'Real GLB 3D engineering models for ISS, Hubble, James Webb Space Telescope, Voyager 1/2, Parker Solar Probe, Juno, and Cassini–Huygens.',
      url: 'https://github.com/nasa/NASA-3D-Resources',
    },
    {
      title: 'Solar System Scope Planetary Textures (CC BY 4.0)',
      body: 'Equirectangular 2K maps of Sun, Mercury, Venus, Earth (day, night, clouds), Moon, Mars, Jupiter, Saturn & rings, Uranus, Neptune, and Milky Way based on NASA data. Credit: “Textures: Solar System Scope (solarsystemscope.com), CC BY 4.0.”',
      url: 'https://www.solarsystemscope.com/textures/',
    },
    {
      title: 'ISRO Mission Imagery (GODL-India)',
      body: 'Official photographs of Chandrayaan-1, Mangalyaan, Chandrayaan-2, Chandrayaan-3, and Aditya-L1 via Wikimedia Commons under Government Open Data License – India.',
      url: 'https://www.isro.gov.in/',
    },
    {
      title: 'Three.js 0.172.0 (MIT License)',
      body: 'Vendored locally with OrbitControls and GLTFLoader so the planetarium runs under strict CSP with zero CDN failure risk.',
      url: 'https://threejs.org/',
    },
  ];
  const grid = el('div', 'card-grid-2');
  items.forEach((it) => {
    const c = el('article', 'data-card');
    c.append(el('h3', '', it.title), el('p', '', it.body), makeSourceLink(it.url, 'Source & License'));
    grid.appendChild(c);
  });
  container.appendChild(grid);
}

export function renderQuizModal(container, topicData, storageKey) {
  container.textContent = '';
  const quizItems = topicData ? topicData.quiz : [];
  const answered = new Array(quizItems.length).fill(null);

  const scoreBar = el('p', 'callout-note', `Answer all ${quizItems.length} questions to save your Solar System module progress on ScienceXplor.`);
  container.appendChild(scoreBar);

  function saveComplete() {
    try {
      const raw = window.localStorage.getItem(storageKey);
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list) && !list.includes('solar-system')) {
        window.localStorage.setItem(storageKey, JSON.stringify([...list, 'solar-system']));
      }
    } catch (_e) {
      /* Ignore storage failure */
    }
  }

  function updateScore() {
    const done = answered.filter((v) => v !== null).length;
    const right = answered.filter((v) => v === true).length;
    if (done === quizItems.length) {
      scoreBar.textContent = `Final Score: ${right} / ${quizItems.length}` + (right >= 2 ? ' — Solar System module completed and saved!' : ' — Retry to master all concepts.');
      if (right >= 2) saveComplete();
    } else {
      scoreBar.textContent = `${done} / ${quizItems.length} answered — continue below.`;
    }
  }

  quizItems.forEach((q, idx) => {
    const card = el('article', 'quiz-item');
    card.appendChild(el('p', 'quiz-question', `${idx + 1}. ${q.question}`));
    const opts = el('div', 'quiz-options');
    const fb = el('p', 'quiz-feedback');
    fb.hidden = true;
    const btns = q.options.map((text, optIdx) => {
      const b = el('button', 'quiz-option');
      b.type = 'button';
      b.appendChild(el('span', '', text));
      b.addEventListener('click', () => {
        if (answered[idx] !== null) return;
        const ok = optIdx === q.answerIndex;
        answered[idx] = ok;
        btns.forEach((other, i) => {
          other.disabled = true;
          if (i === q.answerIndex) {
            other.classList.add('is-correct');
            other.appendChild(el('span', '', '✓ Correct'));
          } else if (i === optIdx && !ok) {
            other.classList.add('is-wrong');
            other.appendChild(el('span', '', '✗ Selected'));
          }
        });
        fb.textContent = (ok ? 'Correct: ' : `Not quite (${q.options[q.answerIndex]}): `) + q.explanation;
        fb.hidden = false;
        updateScore();
      });
      opts.appendChild(b);
      return b;
    });
    card.append(opts, fb);
    container.appendChild(card);
  });

  const retryBtn = el('button', 'dock-btn dock-btn--primary', 'Reset Quiz');
  retryBtn.type = 'button';
  retryBtn.addEventListener('click', () => renderQuizModal(container, topicData, storageKey));
  container.appendChild(retryBtn);
}
