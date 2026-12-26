/* ScienceXplor — Photosynthesis Limiting-Factor Simulation Model (Pure, DOM-free)
 *
 * Implements a simplified Michaelis–Menten / Blackman-inspired limiting-factor model.
 * Explicitly models SATURATION: increasing light, CO₂, or water indefinitely never
 * produces an unbounded photosynthetic rate. Real plants also face temperature,
 * enzyme kinetics, and photoinhibition limits.
 */

function clampPct(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

function michaelisCurve(x, kHalf, vMax = 100) {
  const safeX = Math.max(0, x);
  if (safeX === 0) return 0;
  return Math.min(vMax, (vMax * safeX) / (safeX + kHalf));
}

export function evaluatePhotosynthesis({ lightPct = 65, co2Pct = 60, waterPct = 70 } = {}) {
  const light = clampPct(lightPct);
  const co2 = clampPct(co2Pct);
  const water = clampPct(waterPct);

  // Each input approaches saturation (never grows unbounded).
  const lightCap = michaelisCurve(light, 22, 100) * 1.18;
  const co2Cap = michaelisCurve(co2, 20, 100) * 1.18;
  const waterCap = michaelisCurve(water, 18, 100) * 1.18;

  const caps = [
    { key: 'Light', value: Math.min(100, lightCap), input: light, tip: 'Blue (430 nm) & red (660 nm) photons drive ATP and NADPH synthesis inside thylakoids.' },
    { key: 'CO₂', value: Math.min(100, co2Cap), input: co2, tip: 'Carbon dioxide supplies carbon atoms fixed by RuBisCO in the Calvin cycle.' },
    { key: 'Water', value: Math.min(100, waterCap), input: water, tip: 'Water is split at Photosystem II (photolysis) and keeps guard cells turgid so stomata stay open.' },
  ];

  // Liebig's law of the minimum with soft co-limitation (stops at 0 if any input is 0)
  caps.sort((a, b) => a.value - b.value);
  const limiting = caps[0];
  const secondary = caps[1];
  const rawRate = limiting.value === 0 ? 0 : Math.min(100, limiting.value * 0.92 + secondary.value * 0.08);
  const ratePct = Math.round(rawRate * 10) / 10;

  let limitingLabel = limiting.key;
  let explanation = '';
  if (light === 0 || co2 === 0 || water === 0) {
    limitingLabel = light === 0 ? 'Light (0%)' : co2 === 0 ? 'CO₂ (0%)' : 'Water (0%)';
    explanation = `With ${limitingLabel.toLowerCase()}, net photosynthesis stops completely because an essential input is absent.`;
  } else if (ratePct >= 88) {
    limitingLabel = 'Near Saturation';
    explanation = 'All three inputs are abundant, so the rate plateaus near its enzymatic ceiling (RuBisCO speed and electron-transport capacity).';
  } else {
    explanation = `${limiting.key} is currently the primary limiting factor (${limiting.input}%). ${limiting.tip}`;
  }

  // Generate 21-point response curve while holding the other two factors fixed
  const lightCurve = [];
  for (let x = 0; x <= 100; x += 5) {
    const lc = Math.min(100, michaelisCurve(x, 22, 100) * 1.18);
    const localMin = Math.min(lc, co2Cap, waterCap);
    const localSec = [lc, co2Cap, waterCap].sort((a, b) => a - b)[1];
    const y = localMin === 0 ? 0 : Math.min(100, localMin * 0.92 + localSec * 0.08);
    lightCurve.push({ x, y });
  }

  return {
    inputs: { light, co2, water },
    ratePct,
    limitingFactor: limitingLabel,
    caps,
    explanation,
    lightCurve,
    modelNote: 'Simplified educational limiting-factor model (Michaelis–Menten saturation + Liebig’s law). Does not include temperature, stomatal closure dynamics, or photoinhibition.',
  };
}
