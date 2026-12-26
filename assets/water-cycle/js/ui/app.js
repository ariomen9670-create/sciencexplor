/* ScienceXplor — Interactive 2D + 3D Water Cycle Controller */
import { WATER_STAGES, GUIDED_TOUR, getStageById } from '../data/stages.js';
import { createWaterCycleScene } from '../engine/water-scene.js';
import { createDiagram2D } from '../engine/diagram-2d.js';
import { mountMoleculeViewer } from '../engine/molecule-viewer.js';
import {
  renderStageInspector,
  renderStagesDirectory,
  renderMoleculesPanel,
  renderFactsPanel,
  renderComparePanel,
  renderGlossaryPanel,
  renderQuizPanel,
  renderCreditsPanel,
} from './panels.js';

const $ = (sel) => document.querySelector(sel);

const loaderOverlay = $('#loader-overlay');
const loaderSub = $('#loader-sub');
const fallbackBanner = $('#fallback-banner');
const scene3DWrap = $('#scene-3d-wrap');
const canvasHost = $('#water-canvas');
const labelsLayer = $('#labels-layer');
const scene2DHost = $('#scene-2d');

const inspectorEl = $('#stage-inspector');
const tourCard = $('#tour-card');
const tourTitle = $('#tour-title');
const tourStepLabel = $('#tour-step-label');
const tourCaption = $('#tour-caption');
const tourPauseBtn = $('#tour-pause-btn');

const modalOverlay = $('#modal-overlay');
const modalTitle = $('#modal-title');
const modalBody = $('#modal-body');
const modalClose = $('#modal-close');

const weatherPanel = $('#weather-panel');
const stageRail = $('#stage-rail');

const playPauseBtn = $('#play-pause-btn');
const speedSelect = $('#speed-select');
const labelsBtn = $('#toggle-labels');
const raysBtn = $('#toggle-rays');
const arrowsBtn = $('#toggle-arrows');
const weatherBtn = $('#toggle-weather');
const view3DBtn = $('#view-3d-btn');
const view2DBtn = $('#view-2d-btn');
const resetBtn = $('#reset-btn');
const tourBtn = $('#tour-btn');

const tempSlider = $('#temp-slider');
const humSlider = $('#hum-slider');
const windSlider = $('#wind-slider');
const tempVal = $('#temp-val');
const humVal = $('#hum-val');
const windVal = $('#wind-val');

const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  viewMode: '3d', // '3d' | '2d'
  paused: reducedMotion,
  speed: 1,
  activeStageId: null,
  tourActive: false,
  tourPaused: false,
  tourIndex: 0,
  tourTimer: null,
  labels: true,
  rays: true,
  arrows: true,
  modalOpen: false,
  cleanupModal: null,
  lastFocused: null,
};

let scene3D = null;
let diagram2D = null;
let loaderTimer = null;
const scalePill = $('.scale-pill');
const zoomInBtn = $('#zoom-in-btn');
const zoomOutBtn = $('#zoom-out-btn');

function showFallback(message) {
  fallbackBanner.textContent = message;
  fallbackBanner.hidden = false;
  hideLoader();
  setViewMode('2d');
}

function handleFatal3DError(message) {
  if (scene3D) {
    scene3D.dispose();
    scene3D = null;
  }
  view3DBtn.disabled = true;
  showFallback(message);
}

function hideLoader() {
  clearTimeout(loaderTimer);
  loaderTimer = null;
  if (!loaderOverlay) return;
  loaderOverlay.classList.add('is-hidden');
}

// Build bottom quick stage rail
WATER_STAGES.forEach((stage) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'rail-btn';
  b.dataset.stageId = stage.id;
  const dot = document.createElement('span');
  dot.className = 'rail-dot';
  dot.style.backgroundColor = stage.color;
  b.append(dot, document.createTextNode(stage.shortLabel));
  b.addEventListener('click', () => selectStage(stage.id, { exitTourFirst: true }));
  stageRail.appendChild(b);
});

function syncRail() {
  Array.from(stageRail.children).forEach((btn) => {
    const on = btn.dataset.stageId === state.activeStageId;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function setViewMode(mode) {
  state.viewMode = mode === '2d' ? '2d' : '3d';
  const is3D = state.viewMode === '3d' && Boolean(scene3D);
  scene3DWrap.hidden = !is3D;
  scene2DHost.hidden = is3D;
  if (scene3D) scene3D.setActive(is3D);
  view3DBtn.classList.toggle('is-active', is3D);
  view3DBtn.setAttribute('aria-pressed', is3D ? 'true' : 'false');
  view2DBtn.classList.toggle('is-active', !is3D);
  view2DBtn.setAttribute('aria-pressed', !is3D ? 'true' : 'false');
  raysBtn.disabled = !is3D;
  weatherBtn.disabled = !is3D;
  speedSelect.disabled = !is3D;
  zoomInBtn.disabled = !is3D;
  zoomOutBtn.disabled = !is3D;
  if (scalePill) {
    scalePill.hidden = !is3D;
    scalePill.textContent = 'Drag to orbit · Scroll to zoom · Not to physical scale';
  }
  if (!is3D) {
    weatherPanel.hidden = true;
    weatherBtn.classList.remove('is-active');
    weatherBtn.setAttribute('aria-expanded', 'false');
  }

  if (!is3D && !diagram2D) {
    diagram2D = createDiagram2D({
      root: scene2DHost,
      stages: WATER_STAGES,
      onSelectStage: (id) => selectStage(id, { exitTourFirst: true }),
    });
    diagram2D.setPaused(state.paused);
    diagram2D.setLayer('labels', state.labels);
    diagram2D.setLayer('arrows', state.arrows);
  }
  if (state.activeStageId) {
    if (is3D && scene3D) scene3D.focusStage(state.activeStageId);
    if (!is3D && diagram2D) diagram2D.focusStage(state.activeStageId);
  }
}

function selectStage(stageId, { exitTourFirst = false, openInspector = true } = {}) {
  if (exitTourFirst && state.tourActive) exitTour();
  const stage = getStageById(stageId);
  if (!stage) return;
  state.activeStageId = stage.id;
  syncRail();
  if (scene3D) scene3D.focusStage(stage.id);
  if (diagram2D) diagram2D.focusStage(stage.id);

  if (openInspector) {
    const idx = WATER_STAGES.findIndex((s) => s.id === stage.id);
    renderStageInspector(inspectorEl, stage, {
      onReplay: (id) => {
        state.paused = false;
        syncPlayButton();
        if (scene3D) scene3D.replayStage(id);
        if (diagram2D) {
          diagram2D.setPaused(false);
          diagram2D.focusStage(id);
        }
      },
      onPrev: () => {
        const prev = WATER_STAGES[(idx - 1 + WATER_STAGES.length) % WATER_STAGES.length];
        selectStage(prev.id, { exitTourFirst: true });
      },
      onNext: () => {
        const next = WATER_STAGES[(idx + 1) % WATER_STAGES.length];
        selectStage(next.id, { exitTourFirst: true });
      },
      onClose: closeInspector,
      onOpenMolecules: () => openModal('molecules'),
    });
    inspectorEl.hidden = false;
  }
}

function closeInspector() {
  inspectorEl.hidden = true;
  state.activeStageId = null;
  syncRail();
  if (scene3D) scene3D.clearFocus();
  if (diagram2D) diagram2D.clearFocus();
}

// ── Guided Tour (10 steps) ──
function scheduleTourStep() {
  clearTimeout(state.tourTimer);
  if (!state.tourActive || state.tourPaused) return;
  state.tourTimer = setTimeout(() => {
    if (!state.tourActive || state.tourPaused) return;
    if (state.tourIndex < GUIDED_TOUR.length - 1) {
      goTourStep(state.tourIndex + 1);
    } else {
      state.tourPaused = true;
      tourPauseBtn.textContent = 'Replay tour';
    }
  }, 5600);
}

function goTourStep(index) {
  state.tourIndex = Math.max(0, Math.min(GUIDED_TOUR.length - 1, index));
  const step = GUIDED_TOUR[state.tourIndex];
  tourTitle.textContent = step.title;
  tourStepLabel.textContent = `Step ${state.tourIndex + 1} / ${GUIDED_TOUR.length}`;
  tourCaption.textContent = step.caption;
  tourPauseBtn.textContent = state.tourPaused ? 'Resume' : 'Pause';
  selectStage(step.stageId, { exitTourFirst: false, openInspector: false });
  inspectorEl.hidden = true;
  scheduleTourStep();
}

function startTour() {
  closeModal();
  state.tourActive = true;
  state.tourPaused = reducedMotion;
  if (!reducedMotion) state.paused = false;
  syncPlayButton();
  tourCard.hidden = false;
  tourBtn.classList.add('is-active');
  tourBtn.setAttribute('aria-pressed', 'true');
  goTourStep(0);
}

function exitTour() {
  clearTimeout(state.tourTimer);
  state.tourActive = false;
  state.tourPaused = false;
  tourCard.hidden = true;
  tourBtn.classList.remove('is-active');
  tourBtn.setAttribute('aria-pressed', 'false');
}

// ── Modals ──
const MODAL_TITLES = {
  stages: 'Water Cycle Stages',
  molecules: '3D Water Molecule & Droplet Magnifier',
  facts: 'Hidden Facts & Global Water Distribution',
  compare: 'Key Process Comparisons',
  glossary: 'Water Cycle Glossary',
  quiz: 'Knowledge Check — Water Cycle',
  credits: 'Assets, Licenses & Scientific Sources',
};

function openModal(kind) {
  if (!MODAL_TITLES[kind]) return;
  if (state.cleanupModal) {
    state.cleanupModal();
    state.cleanupModal = null;
  }
  if (!state.modalOpen) state.lastFocused = document.activeElement;
  state.modalOpen = true;
  modalTitle.textContent = MODAL_TITLES[kind];
  modalBody.textContent = '';

  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.nav === kind);
  });

  if (kind === 'stages') {
    renderStagesDirectory(modalBody, state.activeStageId, (id) => {
      closeModal();
      selectStage(id, { exitTourFirst: true });
    });
  } else if (kind === 'molecules') {
    state.cleanupModal = renderMoleculesPanel(modalBody, { mountViewer: mountMoleculeViewer });
  } else if (kind === 'facts') {
    renderFactsPanel(modalBody);
  } else if (kind === 'compare') {
    renderComparePanel(modalBody);
  } else if (kind === 'glossary') {
    renderGlossaryPanel(modalBody);
  } else if (kind === 'quiz') {
    renderQuizPanel(modalBody);
  } else if (kind === 'credits') {
    renderCreditsPanel(modalBody);
  }

  modalOverlay.hidden = false;
  modalClose.focus();
}

function closeModal() {
  if (!state.modalOpen) return;
  if (state.cleanupModal) {
    state.cleanupModal();
    state.cleanupModal = null;
  }
  state.modalOpen = false;
  modalOverlay.hidden = true;
  document.querySelectorAll('[data-nav]').forEach((b) => b.classList.remove('is-active'));
  if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
    state.lastFocused.focus();
  }
}

function syncPlayButton() {
  playPauseBtn.textContent = '';
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = state.paused ? '▶ ' : '⏸ ';
  playPauseBtn.append(icon, document.createTextNode(state.paused ? 'Play' : 'Pause'));
  playPauseBtn.setAttribute('aria-pressed', state.paused ? 'true' : 'false');
  if (scene3D) scene3D.setPaused(state.paused);
  if (diagram2D) diagram2D.setPaused(state.paused);
}

// ── Initialize 3D Scene (with automatic 2D fallback) ──
scene3D = createWaterCycleScene({
  container: canvasHost,
  labelsLayer,
  stages: WATER_STAGES,
  onSelectStage: (id) => selectStage(id, { exitTourFirst: true }),
  onProgress: (pct, label) => {
    if (loaderSub) loaderSub.textContent = `${label} (${pct}%)`;
  },
  onReady: hideLoader,
  onFallback: showFallback,
  onFatalError: handleFatal3DError,
});

if (!scene3D) {
  view3DBtn.disabled = true;
  setViewMode('2d');
} else {
  loaderTimer = setTimeout(hideLoader, 9000);
}
syncPlayButton();

// ── Event wiring ──
document.querySelectorAll('[data-nav]').forEach((btn) => {
  btn.addEventListener('click', () => openModal(btn.dataset.nav));
});

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

view3DBtn.addEventListener('click', () => {
  if (scene3D) setViewMode('3d');
});
view2DBtn.addEventListener('click', () => setViewMode('2d'));

playPauseBtn.addEventListener('click', () => {
  state.paused = !state.paused;
  syncPlayButton();
});

speedSelect.addEventListener('change', () => {
  state.speed = Number(speedSelect.value) || 1;
  if (scene3D) scene3D.setSpeed(state.speed);
});

labelsBtn.addEventListener('click', () => {
  state.labels = !state.labels;
  labelsBtn.classList.toggle('is-active', state.labels);
  labelsBtn.setAttribute('aria-pressed', state.labels ? 'true' : 'false');
  if (scene3D) scene3D.setLayer('labels', state.labels);
  if (diagram2D) diagram2D.setLayer('labels', state.labels);
});

raysBtn.addEventListener('click', () => {
  state.rays = !state.rays;
  raysBtn.classList.toggle('is-active', state.rays);
  raysBtn.setAttribute('aria-pressed', state.rays ? 'true' : 'false');
  if (scene3D) scene3D.setLayer('rays', state.rays);
});

arrowsBtn.addEventListener('click', () => {
  state.arrows = !state.arrows;
  arrowsBtn.classList.toggle('is-active', state.arrows);
  arrowsBtn.setAttribute('aria-pressed', state.arrows ? 'true' : 'false');
  if (scene3D) scene3D.setLayer('arrows', state.arrows);
  if (diagram2D) diagram2D.setLayer('arrows', state.arrows);
});

weatherBtn.addEventListener('click', () => {
  const show = weatherPanel.hidden;
  weatherPanel.hidden = !show;
  weatherBtn.classList.toggle('is-active', show);
  weatherBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
});

function pushWeather() {
  const tempC = Number(tempSlider.value);
  const humidity = Number(humSlider.value);
  const windMs = Number(windSlider.value);
  tempVal.textContent = `${tempC} °C`;
  humVal.textContent = `${humidity}%`;
  windVal.textContent = `${windMs.toFixed(1)} m/s`;
  if (scene3D) scene3D.setWeather({ tempC, humidity, windMs });
}
tempSlider.addEventListener('input', pushWeather);
humSlider.addEventListener('input', pushWeather);
windSlider.addEventListener('input', pushWeather);

zoomInBtn.addEventListener('click', () => scene3D && scene3D.zoom(0.84));
zoomOutBtn.addEventListener('click', () => scene3D && scene3D.zoom(1.18));

resetBtn.addEventListener('click', () => {
  exitTour();
  closeInspector();
  state.speed = 1;
  speedSelect.value = '1';
  state.labels = true;
  state.rays = true;
  state.arrows = true;
  labelsBtn.classList.add('is-active');
  labelsBtn.setAttribute('aria-pressed', 'true');
  raysBtn.classList.add('is-active');
  raysBtn.setAttribute('aria-pressed', 'true');
  arrowsBtn.classList.add('is-active');
  arrowsBtn.setAttribute('aria-pressed', 'true');
  if (scene3D) {
    scene3D.setSpeed(1);
    scene3D.setLayer('labels', true);
    scene3D.setLayer('rays', true);
    scene3D.setLayer('arrows', true);
    scene3D.resetView();
  }
  if (diagram2D) {
    diagram2D.setLayer('labels', true);
    diagram2D.setLayer('arrows', true);
    diagram2D.clearFocus();
  }
  tempSlider.value = '28';
  humSlider.value = '68';
  windSlider.value = '4.5';
  pushWeather();
});

tourBtn.addEventListener('click', () => {
  if (state.tourActive) {
    exitTour();
    closeInspector();
  } else {
    startTour();
  }
});

$('#tour-prev-btn').addEventListener('click', () => {
  state.tourPaused = true;
  goTourStep(state.tourIndex - 1);
});
$('#tour-next-btn').addEventListener('click', () => {
  state.tourPaused = true;
  goTourStep(state.tourIndex + 1);
});
tourPauseBtn.addEventListener('click', () => {
  if (state.tourIndex === GUIDED_TOUR.length - 1 && state.tourPaused) {
    startTour();
    return;
  }
  state.tourPaused = !state.tourPaused;
  tourPauseBtn.textContent = state.tourPaused ? 'Resume' : 'Pause';
  if (!state.tourPaused) scheduleTourStep();
  else clearTimeout(state.tourTimer);
});
$('#tour-exit-btn').addEventListener('click', () => {
  exitTour();
  closeInspector();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && state.modalOpen) {
    const focusables = Array.from(
      modalOverlay.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length) {
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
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
    if (state.modalOpen) closeModal();
    else if (!weatherPanel.hidden) {
      weatherPanel.hidden = true;
      weatherBtn.classList.remove('is-active');
      weatherBtn.setAttribute('aria-expanded', 'false');
      weatherBtn.focus();
    } else if (!inspectorEl.hidden) {
      const id = state.activeStageId;
      closeInspector();
      const railMatch = stageRail.querySelector(`[data-stage-id="${id}"]`);
      if (railMatch) railMatch.focus();
    } else if (state.tourActive) {
      exitTour();
      tourBtn.focus();
    }
  }
});

window.addEventListener('pagehide', () => {
  clearTimeout(loaderTimer);
  clearTimeout(state.tourTimer);
  if (state.cleanupModal) state.cleanupModal();
  if (scene3D) scene3D.dispose();
  if (diagram2D) diagram2D.dispose();
});
