/* ScienceXplor — Gravity & Motion 3D Physics Lab Controller */
import { PLANET_GRAVITY, FRICTION_SURFACES } from '../physics/solver.js';
import { EXPERIMENTS } from '../data/experiments.js';
import { createPhysicsLabScene } from '../engine/physics-scene.js';
import { createTelemetryGraph } from './graphs.js';
import {
  renderPlanetComparePanel,
  renderFactsPanel,
  renderGlossaryPanel,
  renderQuizPanel,
  renderCreditsPanel,
} from './panels.js';

const $ = (s) => document.querySelector(s);

const canvasHost = $('#physics-canvas');
const loaderOverlay = $('#loader-overlay');
const fallbackBanner = $('#fallback-banner');

const expList = $('#exp-list');
const expTitle = $('#exp-title');
const expFormula = $('#exp-formula');
const expSummary = $('#exp-summary');
const expNote = $('#exp-note');
const paramHost = $('#param-host');
const telemetryHost = $('#telemetry-host');
const graphCanvas = $('#telemetry-graph');

const playBtn = $('#ctrl-play');
const speedSelect = $('#ctrl-speed');
const stepBtn = $('#ctrl-step');
const resetBtn = $('#ctrl-reset');

const modalOverlay = $('#modal-overlay');
const modalTitle = $('#modal-title');
const modalBody = $('#modal-body');
const modalClose = $('#modal-close');
const navBtns = Array.from(document.querySelectorAll('[data-nav]'));

const graph = createTelemetryGraph(graphCanvas);
let activeExpId = 'universal-gravity';
let lastFocused = null;
let sceneApi = null;

function hideLoader() {
  loaderOverlay.classList.add('is-hidden');
}

function addSlider(parent, id, label, min, max, step, val, unit, onChange) {
  const row = document.createElement('div');
  row.className = 'param-slider';
  const lbl = document.createElement('label');
  lbl.htmlFor = id;
  lbl.textContent = label;
  const vSpan = document.createElement('span');
  vSpan.className = 'param-val';
  vSpan.textContent = `${val}${unit}`;
  const input = document.createElement('input');
  input.type = 'range';
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(val);
  input.addEventListener('input', () => {
    const num = Number(input.value);
    vSpan.textContent = `${num}${unit}`;
    onChange(num);
  });
  row.append(lbl, vSpan, input);
  parent.appendChild(row);
}

function addSelect(parent, id, label, options, current, onChange) {
  const row = document.createElement('div');
  row.className = 'param-select-row';
  const lbl = document.createElement('label');
  lbl.htmlFor = id;
  lbl.textContent = label;
  const sel = document.createElement('select');
  sel.id = id;
  sel.className = 'lab-select';
  options.forEach(([value, text]) => {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = text;
    if (value === current) o.selected = true;
    sel.appendChild(o);
  });
  sel.addEventListener('change', () => onChange(sel.value));
  row.append(lbl, sel);
  parent.appendChild(row);
}

function addToggle(parent, label, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dock-btn';
  btn.textContent = label;
  btn.addEventListener('click', () => onClick(btn));
  parent.appendChild(btn);
}

function renderParams(expId) {
  paramHost.textContent = '';
  if (!sceneApi) return;

  if (expId === 'universal-gravity') {
    addSlider(paramHost, 'p-m1', 'Mass 1', 100, 10000, 100, 1000, ' kg', (v) => sceneApi.setParams({ m1: v }));
    addSlider(paramHost, 'p-m2', 'Mass 2', 100, 10000, 100, 1000, ' kg', (v) => sceneApi.setParams({ m2: v }));
    addSlider(paramHost, 'p-r', 'Distance r', 2.0, 8.0, 0.2, 4.0, ' m', (v) => sceneApi.setParams({ dist: v }));
  } else if (expId === 'planet-gravity') {
    addSelect(paramHost, 'p-planet', 'Celestial Body', PLANET_GRAVITY.map((p) => [p.id, `${p.name} (${p.g} m/s²)`]), 'earth', (v) => sceneApi.setParams({ planetId: v }));
    addSlider(paramHost, 'p-mass', 'Object Mass', 1, 100, 1, 10, ' kg', (v) => sceneApi.setParams({ massKg: v }));
    addToggle(paramHost, 'Compare All Planets Table →', () => openModal('planets'));
  } else if (expId === 'newton-1') {
    let fric = false;
    addToggle(paramHost, 'Toggle Friction: OFF', (b) => {
      fric = !fric;
      b.textContent = `Toggle Friction: ${fric ? 'ON' : 'OFF'}`;
      b.classList.toggle('is-active', fric);
      b.setAttribute('aria-pressed', String(fric));
      sceneApi.setParams({ frictionOn: fric });
    });
    paramHost.lastElementChild.setAttribute('aria-pressed', 'false');
    addToggle(paramHost, 'Apply +2 m/s Push', () => sceneApi.applyImpulse(2.0));
    addToggle(paramHost, 'Apply −2 m/s Push', () => sceneApi.applyImpulse(-2.0));
  } else if (expId === 'newton-2') {
    addSlider(paramHost, 'p-f', 'Applied Force', 5, 60, 1, 24, ' N', (v) => sceneApi.setParams({ forceN: v }));
    addSlider(paramHost, 'p-m', 'Object Mass', 1, 20, 1, 6, ' kg', (v) => sceneApi.setParams({ mass2: v }));
  } else if (expId === 'newton-3') {
    addSlider(paramHost, 'p-f3', 'Push Force', 5, 60, 1, 24, ' N', (v) => sceneApi.setParams({ forceN: v }));
    addSlider(paramHost, 'p-ma', 'Mass A (blue)', 1, 20, 1, 4, ' kg', (v) => sceneApi.setParams({ mass3A: v }));
    addSlider(paramHost, 'p-mb', 'Mass B (amber)', 1, 20, 1, 8, ' kg', (v) => sceneApi.setParams({ mass3B: v }));
  } else if (expId === 'free-fall') {
    addSlider(paramHost, 'p-h', 'Drop Height', 4, 25, 1, 12, ' m', (v) => sceneApi.setParams({ dropHeight: v }));
    let drag = false;
    addToggle(paramHost, 'Air Drag on Right Ball: OFF', (b) => {
      drag = !drag;
      b.textContent = `Air Drag on Right Ball: ${drag ? 'ON' : 'OFF'}`;
      b.classList.toggle('is-active', drag);
      b.setAttribute('aria-pressed', String(drag));
      sceneApi.setParams({ useDrag: drag });
    });
    paramHost.lastElementChild.setAttribute('aria-pressed', 'false');
  } else if (expId === 'projectile') {
    addSlider(paramHost, 'p-v0', 'Launch Speed v₀', 6, 22, 1, 14, ' m/s', (v) => sceneApi.setParams({ v0: v }));
    addSlider(paramHost, 'p-ang', 'Launch Angle θ', 15, 75, 1, 45, '°', (v) => sceneApi.setParams({ angleDeg: v }));
    let drag = false;
    addToggle(paramHost, 'Air Resistance: OFF', (b) => {
      drag = !drag;
      b.textContent = `Air Resistance: ${drag ? 'ON' : 'OFF'}`;
      b.classList.toggle('is-active', drag);
      b.setAttribute('aria-pressed', String(drag));
      sceneApi.setParams({ useDrag: drag });
    });
    paramHost.lastElementChild.setAttribute('aria-pressed', 'false');
  } else if (expId === 'orbit') {
    addSlider(paramHost, 'p-ecc', 'Velocity Boost (Eccentricity)', 0, 1.0, 0.1, 0, '', (v) => sceneApi.setParams({ orbitEcc: v }));
    addSlider(paramHost, 'p-alt', 'Real Altitude Calculator', 250, 2000, 50, 408, ' km', (v) => sceneApi.setParams({ orbitAltKm: v }));
  } else if (expId === 'friction') {
    addSelect(paramHost, 'p-surf', 'Surface Material', FRICTION_SURFACES.map((s) => [s.id, s.name]), 'wood', (v) => sceneApi.setParams({ surfaceId: v }));
    addSlider(paramHost, 'p-ramp', 'Ramp Angle θ', 5, 48, 1, 26, '°', (v) => sceneApi.setParams({ rampDeg: v }));
  } else if (expId === 'pendulum') {
    addSlider(paramHost, 'p-len', 'Length L', 0.8, 3.2, 0.1, 2.2, ' m', (v) => sceneApi.setParams({ pendLen: v }));
    addSlider(paramHost, 'p-pdeg', 'Initial Angle θ₀', 8, 70, 2, 30, '°', (v) => sceneApi.setParams({ pendDeg: v }));
    addSlider(paramHost, 'p-damp', 'Damping', 0, 0.25, 0.01, 0.04, '', (v) => sceneApi.setParams({ pendDamp: v }));
  }
}

function selectExperiment(id, { syncEngine = true } = {}) {
  const exp = EXPERIMENTS.find((e) => e.id === id);
  if (!exp) return;
  activeExpId = id;
  Array.from(expList.children).forEach((b) => {
    const on = b.dataset.expId === id;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  expTitle.textContent = exp.title;
  expFormula.textContent = exp.formula;
  expSummary.textContent = exp.summary;
  expNote.textContent = exp.note;
  graph.reset();
  if (syncEngine && sceneApi) sceneApi.setExperiment(id);
  renderParams(id);
}

// Build 10-experiment selector rail
EXPERIMENTS.forEach((exp) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'exp-btn';
  b.dataset.expId = exp.id;
  b.textContent = exp.short;
  b.addEventListener('click', () => selectExperiment(exp.id));
  expList.appendChild(b);
});

function openModal(kind) {
  lastFocused = document.activeElement;
  modalOverlay.hidden = false;
  navBtns.forEach((b) => {
    const match = b.dataset.nav === kind;
    b.classList.toggle('is-active', match);
    b.setAttribute('aria-pressed', String(match));
  });
  if (kind === 'planets') {
    modalTitle.textContent = 'Gravity Comparison Across Planets';
    renderPlanetComparePanel(modalBody, 10);
  } else if (kind === 'facts') {
    modalTitle.textContent = 'Hidden Physics Facts';
    renderFactsPanel(modalBody);
  } else if (kind === 'glossary') {
    modalTitle.textContent = 'Physics Glossary';
    renderGlossaryPanel(modalBody);
  } else if (kind === 'quiz') {
    modalTitle.textContent = 'Knowledge Check — Gravity & Motion';
    renderQuizPanel(modalBody);
  } else if (kind === 'credits') {
    modalTitle.textContent = '3D Assets, Licenses & References';
    renderCreditsPanel(modalBody);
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

function syncPlayButton(isPaused) {
  playBtn.textContent = isPaused ? 'Play' : 'Pause';
  playBtn.setAttribute('aria-pressed', String(isPaused));
}

// Boot Three.js Physics Lab
try {
  sceneApi = createPhysicsLabScene({
    container: canvasHost,
    onTelemetry: ({ t, pos, vel, acc, rows }) => {
      telemetryHost.textContent = '';
      rows.forEach(([k, v]) => {
        const box = document.createElement('div');
        box.className = 'tele-row';
        const keySpan = document.createElement('span');
        keySpan.className = 'tele-k';
        keySpan.textContent = k;
        const valSpan = document.createElement('span');
        valSpan.className = 'tele-v';
        valSpan.textContent = v;
        box.append(keySpan, valSpan);
        telemetryHost.appendChild(box);
      });
      if (t > 0) {
        graph.push(t, pos, vel, acc);
        graph.draw('Pos', 'Vel', 'Acc');
      }
    },
    onPauseChange: syncPlayButton,
    onReady: hideLoader,
    onError: () => {
      hideLoader();
      fallbackBanner.hidden = false;
    },
  });
  if (sceneApi) syncPlayButton(sceneApi.isPaused());
} catch (_err) {
  hideLoader();
  fallbackBanner.hidden = false;
}
const loaderTimer = window.setTimeout(hideLoader, 4500);
selectExperiment('universal-gravity', { syncEngine: false });

// Controls
navBtns.forEach((b) => b.addEventListener('click', () => openModal(b.dataset.nav)));
modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });

playBtn.addEventListener('click', () => {
  if (!sceneApi) return;
  const next = !sceneApi.isPaused();
  sceneApi.setPaused(next);
  playBtn.textContent = next ? 'Play' : 'Pause';
  playBtn.setAttribute('aria-pressed', String(next));
});
speedSelect.addEventListener('change', () => {
  if (sceneApi) sceneApi.setSpeed(speedSelect.value);
});
stepBtn.addEventListener('click', () => {
  if (sceneApi) sceneApi.stepOnce();
});
resetBtn.addEventListener('click', () => {
  graph.reset();
  if (sceneApi) sceneApi.reset();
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
  if (e.key === 'Escape' && !modalOverlay.hidden) closeModal();
});

window.addEventListener('pagehide', () => {
  window.clearTimeout(loaderTimer);
  if (sceneApi) sceneApi.dispose();
});
