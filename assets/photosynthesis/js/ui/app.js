/* ScienceXplor — Photosynthesis 3D Lab Controller */
import {
  PLANT_PARTS,
  LEAF_LAYERS,
  CHLOROPLAST_PARTS,
  PROCESS_STAGES,
  EQUATION_TERMS,
} from '../data/science-data.js';
import { MOLECULES } from '../data/molecules.js';
import { evaluatePhotosynthesis } from '../data/limiting-factors.js';
import { createPhotosynthesisScene } from '../engine/photo-scene.js';
import { renderExperimentLab } from './experiment-lab.js';
import {
  renderStagesPanel,
  renderDiagramsPanel,
  renderFactsPanel,
  renderGlossaryPanel,
  renderQuizPanel,
  renderCreditsPanel,
} from './panels.js';

const $ = (s) => document.querySelector(s);

const canvasHost = $('#photo-canvas');
const labelsLayer = $('#labels-layer');
const loaderOverlay = $('#loader-overlay');
const fallbackBanner = $('#fallback-banner');

const inspectorEl = $('#inspector');
const inspKicker = $('#insp-kicker');
const inspTitle = $('#insp-title');
const inspBody = $('#insp-body');
const inspClose = $('#insp-close');

const modalOverlay = $('#modal-overlay');
const modalTitle = $('#modal-title');
const modalBody = $('#modal-body');
const modalClose = $('#modal-close');

const eqBar = $('#equation-bar');
const molBar = $('#molecule-bar');
const tourBar = $('#tour-bar');
const tourLabel = $('#tour-label');
const playBtn = $('#ctrl-play');
const labelsBtn = $('#ctrl-labels');

const viewBtns = Array.from(document.querySelectorAll('[data-view]'));
const navBtns = Array.from(document.querySelectorAll('[data-nav]'));

const expState = { lightPct: 50, co2Pct: 35, waterPct: 75 };
let currentView = 'plant';
let tourIndex = -1;
let lastFocused = null;
let sceneApi = null;

function hideLoader() {
  loaderOverlay.classList.add('is-hidden');
}

function showInspector(kicker, title, paragraphs, extraBtn) {
  inspKicker.textContent = kicker;
  inspTitle.textContent = title;
  inspBody.textContent = '';
  paragraphs.forEach((p) => {
    const node = document.createElement('p');
    node.textContent = p;
    inspBody.appendChild(node);
  });
  if (extraBtn) inspBody.appendChild(extraBtn);
  inspectorEl.hidden = false;
}

function setActiveView(view, { resetStage = false } = {}) {
  currentView = view;
  viewBtns.forEach((b) => {
    const on = b.dataset.view === view;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  molBar.hidden = view !== 'molecules';
  if (sceneApi) {
    sceneApi.setView(view);
    if (resetStage) sceneApi.setActiveStage(null);
  }
}

function handleSelectItem(kind, id) {
  if (kind === 'part') {
    const p = PLANT_PARTS.find((x) => x.id === id);
    if (!p) return;
    if (sceneApi) sceneApi.focusPart(id);
    let jumpBtn = null;
    if (id === 'leaves' || id === 'stomata') {
      jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'dock-btn dock-btn--primary';
      jumpBtn.textContent = 'Enter Leaf Cross-Section →';
      jumpBtn.addEventListener('click', () => setActiveView('leaf'));
    } else if (id === 'chloroplast') {
      jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'dock-btn dock-btn--primary';
      jumpBtn.textContent = 'Zoom Inside Chloroplast →';
      jumpBtn.addEventListener('click', () => setActiveView('chloroplast'));
    }
    showInspector('Plant Structure', p.name, [p.role, p.summary], jumpBtn);
  } else if (kind === 'leaf') {
    const l = LEAF_LAYERS.find((x) => x.id === id);
    if (!l) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-btn dock-btn--primary';
    btn.textContent = 'View Reference Leaf Diagram →';
    btn.addEventListener('click', () => openModal('leaf-diagram'));
    showInspector('Leaf Anatomy Cutaway', l.name, [l.desc], btn);
  } else if (kind === 'chloro') {
    const c = CHLOROPLAST_PARTS.find((x) => x.id === id);
    if (!c) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-btn dock-btn--primary';
    btn.textContent = 'View Reference Chloroplast Diagram →';
    btn.addEventListener('click', () => openModal('chloro-diagram'));
    showInspector('Chloroplast Organelle', c.name, [c.desc], btn);
  }
}

function selectMolecule(key) {
  const m = MOLECULES[key];
  if (!m) return;
  setActiveView('molecules');
  if (sceneApi) sceneApi.setMolecule(key);
  document.querySelectorAll('[data-mol]').forEach((b) => {
    const on = b.dataset.mol === key;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  showInspector(
    `PubChem 3D Conformer · CID ${m.cid}`,
    `${m.name} (${m.formula})`,
    [
      `Role in photosynthesis: ${m.role} · Geometry: ${m.geometry}`,
      m.summary,
      'Note: Real NCBI PubChem atomic coordinates shown in CPK colors (C = charcoal, O = red, H = pearl).',
    ]
  );
}

// Build Interactive Equation Bar
EQUATION_TERMS.forEach((t) => {
  if (t.role === 'sep') {
    const sp = document.createElement('span');
    sp.className = 'eq-sep';
    sp.textContent = t.label;
    eqBar.appendChild(sp);
    return;
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'eq-term';
  btn.textContent = t.label;
  btn.title = t.role;
  btn.addEventListener('click', () => {
    if (t.moleculeKey) {
      selectMolecule(t.moleculeKey);
      const extra = document.createElement('p');
      extra.textContent = t.note;
      inspBody.appendChild(extra);
    } else if (t.stageId) {
      const stage = PROCESS_STAGES.find((s) => s.id === t.stageId);
      if (stage) runStage(stage);
      else showInspector(t.role, t.label, [t.note]);
    } else {
      showInspector(t.role, t.label, [t.note]);
    }
  });
  eqBar.appendChild(btn);
});

// Build Molecule Selector Buttons
Object.entries(MOLECULES).forEach(([key, m]) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = key === 'glucose' ? 'dock-btn is-active' : 'dock-btn';
  btn.dataset.mol = key;
  btn.setAttribute('aria-pressed', String(key === 'glucose'));
  btn.textContent = `${m.formula} ${m.name}`;
  btn.addEventListener('click', () => selectMolecule(key));
  molBar.appendChild(btn);
});

function runStage(stage) {
  setActiveView(stage.view);
  if (sceneApi) sceneApi.setActiveStage(stage.id);
  showInspector(`Stage ${stage.order} of ${PROCESS_STAGES.length}`, stage.name, [stage.summary, stage.detail]);
}

function goTourStep(i) {
  tourIndex = ((i % PROCESS_STAGES.length) + PROCESS_STAGES.length) % PROCESS_STAGES.length;
  const s = PROCESS_STAGES[tourIndex];
  tourBar.hidden = false;
  tourLabel.textContent = `${tourIndex + 1}/${PROCESS_STAGES.length} · ${s.name}`;
  runStage(s);
}

function openModal(kind) {
  lastFocused = document.activeElement;
  modalOverlay.hidden = false;
  navBtns.forEach((b) => {
    const match = b.dataset.nav === kind;
    b.classList.toggle('is-active', match);
    b.setAttribute('aria-pressed', String(match));
  });

  if (kind === 'stages') {
    modalTitle.textContent = 'Photosynthesis — 6 Process Stages';
    renderStagesPanel(modalBody, {
      onSelectStage: (stage) => {
        closeModal();
        runStage(stage);
      },
    });
  } else if (kind === 'lab') {
    modalTitle.textContent = 'Photosynthesis Experiment Lab';
    renderExperimentLab(modalBody, {
      state: expState,
      onUpdate: (res) => {
        if (sceneApi) sceneApi.setRateFactor(res.ratePct);
      },
    });
  } else if (kind === 'facts') {
    modalTitle.textContent = 'Hidden Facts & Respiration Comparison';
    renderFactsPanel(modalBody);
  } else if (kind === 'glossary') {
    modalTitle.textContent = 'Photosynthesis Glossary';
    renderGlossaryPanel(modalBody);
  } else if (kind === 'quiz') {
    modalTitle.textContent = 'Knowledge Check — Photosynthesis';
    renderQuizPanel(modalBody);
  } else if (kind === 'credits') {
    modalTitle.textContent = 'Assets, Licenses & Scientific Sources';
    renderCreditsPanel(modalBody);
  } else if (kind === 'leaf-diagram') {
    modalTitle.textContent = 'Reference Leaf Cross-Section (Wikimedia CC BY-SA 3.0)';
    renderDiagramsPanel(modalBody, 'leaf');
  } else if (kind === 'chloro-diagram') {
    modalTitle.textContent = 'Reference Chloroplast Anatomy (Wikimedia CC BY-SA 3.0)';
    renderDiagramsPanel(modalBody, 'chloro');
  }
  modalClose.focus();
}

function closeModal() {
  modalOverlay.hidden = true;
  navBtns.forEach((b) => {
    b.classList.remove('is-active');
    b.setAttribute('aria-pressed', 'false');
  });
  if (lastFocused && lastFocused.isConnected && lastFocused.offsetParent !== null && typeof lastFocused.focus === 'function') {
    lastFocused.focus();
  }
}

// Boot Three.js Scene
const initRate = evaluatePhotosynthesis(expState).ratePct;
try {
  sceneApi = createPhotosynthesisScene({
    container: canvasHost,
    labelsLayer,
    onSelectItem: handleSelectItem,
    onReady: hideLoader,
    onError: () => {
      hideLoader();
      fallbackBanner.hidden = false;
    },
  });
  if (sceneApi) {
    sceneApi.setRateFactor(initRate);
    playBtn.textContent = sceneApi.isPaused() ? 'Play' : 'Pause';
    playBtn.setAttribute('aria-pressed', String(sceneApi.isPaused()));
  }
} catch (_err) {
  hideLoader();
  fallbackBanner.hidden = false;
}
const loaderTimer = window.setTimeout(hideLoader, 4500);

// Events
viewBtns.forEach((b) => b.addEventListener('click', () => {
  inspectorEl.hidden = true;
  setActiveView(b.dataset.view, { resetStage: true });
}));
navBtns.forEach((b) => b.addEventListener('click', () => openModal(b.dataset.nav)));
inspClose.addEventListener('click', () => { inspectorEl.hidden = true; });
modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });

playBtn.addEventListener('click', () => {
  if (!sceneApi) return;
  const next = !sceneApi.isPaused();
  sceneApi.setPaused(next);
  playBtn.textContent = next ? 'Play' : 'Pause';
  playBtn.setAttribute('aria-pressed', String(next));
});

labelsBtn.addEventListener('click', () => {
  const on = labelsBtn.getAttribute('aria-pressed') !== 'true';
  labelsBtn.classList.toggle('is-active', on);
  labelsBtn.setAttribute('aria-pressed', String(on));
  if (sceneApi) sceneApi.setLabelsVisible(on);
});

$('#ctrl-reset').addEventListener('click', () => {
  tourIndex = -1;
  tourBar.hidden = true;
  inspectorEl.hidden = true;
  if (sceneApi) sceneApi.resetView();
});

$('#btn-tour').addEventListener('click', () => goTourStep(0));
$('#tour-prev').addEventListener('click', () => goTourStep(tourIndex - 1));
$('#tour-next').addEventListener('click', () => goTourStep(tourIndex + 1));
$('#tour-exit').addEventListener('click', () => {
  tourIndex = -1;
  tourBar.hidden = true;
  inspectorEl.hidden = true;
  if (sceneApi) sceneApi.setActiveStage(null);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !modalOverlay.hidden) {
    const focusables = Array.from(
      modalOverlay.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled)')
    ).filter((n) => n.offsetParent !== null);
    if (focusables.length) {
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!modalOverlay.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    return;
  }
  if (e.key === 'Escape') {
    if (!modalOverlay.hidden) closeModal();
    else if (!inspectorEl.hidden) inspectorEl.hidden = true;
    else if (tourIndex >= 0) {
      tourIndex = -1;
      tourBar.hidden = true;
      if (sceneApi) sceneApi.setActiveStage(null);
    }
  }
});

window.addEventListener('pagehide', () => {
  window.clearTimeout(loaderTimer);
  if (sceneApi) sceneApi.dispose();
});
