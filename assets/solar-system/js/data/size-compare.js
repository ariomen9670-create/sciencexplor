/* ScienceXplor — Pure Proportional Size-Comparison Calculations
 *
 * Reuses SUN and PLANETS from bodies.js (single source of truth).
 * All calculations enforce ONE shared linear diameter scale across compared bodies.
 * Never independently resizes spheres to fill containers.
 */
import { SUN, PLANETS, DIAMETER_CONVENTION } from './bodies.js';

export const COMPARABLE_BODIES = Object.freeze([SUN, ...PLANETS]);
export const MIN_VISIBLE_MARKER_PX = 6;
export const EARTH_DIAMETER_KM = 12742;

export function getComparableBody(id) {
  if (typeof id !== 'string') return null;
  return COMPARABLE_BODIES.find((b) => b.id === id) || null;
}

function isValidDiameter(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function formatRatio(ratio) {
  if (!Number.isFinite(ratio) || ratio <= 0) return '—';
  if (ratio >= 100) return `${Math.round(ratio).toLocaleString('en-US')}`;
  if (ratio >= 10) return ratio.toFixed(1).replace(/\.0$/, '');
  if (ratio >= 2) return ratio.toFixed(2).replace(/\.?0+$/, '');
  return ratio.toFixed(2);
}

export function formatVolumeRatio(diameterRatio) {
  const vol = diameterRatio ** 3;
  if (!Number.isFinite(vol) || vol <= 0) return '—';
  if (vol >= 1e6) return `${(vol / 1e6).toFixed(2)} million`;
  if (vol >= 1000) return Math.round(vol).toLocaleString('en-US');
  if (vol >= 10) return vol.toFixed(1).replace(/\.0$/, '');
  return vol.toFixed(2);
}

export function formatComparisonStatement(bodyA, bodyB) {
  if (!bodyA || !bodyB || !isValidDiameter(bodyA.diameterKm) || !isValidDiameter(bodyB.diameterKm)) {
    return 'Select two valid celestial bodies to compare their mean diameters.';
  }
  if (bodyA.id === bodyB.id || bodyA.diameterKm === bodyB.diameterKm) {
    const label = bodyA.id === 'sun' ? 'The Sun' : bodyA.name;
    return `${label} has a mean diameter of approximately ${bodyA.diameterKm.toLocaleString('en-US')} km (1:1 comparison).`;
  }
  const larger = bodyA.diameterKm >= bodyB.diameterKm ? bodyA : bodyB;
  const smaller = larger.id === bodyA.id ? bodyB : bodyA;
  const ratio = larger.diameterKm / smaller.diameterKm;
  const largerName = larger.id === 'sun' ? 'The Sun' : larger.name;
  const smallerName = smaller.id === 'sun' ? 'the Sun' : smaller.name;
  return `${largerName} is approximately ${formatRatio(ratio)} times wider than ${smallerName}.`;
}

/**
 * Compute shared proportional scale metrics for any pair of bodies.
 * @param {string} idA - First body ID (default 'earth')
 * @param {string} idB - Second body ID (default 'jupiter')
 * @param {number} maxRenderPx - Pixel diameter allocated to the LARGER body
 * @param {number} minMarkerPx - Threshold below which a visibility marker ring is shown
 */
export function computePairComparison(idA, idB, maxRenderPx = 260, minMarkerPx = MIN_VISIBLE_MARKER_PX) {
  const bodyA = getComparableBody(idA);
  const bodyB = getComparableBody(idB);
  if (!bodyA || !bodyB) {
    return { valid: false, error: 'One or both selected bodies could not be found.' };
  }
  if (!isValidDiameter(bodyA.diameterKm) || !isValidDiameter(bodyB.diameterKm)) {
    return { valid: false, error: 'Selected body has missing or invalid diameter data.' };
  }

  const safeMaxPx = Number.isFinite(maxRenderPx) && maxRenderPx > 20 ? maxRenderPx : 260;
  const safeMinPx = Number.isFinite(minMarkerPx) && minMarkerPx >= 2 ? minMarkerPx : MIN_VISIBLE_MARKER_PX;
  const maxKm = Math.max(bodyA.diameterKm, bodyB.diameterKm);
  const pxPerKm = safeMaxPx / maxKm;

  const actualPxA = bodyA.diameterKm * pxPerKm;
  const actualPxB = bodyB.diameterKm * pxPerKm;
  const larger = bodyA.diameterKm >= bodyB.diameterKm ? bodyA : bodyB;
  const smaller = larger.id === bodyA.id ? bodyB : bodyA;
  const ratio = larger.diameterKm / smaller.diameterKm;

  return {
    valid: true,
    convention: DIAMETER_CONVENTION,
    pxPerKm,
    ratio,
    ratioLabel: formatRatio(ratio),
    volumeRatioLabel: formatVolumeRatio(ratio),
    statement: formatComparisonStatement(bodyA, bodyB),
    larger,
    smaller,
    a: {
      body: bodyA,
      actualPx: actualPxA,
      enlarged: actualPxA < safeMinPx,
      markerPx: Math.max(actualPxA, safeMinPx),
      earthsWide: bodyA.diameterKm / EARTH_DIAMETER_KM,
    },
    b: {
      body: bodyB,
      actualPx: actualPxB,
      enlarged: actualPxB < safeMinPx,
      markerPx: Math.max(actualPxB, safeMinPx),
      earthsWide: bodyB.diameterKm / EARTH_DIAMETER_KM,
    },
  };
}

/**
 * Compute common proportional scale metrics for the All Planets (or Sun + All Planets) lineup.
 */
export function computeLineupScales({
  includeSun = true,
  maxDiameterPx = 300,
  minMarkerPx = MIN_VISIBLE_MARKER_PX,
} = {}) {
  const list = includeSun ? COMPARABLE_BODIES : PLANETS;
  const validList = list.filter((b) => isValidDiameter(b.diameterKm));
  if (validList.length === 0) {
    return { convention: DIAMETER_CONVENTION, includeSun, maxKm: 0, pxPerKm: 0, referenceBody: null, items: [] };
  }
  const maxKm = Math.max(...validList.map((b) => b.diameterKm));
  const safeMaxPx = Number.isFinite(maxDiameterPx) && maxDiameterPx > 40 ? maxDiameterPx : 300;
  const safeMinPx = Number.isFinite(minMarkerPx) && minMarkerPx >= 2 ? minMarkerPx : MIN_VISIBLE_MARKER_PX;
  const pxPerKm = safeMaxPx / maxKm;

  return {
    convention: DIAMETER_CONVENTION,
    includeSun,
    maxKm,
    pxPerKm,
    referenceBody: includeSun ? SUN : PLANETS.find((p) => p.id === 'jupiter') || validList[0],
    items: validList.map((body) => {
      const actualPx = body.diameterKm * pxPerKm;
      return {
        body,
        actualPx,
        displayPx: actualPx,
        enlarged: actualPx < safeMinPx,
        markerPx: Math.max(actualPx, safeMinPx),
        earthsWide: body.diameterKm / EARTH_DIAMETER_KM,
        pctOfMax: (body.diameterKm / maxKm) * 100,
      };
    }),
  };
}
