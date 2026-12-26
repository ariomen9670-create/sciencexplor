/* ScienceXplor — Safe DOM Panel Renderers for Photosynthesis 3D Lab (zero innerHTML) */
import {
  PROCESS_STAGES,
  RESPIRATION_COMPARE,
  HIDDEN_FACTS,
  GLOSSARY,
  REFERENCES,
  PHOTO_QUIZ,
} from '../data/science-data.js';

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
    // inert fallback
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

export function renderStagesPanel(container, { onSelectStage }) {
  container.textContent = '';
  container.appendChild(
    el('p', 'modal-intro', 'Follow matter and energy through all 6 stages of photosynthesis. Selecting a stage jumps the 3D scene to the matching scale.')
  );
  const grid = el('div', 'card-grid-2');
  PROCESS_STAGES.forEach((s) => {
    const card = el('article', 'info-card');
    card.append(
      el('span', 'card-kicker', `Stage ${s.order} · ${s.view.toUpperCase()} view`),
      el('h3', '', s.name),
      el('p', '', s.summary),
      el('p', 'panel-note', s.detail)
    );
    const btn = el('button', 'dock-btn dock-btn--primary', `Show Stage ${s.order} in 3D →`);
    btn.type = 'button';
    btn.addEventListener('click', () => onSelectStage(s));
    card.appendChild(btn);
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

export function renderDiagramsPanel(container, diagramType) {
  container.textContent = '';
  const isLeaf = diagramType === 'leaf';
  const wrap = el('figure', 'diagram-fig');
  const img = document.createElement('img');
  img.src = isLeaf ? '../assets/photosynthesis/diagrams/leaf-tissue-structure.svg' : '../assets/photosynthesis/diagrams/chloroplast.svg';
  img.alt = isLeaf
    ? 'Detailed leaf cross-section anatomy showing cuticle, upper epidermis, palisade mesophyll, spongy mesophyll, xylem, phloem, guard cells, and stomata'
    : 'Detailed chloroplast structure showing outer membrane, inner membrane, stroma, thylakoid lumen, grana stacks, and lamellae';
  img.className = 'diagram-svg-img';
  const cap = el(
    'figcaption',
    'panel-note',
    isLeaf
      ? 'Reference diagram: File:Leaf_Tissue_Structure.svg by Zephyris via Wikimedia Commons (CC BY-SA 3.0).'
      : 'Reference diagram: File:Chloroplast.svg by SuperManu via Wikimedia Commons (CC BY-SA 3.0).'
  );
  wrap.append(img, cap);
  container.appendChild(wrap);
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

  const cmp = el('section', 'panel-block');
  cmp.appendChild(el('h3', '', 'Photosynthesis vs Cellular Respiration'));
  const table = el('table', 'sci-table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  ['Aspect', 'Photosynthesis', 'Cellular Respiration'].forEach((h) => hr.appendChild(el('th', '', h)));
  thead.appendChild(hr);
  const tbody = document.createElement('tbody');
  RESPIRATION_COMPARE.forEach((r) => {
    const tr = document.createElement('tr');
    tr.append(el('td', 'td-strong', r.aspect), el('td', '', r.photo), el('td', '', r.resp));
    tbody.appendChild(tr);
  });
  table.append(thead, tbody);
  cmp.appendChild(table);
  container.appendChild(cmp);
}

export function renderGlossaryPanel(container) {
  container.textContent = '';
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'search-field';
  search.placeholder = 'Filter terms (e.g. RuBisCO, stroma, G3P)…';
  search.setAttribute('aria-label', 'Filter photosynthesis glossary terms');
  const list = el('dl', 'glossary-grid');
  const draw = (q) => {
    list.textContent = '';
    const norm = q.trim().toLowerCase();
    const matches = norm ? GLOSSARY.filter((g) => g.term.toLowerCase().includes(norm) || g.def.toLowerCase().includes(norm)) : GLOSSARY;
    matches.forEach((g) => {
      const box = el('div', 'glossary-card');
      box.append(el('dt', '', g.term), el('dd', '', g.def));
      list.appendChild(box);
    });
  };
  search.addEventListener('input', () => draw(search.value));
  draw('');
  container.append(search, list);
}

export function renderQuizPanel(container) {
  container.textContent = '';
  const status = el('p', 'modal-intro', 'Answer all 3 questions to record Photosynthesis module completion.');
  status.setAttribute('aria-live', 'polite');
  const summary = el('div', 'quiz-summary');
  summary.hidden = true;
  const answers = new Array(PHOTO_QUIZ.length).fill(null);
  const list = el('div', 'quiz-list');

  const update = () => {
    const answered = answers.filter((a) => a !== null).length;
    const correct = answers.filter((a, i) => a === PHOTO_QUIZ[i].answerIndex).length;
    status.textContent = `${answered} / ${PHOTO_QUIZ.length} answered`;
    if (answered === PHOTO_QUIZ.length) {
      summary.hidden = false;
      summary.textContent = `Score: ${correct} / ${PHOTO_QUIZ.length} — Photosynthesis marked complete!`;
      markCompleted('photosynthesis');
    }
  };

  PHOTO_QUIZ.forEach((q, qi) => {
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
    el('p', 'modal-intro', 'No AI-generated images, illustrations, or 3D models are used in this Photosynthesis experience.')
  );
  const assets = el('section', 'panel-block');
  assets.appendChild(el('h3', '', 'Externally Sourced 3D Model, Molecular Data & Diagrams'));
  const ul = document.createElement('ul');
  [
    ['Poly Haven — potted_plant_02 (1K PBR glTF, CC0 1.0 Public Domain)', 'https://polyhaven.com/a/potted_plant_02'],
    ['NCBI PubChem — Verified 3D conformers: H₂O (962), CO₂ (280), O₂ (977), D-Glucose (5793) (Public Domain)', 'https://pubchem.ncbi.nlm.nih.gov/'],
    ['Wikimedia Commons — File:Chloroplast.svg by SuperManu (CC BY-SA 3.0)', 'https://commons.wikimedia.org/wiki/File:Chloroplast.svg'],
    ['Wikimedia Commons — File:Leaf_Tissue_Structure.svg by Zephyris (CC BY-SA 3.0)', 'https://commons.wikimedia.org/wiki/File:Leaf_Tissue_Structure.svg'],
    ['Three.js 0.172.0 (MIT License)', 'https://github.com/mrdoob/three.js/'],
  ].forEach(([lbl, url]) => {
    const li = document.createElement('li');
    li.appendChild(safeLink(url, lbl));
    ul.appendChild(li);
  });
  assets.appendChild(ul);

  const disclosure = el('section', 'panel-block');
  disclosure.append(
    el('h3', '', 'Schematic Cutaway Geometry Disclosure'),
    el('p', '', 'Free downloadable GLB files for an internal Leaf Cross-Section cutaway and Chloroplast cutaway were unavailable without login-gated downloads (e.g., Sketchfab auth). Those two interactive 3D cutaway views and the particle flow streams use clearly disclosed scientific schematic geometry built in Three.js, paired directly with the real Wikimedia Commons CC BY-SA 3.0 vector diagrams above.')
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

  container.append(assets, disclosure, refs);
}
