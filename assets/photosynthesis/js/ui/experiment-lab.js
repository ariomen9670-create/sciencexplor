/* ScienceXplor — Photosynthesis Limiting-Factor Experiment Lab UI (zero innerHTML) */
import { evaluatePhotosynthesis } from '../data/limiting-factors.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function renderExperimentLab(container, { state, onUpdate }) {
  container.textContent = '';

  const intro = el(
    'p',
    'modal-intro',
    'Adjust light intensity, CO₂ availability, and soil water to observe limiting-factor saturation. Changes immediately update the particle flow rate inside the 3D scene.'
  );

  const controlsBox = el('div', 'exp-sliders');
  const buildSlider = (id, label, key, value) => {
    const row = el('div', 'exp-slider-row');
    const lbl = el('label', '', label);
    lbl.htmlFor = id;
    const input = document.createElement('input');
    input.type = 'range';
    input.id = id;
    input.min = '0';
    input.max = '100';
    input.step = '5';
    input.value = String(value);
    const val = el('span', 'exp-slider-val', `${value}%`);
    input.addEventListener('input', () => {
      const nextVal = Number(input.value);
      val.textContent = `${nextVal}%`;
      state[key] = nextVal;
      updateReadout();
      if (onUpdate) onUpdate(evaluatePhotosynthesis(state));
    });
    row.append(lbl, input, val);
    return row;
  };

  controlsBox.append(
    buildSlider('exp-light', 'Light Intensity', 'lightPct', state.lightPct),
    buildSlider('exp-co2', 'CO₂ Availability', 'co2Pct', state.co2Pct),
    buildSlider('exp-water', 'Soil Water', 'waterPct', state.waterPct)
  );

  const readout = el('div', 'exp-readout');
  const rateVal = el('span', 'exp-rate-num', '0%');
  const limitBadge = el('span', 'exp-limit-badge', '—');
  const expl = el('p', 'exp-expl', '');
  readout.append(
    el('span', 'meta-label', 'Relative Photosynthesis Rate'),
    rateVal,
    limitBadge,
    expl
  );

  const canvas = document.createElement('canvas');
  canvas.className = 'exp-graph';
  canvas.width = 620;
  canvas.height = 200;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Light intensity vs photosynthesis rate curve demonstrating limiting-factor saturation');
  const ctx = canvas.getContext('2d');

  const note = el('p', 'panel-note', '');

  function drawGraph(res) {
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const padL = 44;
    const padR = 16;
    const padT = 16;
    const padB = 34;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f2f9f4';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = '#cfe2d5';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const y = padT + (ph * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillStyle = '#3b5c47';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${100 - i * 25}%`, padL - 6, y + 4);
    }

    // Axes
    ctx.strokeStyle = '#154229';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();

    // Curve
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    res.lightCurve.forEach((pt, idx) => {
      const px = padL + (pt.x / 100) * pw;
      const py = padT + ph - (pt.y / 100) * ph;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Current operating dot
    const cx = padL + (res.inputs.light / 100) * pw;
    const cy = padT + ph - (res.ratePct / 100) * ph;
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // X-axis caption
    ctx.fillStyle = '#154229';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Light Intensity (%) — CO₂ and Water held at current slider values', padL + pw / 2, h - 10);
  }

  function updateReadout() {
    const res = evaluatePhotosynthesis(state);
    rateVal.textContent = `${res.ratePct}%`;
    limitBadge.textContent = `Limiting factor: ${res.limitingFactor}`;
    expl.textContent = res.explanation;
    note.textContent = res.modelNote;
    drawGraph(res);
  }

  updateReadout();
  container.append(intro, controlsBox, readout, canvas, note);
}
