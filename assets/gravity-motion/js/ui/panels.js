/* ScienceXplor — Safe DOM Panel Renderers for Gravity & Motion 3D Lab (zero innerHTML) */
import { PLANET_GRAVITY } from '../physics/solver.js';
import { HIDDEN_FACTS, GLOSSARY, REFERENCES, PHYSICS_QUIZ } from '../data/experiments.js';

const STORAGE_KEY = 'sciencexplor_completed_modules_v1';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function safeLink(url, label) {
  const a = el('a', 'ext-link', `${label} ↗`);
  try {
    const u = new URL(url);
    if (u.protocol === 'https:') {
      a.href = u.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      return a;
    }
  } catch {
    // inert
  }
  a.href = '#';
  return a;
}

function markCompleted(id) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const safe = Array.isArray(list) ? list : [];
    if (!safe.includes(id)) {
      safe.push(id);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
    }
  } catch {
    // private mode fallback
  }
}

export function renderPlanetComparePanel(container, massKg = 10) {
  container.textContent = '';
  let mass = massKg;
  const ctrl = el('div', 'param-row');
  const lbl = el('label', '', 'Object Mass (kg):');
  lbl.htmlFor = 'cmp-mass-input';
  const input = document.createElement('input');
  input.type = 'number';
  input.id = 'cmp-mass-input';
  input.min = '1';
  input.max = '500';
  input.value = String(mass);
  input.className = 'num-input';
  ctrl.append(lbl, input);

  const table = el('table', 'sci-table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  ['Celestial Body', 'Surface Gravity (m/s²)', 'Mass (kg)', 'Weight W = mg (N)', 'Relative to Earth'].forEach((h) => {
    const th = el('th', '', h);
    th.scope = 'col';
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  const tbody = document.createElement('tbody');
  table.append(thead, tbody);

  const draw = () => {
    tbody.textContent = '';
    PLANET_GRAVITY.forEach((p) => {
      const w = mass * p.g;
      const tr = document.createElement('tr');
      tr.append(
        el('td', 'td-strong', p.name),
        el('td', 'td-mono', p.g.toFixed(2)),
        el('td', 'td-mono', `${mass.toFixed(1)}`),
        el('td', 'td-mono', `${w.toFixed(2)} N`),
        el('td', 'td-mono', `${(p.g / 9.80665).toFixed(2)}×`)
      );
      tbody.appendChild(tr);
    });
  };
  input.addEventListener('input', () => {
    const v = Number(input.value);
    if (Number.isFinite(v) && v >= 1) {
      mass = Math.min(500, v);
      draw();
    }
  });
  draw();
  container.append(
    el('p', 'modal-intro', 'Mass stays constant on every world; weight scales linearly with local gravitational acceleration g (NASA/JPL).'),
    ctrl,
    table
  );
}

export function renderFactsPanel(container) {
  container.textContent = '';
  const grid = el('div', 'card-grid-2');
  HIDDEN_FACTS.forEach((f) => {
    const card = el('article', 'info-card');
    card.append(el('h3', '', f.title), el('p', '', f.body));
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

export function renderGlossaryPanel(container) {
  container.textContent = '';
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'search-field';
  search.placeholder = 'Filter physics terms (e.g. inertia, verlet, mass)…';
  search.setAttribute('aria-label', 'Filter physics glossary terms');
  const grid = el('dl', 'glossary-grid');
  const draw = (q) => {
    grid.textContent = '';
    const norm = q.trim().toLowerCase();
    const list = norm ? GLOSSARY.filter((g) => g.term.toLowerCase().includes(norm) || g.def.toLowerCase().includes(norm)) : GLOSSARY;
    list.forEach((g) => {
      const box = el('div', 'glossary-card');
      box.append(el('dt', '', g.term), el('dd', '', g.def));
      grid.appendChild(box);
    });
  };
  search.addEventListener('input', () => draw(search.value));
  draw('');
  container.append(search, grid);
}

export function renderQuizPanel(container) {
  container.textContent = '';
  const status = el('p', 'modal-intro', 'Answer all 3 questions to record Gravity & Motion module completion.');
  status.setAttribute('aria-live', 'polite');
  const summary = el('div', 'quiz-summary');
  summary.setAttribute('aria-live', 'polite');
  summary.hidden = true;
  const answers = new Array(PHYSICS_QUIZ.length).fill(null);
  const list = el('div', 'quiz-list');

  const update = () => {
    const answered = answers.filter((a) => a !== null).length;
    const correct = answers.filter((a, i) => a === PHYSICS_QUIZ[i].answerIndex).length;
    status.textContent = `${answered} / ${PHYSICS_QUIZ.length} answered`;
    if (answered === PHYSICS_QUIZ.length) {
      summary.hidden = false;
      summary.textContent = `Score: ${correct} / ${PHYSICS_QUIZ.length} — Gravity & Motion marked complete!`;
      markCompleted('gravity-motion');
    }
  };

  PHYSICS_QUIZ.forEach((q, qi) => {
    const card = el('article', 'quiz-card');
    card.appendChild(el('h3', '', `${qi + 1}. ${q.question}`));
    const opts = el('div', 'quiz-opts');
    const fb = el('p', 'panel-note');
    fb.hidden = true;
    q.options.forEach((opt, oi) => {
      const b = el('button', 'quiz-opt', opt);
      b.type = 'button';
      b.addEventListener('click', () => {
        answers[qi] = oi;
        Array.from(opts.children).forEach((btn, bi) => {
          btn.classList.remove('is-correct', 'is-wrong');
          if (bi === q.answerIndex) {
            btn.classList.add('is-correct');
            btn.textContent = `✓ Correct — ${q.options[bi]}`;
          } else if (bi === oi) {
            btn.classList.add('is-wrong');
            btn.textContent = `✗ Incorrect — ${q.options[bi]}`;
          } else {
            btn.textContent = q.options[bi];
          }
        });
        fb.hidden = false;
        fb.textContent = q.explanation;
        update();
      });
      opts.appendChild(b);
    });
    card.append(opts, fb);
    list.appendChild(card);
  });

  container.append(status, list, summary);
}

export function renderCreditsPanel(container) {
  container.textContent = '';
  container.appendChild(
    el('p', 'modal-intro', 'Zero AI-generated images, illustrations, or 3D models are used in this Physics Lab.')
  );
  const assets = el('section', 'panel-block');
  assets.appendChild(el('h3', '', 'Externally Sourced 3D Models & Textures'));
  const ul = document.createElement('ul');
  [
    ['Poly Haven — food_apple_01 (1K PBR glTF, CC0 1.0)', 'https://polyhaven.com/a/food_apple_01'],
    ['Poly Haven — baseball_01 (1K PBR glTF, CC0 1.0)', 'https://polyhaven.com/a/baseball_01'],
    ['Poly Haven — cardboard_box_01 (1K PBR glTF, CC0 1.0)', 'https://polyhaven.com/a/cardboard_box_01'],
    ['NASA 3D Resources — ISS.glb (Public Domain)', 'https://science.nasa.gov/3d-resources/'],
    ['Solar System Scope — Planetary textures (CC BY 4.0)', 'https://www.solarsystemscope.com/textures/'],
    ['Three.js 0.172.0 (MIT License)', 'https://github.com/mrdoob/three.js/'],
  ].forEach(([lbl, url]) => {
    const li = document.createElement('li');
    li.appendChild(safeLink(url, lbl));
    ul.appendChild(li);
  });
  assets.appendChild(ul);

  const disc = el('section', 'panel-block');
  disc.append(
    el('h3', '', 'Mathematical Proxy Geometry Disclosure'),
    el('p', '', 'Free downloadable GLB desk pendulum rigs without login walls were unavailable. The pendulum frame/rod/bob, lab grid, ramp track, gravitational field rings, and force/velocity arrows use simple mathematical Three.js proxies — not presented as externally sourced artistic models.')
  );

  const refs = el('section', 'panel-block');
  refs.appendChild(el('h3', '', 'Scientific References'));
  const rul = document.createElement('ul');
  REFERENCES.forEach((r) => {
    const li = document.createElement('li');
    li.appendChild(safeLink(r.url, r.label));
    rul.appendChild(li);
  });
  refs.appendChild(rul);

  container.append(assets, disc, refs);
}
