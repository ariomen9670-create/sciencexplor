/* ScienceXplor — Safe DOM Panel Renderers for Water Cycle (zero innerHTML) */
import { WATER_STAGES, COMPARISONS, STAGE_QUIZ } from '../data/stages.js';
import { WATER_DISTRIBUTION, RESIDENCE_TIMES, HIDDEN_FACTS, FACT_CATEGORIES } from '../data/facts.js';
import { GLOSSARY_TERMS, WATER_MOLECULES } from '../data/glossary.js';

const STORAGE_KEY = 'sciencexplor_completed_modules_v1';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function safeLink(href, label, className = 'ext-link') {
  const a = el('a', className, label);
  try {
    const u = new URL(href);
    if (u.protocol === 'https:') {
      a.href = u.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      return a;
    }
  } catch {
    // Fallback to safe inert anchor
  }
  a.href = '#';
  return a;
}

function readCompleted() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markCompleted(id) {
  try {
    const list = readCompleted();
    if (!list.includes(id)) {
      list.push(id);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
  } catch {
    // Storage unavailable (private mode or quota)
  }
}

export function renderStageInspector(container, stage, { onReplay, onPrev, onNext, onClose, onOpenMolecules }) {
  container.textContent = '';

  const head = el('div', 'insp-head');
  const eyebrow = el('div', 'insp-eyebrow');
  const badge = el('span', 'insp-badge', `Stage ${stage.order} of ${WATER_STAGES.length}`);
  badge.style.backgroundColor = stage.color;
  const phase = el('span', 'insp-phase', stage.phaseChange);
  eyebrow.append(badge, phase);

  const closeBtn = el('button', 'icon-btn', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close stage details');
  closeBtn.addEventListener('click', onClose);
  head.append(eyebrow, closeBtn);

  const title = el('h2', 'insp-title', stage.name);

  // Handcrafted MIT SVG stage illustration
  const media = el('figure', 'insp-media');
  const img = el('img', 'insp-svg-img');
  img.src = stage.svg;
  img.alt = stage.svgAlt;
  img.width = 1536;
  img.height = 768;
  img.decoding = 'async';
  media.appendChild(img);

  const metaGrid = el('div', 'insp-meta-grid');
  const dCard = el('div', 'insp-meta-card');
  dCard.append(el('span', 'meta-label', 'Primary Driver'), el('strong', 'meta-value', stage.driver));
  const eCard = el('div', 'insp-meta-card');
  eCard.append(el('span', 'meta-label', 'Energy Flow'), el('strong', 'meta-value', stage.energyTag));
  metaGrid.append(dCard, eCard);

  const actionRow = el('div', 'insp-actions');
  const replayBtn = el('button', 'btn-pill btn-pill--primary', '↻ Replay stage');
  replayBtn.type = 'button';
  replayBtn.addEventListener('click', () => onReplay(stage.id));
  actionRow.appendChild(replayBtn);

  if (['evaporation', 'condensation', 'precipitation'].includes(stage.id)) {
    const molBtn = el('button', 'btn-pill btn-pill--ghost', 'Inspect H₂O 3D');
    molBtn.type = 'button';
    molBtn.addEventListener('click', onOpenMolecules);
    actionRow.appendChild(molBtn);
  }

  const body = el('div', 'insp-body');
  body.append(
    el('p', 'insp-lead', stage.summary),
    el('h3', 'insp-sub', 'How it works'),
    el('p', 'insp-text', stage.mechanism),
    el('h3', 'insp-sub', 'Role of the Sun'),
    el('p', 'insp-text', stage.sunRole),
    el('h3', 'insp-sub', 'Real-world examples')
  );
  const ul = el('ul', 'insp-list');
  stage.examples.forEach((ex) => ul.appendChild(el('li', '', ex)));
  body.appendChild(ul);

  const factBox = el('div', 'insp-fact');
  factBox.append(el('span', 'insp-fact-label', 'Scientific Fact'), el('p', 'insp-fact-text', stage.fact));
  body.appendChild(factBox);

  const sourceRow = el('p', 'insp-source');
  sourceRow.append('Source: ', safeLink(stage.source.url, stage.source.label));
  body.appendChild(sourceRow);

  const foot = el('div', 'insp-foot');
  const prevBtn = el('button', 'btn-pill btn-pill--ghost', '← Previous');
  prevBtn.type = 'button';
  prevBtn.addEventListener('click', onPrev);
  const nextBtn = el('button', 'btn-pill btn-pill--primary', 'Next stage →');
  nextBtn.type = 'button';
  nextBtn.addEventListener('click', onNext);
  foot.append(prevBtn, nextBtn);

  container.append(head, title, media, metaGrid, actionRow, body, foot);
}

export function renderStagesDirectory(container, activeStageId, onSelectStage) {
  container.textContent = '';
  container.appendChild(
    el('p', 'modal-intro', 'Choose any of the 7 core stages of Earth’s hydrologic cycle to focus the 3D cutaway diorama or 2D diagram and inspect the science.')
  );
  const grid = el('div', 'stage-dir-grid');
  WATER_STAGES.forEach((stage) => {
    const card = el('button', `stage-dir-card${activeStageId === stage.id ? ' is-active' : ''}`);
    card.type = 'button';
    const thumb = el('img', 'stage-dir-img');
    thumb.src = stage.svg;
    thumb.alt = '';
    thumb.decoding = 'async';
    const info = el('div', 'stage-dir-info');
    const top = el('div', 'stage-dir-top');
    const pill = el('span', 'stage-dir-num', String(stage.order));
    pill.style.backgroundColor = stage.color;
    top.append(pill, el('span', 'stage-dir-phase', stage.phaseChange));
    info.append(top, el('h3', 'stage-dir-title', stage.name), el('p', 'stage-dir-desc', stage.summary));
    card.append(thumb, info);
    card.addEventListener('click', () => onSelectStage(stage.id));
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

export function renderMoleculesPanel(container, { mountViewer }) {
  container.textContent = '';
  container.appendChild(
    el('p', 'modal-intro', 'Explore real CC BY 4.0 3D molecular and droplet models from Sketchfab to see how polarity and hydrogen bonds power evaporation, clouds, and rain.')
  );

  let currentViewer = null;

  const tabs = el('div', 'chip-row');
  const stageBox = el('div', 'mol-stage');
  const canvasBox = el('div', 'mol-canvas');
  const statusEl = el('p', 'mol-status', 'Loading…');
  stageBox.append(canvasBox, statusEl);

  const infoBox = el('div', 'mol-info');

  function activate(idx) {
    const item = WATER_MOLECULES[idx];
    Array.from(tabs.children).forEach((b, i) => {
      b.classList.toggle('is-active', i === idx);
      b.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
    });
    if (currentViewer) {
      currentViewer.dispose();
      currentViewer = null;
    }
    canvasBox.textContent = '';
    currentViewer = mountViewer(canvasBox, item.model, (msg) => {
      statusEl.textContent = msg;
    });
    infoBox.textContent = '';
    infoBox.append(
      el('h3', 'mol-title', item.name),
      el('span', 'mol-formula', item.formula),
      el('p', 'insp-text', item.summary),
      el('p', 'insp-source', `Model credit: ${item.credit}`)
    );
  }

  WATER_MOLECULES.forEach((m, idx) => {
    const b = el('button', 'chip-btn', m.name);
    b.type = 'button';
    b.addEventListener('click', () => activate(idx));
    tabs.appendChild(b);
  });

  container.append(tabs, stageBox, infoBox);
  activate(0);

  return () => {
    if (currentViewer) {
      currentViewer.dispose();
      currentViewer = null;
    }
  };
}

export function renderFactsPanel(container) {
  container.textContent = '';

  // Earth's Water Distribution bars (USGS verified)
  const distSection = el('section', 'panel-block');
  distSection.append(
    el('h3', 'panel-h3', 'Where is Earth’s Water? (USGS Data)'),
    el('p', 'panel-note', 'Total global volume ≈ 1,386 million km³. Freshwater is only ~2.5% of the total.')
  );
  const bars = el('div', 'dist-bars');
  WATER_DISTRIBUTION.forEach((item) => {
    const row = el('div', 'dist-row');
    const lbl = el('div', 'dist-lbl');
    lbl.append(el('strong', '', item.label), el('span', 'dist-detail', item.detail));
    const track = el('div', 'dist-track');
    const fill = el('div', 'dist-fill');
    fill.style.width = `${Math.max(1.5, item.pct)}%`;
    fill.style.backgroundColor = item.color;
    track.appendChild(fill);
    const val = el('span', 'dist-pct', `${item.pct}%`);
    row.append(lbl, track, val);
    bars.appendChild(row);
  });
  distSection.appendChild(bars);
  container.appendChild(distSection);

  // Filterable Hidden Facts
  const factsHeader = el('h3', 'panel-h3', 'Hidden Facts & Discoveries');
  const chips = el('div', 'chip-row');
  const grid = el('div', 'facts-grid');
  let activeCat = 'All';

  function drawFacts() {
    grid.textContent = '';
    const list = activeCat === 'All' ? HIDDEN_FACTS : HIDDEN_FACTS.filter((f) => f.category === activeCat);
    list.forEach((fact) => {
      const card = el('article', 'fact-card');
      card.append(
        el('span', 'fact-cat', fact.category),
        el('h4', 'fact-title', fact.title),
        el('p', 'fact-body', fact.body),
        el('span', 'fact-src', fact.source)
      );
      grid.appendChild(card);
    });
  }

  FACT_CATEGORIES.forEach((cat) => {
    const btn = el('button', `chip-btn${cat === activeCat ? ' is-active' : ''}`, cat);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', cat === activeCat ? 'true' : 'false');
    btn.addEventListener('click', () => {
      activeCat = cat;
      Array.from(chips.children).forEach((c) => {
        const on = c.textContent === cat;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      drawFacts();
    });
    chips.appendChild(btn);
  });

  drawFacts();

  // Residence time table
  const resSection = el('section', 'panel-block');
  resSection.append(el('h3', 'panel-h3', 'Average Water Residence Times'));
  const table = el('table', 'sci-table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  ['Reservoir', 'Typical Time', 'Note'].forEach((h) => hr.appendChild(el('th', '', h)));
  thead.appendChild(hr);
  const tbody = document.createElement('tbody');
  RESIDENCE_TIMES.forEach((r) => {
    const tr = document.createElement('tr');
    tr.append(el('td', 'td-strong', r.store), el('td', 'td-mono', r.time), el('td', '', r.note));
    tbody.appendChild(tr);
  });
  table.append(thead, tbody);
  resSection.appendChild(table);

  container.append(factsHeader, chips, grid, resSection);
}

export function renderComparePanel(container) {
  container.textContent = '';
  container.appendChild(
    el('p', 'modal-intro', 'Side-by-side comparisons of closely related hydrologic processes that learners frequently confuse.')
  );
  COMPARISONS.forEach((cmp) => {
    const sec = el('section', 'panel-block');
    sec.append(el('h3', 'panel-h3', cmp.title), el('p', 'panel-note', cmp.subtitle));
    const table = el('table', 'sci-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Aspect', cmp.columns[0], cmp.columns[1]].forEach((h) => hr.appendChild(el('th', '', h)));
    thead.appendChild(hr);
    const tbody = document.createElement('tbody');
    cmp.rows.forEach((row) => {
      const tr = document.createElement('tr');
      tr.append(el('td', 'td-strong', row.aspect), el('td', '', row.a), el('td', '', row.b));
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    sec.appendChild(table);
    container.appendChild(sec);
  });
}

export function renderGlossaryPanel(container) {
  container.textContent = '';
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'glossary-search';
  search.placeholder = 'Filter terms (e.g. aquifer, dew point, stomata)…';
  search.setAttribute('aria-label', 'Filter water cycle glossary terms');

  const emptyMsg = el('p', 'panel-note');
  emptyMsg.hidden = true;
  emptyMsg.setAttribute('aria-live', 'polite');
  const list = el('dl', 'glossary-list');

  function draw(q) {
    list.textContent = '';
    const norm = q.trim().toLowerCase();
    const matches = norm
      ? GLOSSARY_TERMS.filter((g) => g.term.toLowerCase().includes(norm) || g.def.toLowerCase().includes(norm))
      : GLOSSARY_TERMS;
    if (!matches.length) {
      emptyMsg.textContent = `No terms match "${q}".`;
      emptyMsg.hidden = false;
      return;
    }
    emptyMsg.hidden = true;
    matches.forEach((g) => {
      const item = el('div', 'glossary-item');
      item.append(el('dt', 'glossary-term', g.term), el('dd', 'glossary-def', g.def));
      list.appendChild(item);
    });
  }

  search.addEventListener('input', () => draw(search.value));
  draw('');
  container.append(search, emptyMsg, list);
}

export function renderQuizPanel(container) {
  container.textContent = '';
  const status = el('p', 'modal-intro', 'Answer all 3 questions to record Water Cycle module completion on ScienceXplor.');
  status.setAttribute('aria-live', 'polite');
  const scoreBox = el('div', 'quiz-summary');
  scoreBox.setAttribute('aria-live', 'polite');
  scoreBox.hidden = true;

  const list = el('div', 'quiz-list');
  const answers = new Array(STAGE_QUIZ.length).fill(null);

  function updateSummary() {
    const answered = answers.filter((a) => a !== null).length;
    const correct = answers.filter((a, i) => a === STAGE_QUIZ[i].answerIndex).length;
    status.textContent = `${answered} / ${STAGE_QUIZ.length} answered`;
    if (answered === STAGE_QUIZ.length) {
      scoreBox.hidden = false;
      scoreBox.textContent = `Score: ${correct} / ${STAGE_QUIZ.length} — Water Cycle marked complete in your ScienceXplor progress!`;
      markCompleted('water-cycle');
    } else {
      scoreBox.hidden = true;
    }
  }

  function build() {
    list.textContent = '';
    STAGE_QUIZ.forEach((q, qi) => {
      const card = el('article', 'quiz-item');
      card.appendChild(el('h3', 'quiz-q', `${qi + 1}. ${q.question}`));
      const opts = el('div', 'quiz-opts');
      const feedback = el('p', 'quiz-feedback');
      feedback.setAttribute('aria-live', 'polite');
      feedback.hidden = true;

      q.options.forEach((optText, oi) => {
        const btn = el('button', 'quiz-option', optText);
        btn.type = 'button';
        btn.addEventListener('click', () => {
          answers[qi] = oi;
          Array.from(opts.children).forEach((b, bi) => {
            b.classList.remove('is-correct', 'is-wrong');
            if (bi === q.answerIndex) {
              b.classList.add('is-correct');
              b.textContent = `✓ Correct — ${q.options[bi]}`;
            } else {
              b.textContent = q.options[bi];
              if (bi === oi) b.classList.add('is-wrong');
            }
          });
          feedback.hidden = false;
          feedback.textContent = q.explanation;
          updateSummary();
        });
        opts.appendChild(btn);
      });

      card.append(opts, feedback);
      list.appendChild(card);
    });
  }

  const retryBtn = el('button', 'btn-pill btn-pill--ghost', 'Reset quiz');
  retryBtn.type = 'button';
  retryBtn.addEventListener('click', () => {
    answers.fill(null);
    build();
    updateSummary();
  });

  build();
  container.append(status, list, scoreBox, retryBtn);
}

export function renderCreditsPanel(container) {
  container.textContent = '';
  container.appendChild(
    el('p', 'modal-intro', 'Every 3D model, 2D scientific cross-section, and stage illustration comes from freely licensed human-created or public-domain sources. Zero AI-generated assets are used in this Water Cycle module.')
  );

  const modelLinks = [
    ['Water Cycle (Animated) — RODX81 (shared by Clement Abai), CC BY 4.0', 'https://sketchfab.com/3d-models/water-cycle-animated-203e16058fa94e618829447db71ddba4'],
    ['Fluffy Cloud — Loïc Norgeot, CC BY 4.0', 'https://sketchfab.com/3d-models/fluffy-cloud-2c887a28840f47cfae6b5dee0d11b842'],
    ['Looping Snow 2 — Elin, CC BY 4.0', 'https://sketchfab.com/3d-models/looping-snow-2-939d059c7a43424f93c3e8e44e1d5489'],
    ['drop of water — furret, CC BY 4.0', 'https://sketchfab.com/3d-models/drop-of-water-dcbdc5e8905449ad95a47720e4d3c57c'],
    ['H2O Molecule — Mehdi Mirzaie, CC BY 4.0', 'https://sketchfab.com/3d-models/h2o-molecule-e181944932084b5dbb4d5b625a5e9b10'],
    ['Structure of liquid water — Justus Mutanen, CC BY 4.0', 'https://sketchfab.com/3d-models/structure-of-liquid-water-bbf17bb125f440d5ab2c71af13e5e6eb'],
    ['Low Poly Tree Scene Free — Nicholas-3D, CC BY 4.0', 'https://sketchfab.com/3d-models/low-poly-tree-scene-free-89daa5e21f0d4f08a59dba0d566e88bd'],
    ['Plants Asset Set — Em Marshall, CC BY 4.0', 'https://sketchfab.com/3d-models/plants-asset-set-2edf52774f4d4cde8d8c3a19b8dda205'],
  ];
  const mBlock = el('section', 'panel-block');
  mBlock.appendChild(el('h3', 'panel-h3', '3D Models (CC BY 4.0 via Sketchfab / Zeus-Cyclonix)'));
  const mUl = el('ul', 'insp-list');
  modelLinks.forEach(([label, url]) => {
    const li = document.createElement('li');
    li.appendChild(safeLink(url, label));
    mUl.appendChild(li);
  });
  mBlock.append(mUl, el('p', 'panel-note', 'No GPL-3.0 source code was copied. Magma-colored map/emissiveMap pixels of water-cycle.glb are repainted at runtime into slate bedrock.'));
  container.appendChild(mBlock);

  const assetLinks = [
    ['USGS Natural Water Cycle (no text) — Public Domain (PD-USGov)', 'https://commons.wikimedia.org/wiki/File:Watercycle-notext.jpg'],
    ['Water cycle diagram (vector SVG, based on UPGro) — CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Water_cycle_diagram.svg'],
    ['Sun surface texture — Solar System Scope, CC BY 4.0', 'https://www.solarsystemscope.com/textures/'],
    ['10 handcrafted stage SVGs — Maninae/follow-the-drop (SVG fallback set), MIT', 'https://github.com/Maninae/follow-the-drop'],
    ['Three.js 0.172.0 — MIT License', 'https://github.com/mrdoob/three.js/'],
  ];
  const aBlock = el('section', 'panel-block');
  aBlock.appendChild(el('h3', 'panel-h3', '2D Diagrams, Sun Texture & Stage Illustrations'));
  const aUl = el('ul', 'insp-list');
  assetLinks.forEach(([label, url]) => {
    const li = document.createElement('li');
    li.appendChild(safeLink(url, label));
    aUl.appendChild(li);
  });
  aBlock.append(aUl, el('p', 'panel-note', 'CC BY-SA 4.0 applies to the unmodified Wikimedia vector SVG; see assets/water-cycle/CREDITS.md for full license links.'));
  container.appendChild(aBlock);

  const refs = el('section', 'panel-block');
  refs.appendChild(el('h3', 'panel-h3', 'Scientific References'));
  const ul = el('ul', 'insp-list');
  [
    ['USGS Water Science School — The Water Cycle', 'https://www.usgs.gov/water-science-school/science/water-cycle'],
    ['USGS — How Much Water is There on Earth?', 'https://www.usgs.gov/water-science-school/science/how-much-water-there-earth'],
    ['NASA Earth Observatory — The Water Cycle', 'https://science.nasa.gov/earth/earth-observatory/the-water-cycle/'],
    ['NOAA — Hydrologic Cycle', 'https://www.weather.gov/jetstream/hydro'],
  ].forEach(([label, url]) => {
    const li = document.createElement('li');
    li.appendChild(safeLink(url, label));
    ul.appendChild(li);
  });
  refs.appendChild(ul);
  container.appendChild(refs);
}
