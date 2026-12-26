/* ScienceXplor — Pure Physics Simulation Solvers (SI units: m, kg, s, N, m/s²)
 * Zero DOM dependencies — directly unit-testable in Node.js.
 * Constants: CODATA 2022 / NIST & NASA/JPL Planetary Fact Sheets.
 */

export const G_CONST = 6.67430e-11; // N·m²/kg²
export const EARTH_GM = 3.986004418e14; // m³/s²
export const EARTH_RADIUS_M = 6.371e6; // m
export const AIR_DENSITY_KG_M3 = 1.225; // kg/m³ at sea level (15 °C)

export const PLANET_GRAVITY = Object.freeze([
  { id: 'earth', name: 'Earth', g: 9.80665, texture: '../assets/solar-system/textures/earth_day.webp', color: '#38bdf8' },
  { id: 'moon', name: 'Moon', g: 1.62, texture: '../assets/solar-system/textures/moon.webp', color: '#cbd5e1' },
  { id: 'mars', name: 'Mars', g: 3.72, texture: '../assets/solar-system/textures/mars.webp', color: '#f97316' },
  { id: 'jupiter', name: 'Jupiter', g: 24.79, texture: '../assets/solar-system/textures/jupiter.webp', color: '#eab308' },
  { id: 'saturn', name: 'Saturn', g: 10.44, texture: '../assets/solar-system/textures/saturn.webp', color: '#fde047' },
  { id: 'venus', name: 'Venus', g: 8.87, texture: '../assets/solar-system/textures/venus_atmosphere.webp', color: '#fbbf24' },
  { id: 'mercury', name: 'Mercury', g: 3.70, texture: '../assets/solar-system/textures/mercury.webp', color: '#94a3b8' },
]);

export const FRICTION_SURFACES = Object.freeze([
  { id: 'ice', name: 'Ice on Ice', muS: 0.10, muK: 0.03, color: '#bae6fd' },
  { id: 'steel', name: 'Steel on Steel (dry)', muS: 0.74, muK: 0.57, color: '#94a3b8' },
  { id: 'wood', name: 'Wood on Wood', muS: 0.42, muK: 0.30, color: '#b48a64' },
  { id: 'rubber', name: 'Rubber on Concrete', muS: 0.90, muK: 0.72, color: '#475569' },
]);

export function computeUniversalGravity(m1Kg, m2Kg, distanceM) {
  const m1 = Math.max(0, Number(m1Kg) || 0);
  const m2 = Math.max(0, Number(m2Kg) || 0);
  const r = Math.max(0.1, Number(distanceM) || 0.1);
  const forceN = (G_CONST * m1 * m2) / (r * r);
  return { m1, m2, r, forceN };
}

export function computeWeightOnPlanet(massKg, planetId) {
  const body = PLANET_GRAVITY.find((p) => p.id === planetId) || PLANET_GRAVITY[0];
  const mass = Math.max(0, Number(massKg) || 0);
  return { body, massKg: mass, g: body.g, weightN: mass * body.g };
}

export function computeSecondLaw(forceN, massKg) {
  const f = Number.isFinite(Number(forceN)) ? Number(forceN) : 0;
  const rawM = Number(massKg);
  const m = Math.max(0.1, Number.isFinite(rawM) ? rawM : 1);
  return { forceN: f, massKg: m, accel: f / m };
}

export function computeThirdLaw(pushForceN, massAKg, massBKg) {
  const rawF = Number(pushForceN);
  const rawA = Number(massAKg);
  const rawB = Number(massBKg);
  const f = Math.max(0, Number.isFinite(rawF) ? rawF : 0);
  const mA = Math.max(0.1, Number.isFinite(rawA) ? rawA : 1);
  const mB = Math.max(0.1, Number.isFinite(rawB) ? rawB : 1);
  return {
    forceOnAN: -f,
    forceOnBN: f,
    accelA: -f / mA,
    accelB: f / mB,
  };
}

/**
 * RK4 step for 1D vertical free fall (positive y = upward).
 */
export function stepFreeFallRK4(state, dt, { g = 9.80665, massKg = 1, dragCoeff = 0.47, areaM2 = 0.02, useDrag = false } = {}) {
  const accelFn = (vy) => {
    if (!useDrag) return -g;
    const k = 0.5 * AIR_DENSITY_KG_M3 * dragCoeff * areaM2 / Math.max(0.01, massKg);
    return -g - k * vy * Math.abs(vy);
  };
  const { y, vy } = state;
  const k1y = vy;
  const k1v = accelFn(vy);
  const k2y = vy + 0.5 * dt * k1v;
  const k2v = accelFn(vy + 0.5 * dt * k1v);
  const k3y = vy + 0.5 * dt * k2v;
  const k3v = accelFn(vy + 0.5 * dt * k2v);
  const k4y = vy + dt * k3v;
  const k4v = accelFn(vy + dt * k3v);

  let ny = y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
  let nvy = vy + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  let landed = false;
  if (ny <= 0) {
    ny = 0;
    nvy = 0;
    landed = true;
  }
  return { y: ny, vy: nvy, ay: landed ? 0 : accelFn(nvy), landed };
}

/**
 * RK4 step for 2D projectile motion (x horizontal, y vertical upward).
 */
export function stepProjectileRK4(state, dt, { g = 9.80665, massKg = 0.145, dragCoeff = 0.35, areaM2 = 0.0042, useDrag = false } = {}) {
  const k = useDrag ? (0.5 * AIR_DENSITY_KG_M3 * dragCoeff * areaM2) / Math.max(0.01, massKg) : 0;
  const deriv = (vx, vy) => {
    const speed = Math.hypot(vx, vy);
    return {
      dx: vx,
      dy: vy,
      dvx: -k * speed * vx,
      dvy: -g - k * speed * vy,
    };
  };
  const { x, y, vx, vy } = state;
  const d1 = deriv(vx, vy);
  const d2 = deriv(vx + 0.5 * dt * d1.dvx, vy + 0.5 * dt * d1.dvy);
  const d3 = deriv(vx + 0.5 * dt * d2.dvx, vy + 0.5 * dt * d2.dvy);
  const d4 = deriv(vx + dt * d3.dvx, vy + dt * d3.dvy);

  const nx = x + (dt / 6) * (d1.dx + 2 * d2.dx + 2 * d3.dx + d4.dx);
  let ny = y + (dt / 6) * (d1.dy + 2 * d2.dy + 2 * d3.dy + d4.dy);
  const nvx = vx + (dt / 6) * (d1.dvx + 2 * d2.dvx + 2 * d3.dvx + d4.dvx);
  let nvy = vy + (dt / 6) * (d1.dvy + 2 * d2.dvy + 2 * d3.dvy + d4.dvy);
  let landed = false;
  if (ny <= 0 && y > 0) {
    ny = 0;
    landed = true;
  }
  const endD = deriv(nvx, nvy);
  return { x: nx, y: Math.max(0, ny), vx: landed ? 0 : nvx, vy: landed ? 0 : nvy, ax: landed ? 0 : endD.dvx, ay: landed ? 0 : endD.dvy, landed };
}

export function computeIdealProjectileMetrics({ v0, angleDeg, h0 = 0, g = 9.80665 }) {
  const rad = (angleDeg * Math.PI) / 180;
  const vx0 = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);
  const tFlight = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * h0))) / Math.max(0.01, g);
  const maxHeight = h0 + (vy0 * vy0) / (2 * Math.max(0.01, g));
  const range = vx0 * tFlight;
  return { vx0, vy0, tFlight, maxHeight, range };
}

/**
 * Velocity Verlet step for orbital motion (symplectic — preserves energy stably!).
 * Normalized units around central body (mu = G * M).
 */
export function stepOrbitVerlet(state, dt, mu = 16) {
  const { x, y, vx, vy } = state;
  const r2 = Math.max(0.25, x * x + y * y);
  const r = Math.sqrt(r2);
  const ax = (-mu * x) / (r2 * r);
  const ay = (-mu * y) / (r2 * r);

  const nx = x + vx * dt + 0.5 * ax * dt * dt;
  const ny = y + vy * dt + 0.5 * ay * dt * dt;

  const nr2 = Math.max(0.25, nx * nx + ny * ny);
  const nr = Math.sqrt(nr2);
  const nax = (-mu * nx) / (nr2 * nr);
  const nay = (-mu * ny) / (nr2 * nr);

  const nvx = vx + 0.5 * (ax + nax) * dt;
  const nvy = vy + 0.5 * (ay + nay) * dt;
  return { x: nx, y: ny, vx: nvx, vy: nvy, ax: nax, ay: nay, radius: nr, speed: Math.hypot(nvx, nvy) };
}

export function computeRealOrbitInfo(altitudeKm) {
  const raw = Number(altitudeKm);
  const safeAlt = Number.isFinite(raw) ? raw : 400;
  const r = EARTH_RADIUS_M + Math.max(160, safeAlt) * 1000;
  const vCircular = Math.sqrt(EARTH_GM / r);
  const vEscape = Math.sqrt((2 * EARTH_GM) / r);
  const periodSec = 2 * Math.PI * Math.sqrt((r * r * r) / EARTH_GM);
  return { radiusKm: r / 1000, vCircularKmS: vCircular / 1000, vEscapeKmS: vEscape / 1000, periodMin: periodSec / 60 };
}

export function computeInclinedPlane({ massKg = 5, angleDeg = 25, muS = 0.42, muK = 0.30, g = 9.80665, appliedForceN = 0 }) {
  const rad = (angleDeg * Math.PI) / 180;
  const fGravityParallel = massKg * g * Math.sin(rad); // downslope positive
  const normalForce = massKg * g * Math.cos(rad);
  const netDriving = fGravityParallel - appliedForceN; // positive = tendency downslope
  const maxStaticFriction = muS * normalForce;
  const kineticFriction = muK * normalForce;

  let isStatic = false;
  let frictionForce = 0;
  let accel = 0;
  if (Math.abs(netDriving) <= maxStaticFriction) {
    isStatic = true;
    frictionForce = -netDriving;
    accel = 0;
  } else {
    const dir = Math.sign(netDriving);
    frictionForce = -dir * kineticFriction;
    accel = (netDriving + frictionForce) / Math.max(0.1, massKg);
  }
  return { fGravityParallel, normalForce, maxStaticFriction, kineticFriction, frictionForce, isStatic, accel };
}

/**
 * RK4 step for nonlinear damped pendulum: theta'' = -(g/L)*sin(theta) - damping*omega
 */
export function stepPendulumRK4(state, dt, { lengthM = 2.0, g = 9.80665, damping = 0.04 } = {}) {
  const L = Math.max(0.25, lengthM);
  const alpha = (th, om) => -(g / L) * Math.sin(th) - damping * om;
  const { theta, omega } = state;

  const k1t = omega;
  const k1o = alpha(theta, omega);
  const k2t = omega + 0.5 * dt * k1o;
  const k2o = alpha(theta + 0.5 * dt * k1t, omega + 0.5 * dt * k1o);
  const k3t = omega + 0.5 * dt * k2o;
  const k3o = alpha(theta + 0.5 * dt * k2t, omega + 0.5 * dt * k2o);
  const k4t = omega + dt * k3o;
  const k4o = alpha(theta + dt * k3t, omega + dt * k3o);

  const nTheta = theta + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
  const nOmega = omega + (dt / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
  const nAlpha = alpha(nTheta, nOmega);
  return { theta: nTheta, omega: nOmega, alpha: nAlpha };
}

export function computeSmallAnglePeriod(lengthM, g = 9.80665) {
  return 2 * Math.PI * Math.sqrt(Math.max(0.05, lengthM) / Math.max(0.1, g));
}
