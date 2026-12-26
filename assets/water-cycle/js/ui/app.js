/* ScienceXplor — Pure 2D Animated Water Cycle Lab Controller */
import { WATER_STAGES, GUIDED_TOUR, getStageById } from '../data/stages.js';
import { createDiagram2D } from '../engine/diagram-2d.js';
import {
  renderStageInspector,
  renderStagesDirectory,
  renderFactsPanel,
  renderComparePanel,
  renderGlossaryPanel,
  renderQuizPanel,
  renderCreditsPanel,
} from './panels.js';

const $ = (sel) => document.querySelector(sel);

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
const zoomInBtn = $('#zoom-in-btn');
const zoomOutBtn = $('#zoom-out-btn');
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
  lastFocused: null,
};

const diagram2D = createDiagram2D({
  root: scene2DHost,
  stages: WATER_STAGES,
  onSelectStage: (id) => selectStage(id, { exitTourFirst: true }),
});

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
    btn.setAttribute('aria-pressed', String(on));
  });
}

function selectStage(stageId, { exitTourFirst = false, openInspector = true } = {}) {
  if (exitTourFirst && state.tourActive) exitTour();
  const stage = getStageById(stageId);
  if (!stage) return;
  state.activeStageId = stage.id;
  syncRail();
  diagram2D.focusStage(stage.id);

  if (openInspector) {
    const idx = WATER_STAGES.findIndex((s) => s.id === stage.id);
    renderStageInspector(inspectorEl, stage, {
      onReplay: (id) => {
        state.paused = false;
        syncPlayButton();
        diagram2D.replayStage(id);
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
    });
    inspectorEl.hidden = false;
  }
}

function closeInspector() {
  inspectorEl.hidden = true;
  state.activeStageId = null;
  syncRail();
  diagram2D.clearFocus();
}

// ── Guided Learning Tour (10 steps) ──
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
  facts: 'Hidden Facts & Global Water Distribution',
  compare: 'Key Process Comparisons',
  glossary: 'Water Cycle Glossary & Groundwater',
  quiz: 'Knowledge Check — Water Cycle',
  credits: 'Assets, Licenses & Scientific Sources',
};

function openModal(kind) {
  if (!MODAL_TITLES[kind]) return;
  if (!state.modalOpen) state.lastFocused = document.activeElement;
  state.modalOpen = true;
  modalTitle.textContent = MODAL_TITLES[kind];
  modalBody.textContent = '';

  document.querySelectorAll('[data-nav]').forEach((b) => {
    const match = b.dataset.nav === kind;
    b.classList.toggle('is-active', match);
    b.setAttribute('aria-pressed', String(match));
  });

  if (kind === 'stages') {
    renderStagesDirectory(modalBody, state.activeStageId, (id) => {
      closeModal();
      selectStage(id, { exitTourFirst: true });
      const inspClose = inspectorEl.querySelector('button[aria-label="Close stage details"]');
      if (inspClose) inspClose.focus();
    });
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
  state.modalOpen = false;
  modalOverlay.hidden = true;
  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.classList.remove('is-active');
    b.setAttribute('aria-pressed', 'false');
  });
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
  playPauseBtn.setAttribute('aria-pressed', String(state.paused));
  diagram2D.setPaused(state.paused);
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

playPauseBtn.addEventListener('click', () => {
  state.paused = !state.paused;
  syncPlayButton();
});

speedSelect.addEventListener('change', () => {
  state.speed = Number(speedSelect.value) || 1;
  diagram2D.setSpeed(state.speed);
});

labelsBtn.addEventListener('click', () => {
  state.labels = !state.labels;
  labelsBtn.classList.toggle('is-active', state.labels);
  labelsBtn.setAttribute('aria-pressed', String(state.labels));
  diagram2D.setLayer('labels', state.labels);
});

raysBtn.addEventListener('click', () => {
  state.rays = !state.rays;
  raysBtn.classList.toggle('is-active', state.rays);
  raysBtn.setAttribute('aria-pressed', String(state.rays));
  diagram2D.setLayer('rays', state.rays);
});

arrowsBtn.addEventListener('click', () => {
  state.arrows = !state.arrows;
  arrowsBtn.classList.toggle('is-active', state.arrows);
  arrowsBtn.setAttribute('aria-pressed', String(state.arrows));
  diagram2D.setLayer('arrows', state.arrows);
});

weatherBtn.addEventListener('click', () => {
  const show = weatherPanel.hidden;
  weatherPanel.hidden = !show;
  weatherBtn.classList.toggle('is-active', show);
  weatherBtn.setAttribute('aria-expanded', String(show));
});

function pushWeather() {
  const tempC = Number(tempSlider.value);
  const humidity = Number(humSlider.value);
  const windMs = Number(windSlider.value);
  tempVal.textContent = `${tempC} °C`;
  humVal.textContent = `${humidity}%`;
  windVal.textContent = `${windMs.toFixed(1)} m/s`;
  diagram2D.setWeather({ tempC, humidity, windMs });
}
tempSlider.addEventListener('input', pushWeather);
humSlider.addEventListener('input', pushWeather);
windSlider.addEventListener('input', pushWeather);

zoomInBtn.addEventListener('click', () => diagram2D.zoom(1.18));
zoomOutBtn.addEventListener('click', () => diagram2D.zoom(0.85));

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
  diagram2D.setSpeed(1);
  diagram2D.setLayer('labels', true);
  diagram2D.setLayer('rays', true);
  diagram2D.setLayer('arrows', true);
  diagram2D.resetView();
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
  clearTimeout(state.tourTimer);
  diagram2D.dispose();
});
