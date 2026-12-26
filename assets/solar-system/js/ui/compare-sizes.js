/* ScienceXplor — Interactive "Compare Sizes" Modal Renderer
 *
 * Uses pure proportional calculations from ../data/size-compare.js
 * and reuses SUN/PLANETS metadata from ../data/bodies.js (single source of truth).
 * Zero innerHTML — strict CSP clean. Full ARIA tablist, focus preservation & safe pluralization.
 */
import { DIAMETER_CONVENTION } from '../data/bodies.js';
import {
  COMPARABLE_BODIES,
  MIN_VISIBLE_MARKER_PX,
  computePairComparison,
  computeLineupScales,
  formatRatio,
} from '../data/size-compare.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function pluralizeBody(name) {
  if (name === 'the Sun' || name === 'Sun') return 'Earths';
  if (name.endsWith('s')) return `${name} spheres`;
  return `${name}s`;
}

function makeSphereVisual(body, diameterPx, enlarged, markerPx, { showRingHint = false, compactRing = false } = {}) {
  const slot = el('div', 'size-sphere-slot');
  const outerPx = enlarged ? Math.max(markerPx, 18) : diameterPx;
  slot.style.width = `${Math.max(outerPx, 20)}px`;
  slot.style.height = `${Math.max(outerPx, 20)}px`;

  if (body.id === 'saturn' && diameterPx >= 18) {
    const ring = el('span', 'size-saturn-ring');
    ring.setAttribute('aria-hidden', 'true');
    const ringFactor = compactRing ? 1.56 : 1.72;
    ring.style.width = `${diameterPx * ringFactor}px`;
    ring.style.height = `${Math.max(6, diameterPx * 0.36)}px`;
    slot.appendChild(ring);
  }

  if (enlarged) {
    const marker = el('span', 'size-marker-ring');
    marker.setAttribute('aria-hidden', 'true');
    marker.style.width = `${Math.max(markerPx * 2.2, 16)}px`;
    marker.style.height = `${Math.max(markerPx * 2.2, 16)}px`;
    slot.appendChild(marker);
  }

  const sphere = el('div', body.kind === 'star' ? 'size-sphere size-sphere--sun' : 'size-sphere');
  const renderPx = Math.max(diameterPx, 2);
  sphere.style.width = `${renderPx}px`;
  sphere.style.height = `${renderPx}px`;
  sphere.style.backgroundColor = body.accentColor || '#64748b';

  if (body.texture && renderPx >= 8) {
    const img = document.createElement('img');
    img.src = body.texture;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.className = 'size-sphere-tex';
    sphere.appendChild(img);
  }

  const shade = el('span', 'size-sphere-shade');
  shade.setAttribute('aria-hidden', 'true');
  sphere.appendChild(shade);

  slot.appendChild(sphere);

  if (showRingHint && body.id === 'saturn') {
    const hint = el('span', 'size-ring-note', 'Rings excluded');
    slot.appendChild(hint);
  }

  return slot;
}

function buildBodySelect(id, labelText, selectedId, onChange) {
  const wrap = el('label', 'size-field');
  wrap.htmlFor = id;
  wrap.appendChild(el('span', 'size-field-label', labelText));

  const select = el('select', 'size-select');
  select.id = id;
  COMPARABLE_BODIES.forEach((b) => {
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = `${b.name} (${b.diameterKm.toLocaleString('en-US')} km)`;
    if (b.id === selectedId) opt.selected = true;
    select.appendChild(opt);
  });
  select.addEventListener('change', () => onChange(select.value));
  wrap.appendChild(select);
  return { wrap, select };
}

function makePresetChips(onPick) {
  const presets = [
    ['earth', 'jupiter', 'Earth vs Jupiter'],
    ['sun', 'earth', 'Sun vs Earth'],
    ['mercury', 'mars', 'Mercury vs Mars'],
    ['uranus', 'neptune', 'Uranus vs Neptune'],
    ['earth', 'saturn', 'Earth vs Saturn'],
  ];
  const row = el('div', 'size-presets');
  row.appendChild(el('span', 'size-presets-label', 'Quick comparisons:'));
  presets.forEach(([a, b, text]) => {
    const btn = el('button', 'solid-chip', text);
    btn.type = 'button';
    btn.dataset.preset = `${a}-${b}`;
    btn.addEventListener('click', () => onPick(a, b, `${a}-${b}`));
    row.appendChild(btn);
  });
  return row;
}

function formatEarthsWide(ratio) {
  if (!Number.isFinite(ratio) || ratio <= 0) return '—';
  if (Math.abs(ratio - 1) < 0.005) return '1.00× Earth';
  return `${formatRatio(ratio)}× Earth`;
}

export function renderCompareSizesPanel(container, { onInspectBody, initialA = 'earth', initialB = 'jupiter' } = {}) {
  container.textContent = '';

  let mode = 'pair'; // 'pair' | 'lineup'
  let bodyAId = initialA;
  let bodyBId = initialB;
  let includeSunInLineup = true;

  const root = el('div', 'compare-sizes-root');

  // Mode header bar (keeps non-tab badge outside role="tablist" for strict ARIA)
  const modeBar = el('div', 'size-mode-bar');
  const tabList = el('div', 'size-tablist');
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'Size comparison view mode');

  const tabPair = el('button', 'dock-btn is-active', 'Two Bodies');
  tabPair.type = 'button';
  tabPair.id = 'size-tab-pair';
  tabPair.setAttribute('role', 'tab');
  tabPair.setAttribute('aria-selected', 'true');
  tabPair.setAttribute('aria-controls', 'size-stage-panel');

  const tabLineup = el('button', 'dock-btn', 'All Planets Lineup');
  tabLineup.type = 'button';
  tabLineup.id = 'size-tab-lineup';
  tabLineup.tabIndex = -1;
  tabLineup.setAttribute('role', 'tab');
  tabLineup.setAttribute('aria-selected', 'false');
  tabLineup.setAttribute('aria-controls', 'size-stage-panel');

  tabList.append(tabPair, tabLineup);
  const conventionBadge = el('span', 'size-convention-pill', 'True linear scale · Mean diameter');
  modeBar.append(tabList, conventionBadge);
  root.appendChild(modeBar);

  const stageHost = el('div', 'size-stage-host');
  stageHost.id = 'size-stage-panel';
  stageHost.setAttribute('role', 'tabpanel');
  stageHost.setAttribute('aria-labelledby', 'size-tab-pair');
  root.appendChild(stageHost);

  const renderFooterNote = () => {
    const note = el('p', 'size-footnote');
    note.textContent = `Convention: ${DIAMETER_CONVENTION}. Saturn’s outer ring system (~282,000 km across) is shown as a decorative guide only and is excluded from the planetary diameter measurement.`;
    return note;
  };

  const restoreFocus = (selector) => {
    if (!selector) return;
    const target = stageHost.querySelector(selector);
    if (target && typeof target.focus === 'function') target.focus();
  };

  const renderPairView = (focusSelector = null) => {
    stageHost.textContent = '';
    const isNarrow = window.innerWidth <= 640;
    const maxRenderPx = isNarrow ? 148 : 232;

    const controls = el('div', 'compare-controls size-compare-controls');
    const firstCtrl = buildBodySelect('size-body-a', 'First Body', bodyAId, (val) => {
      bodyAId = val;
      renderPairView('#size-body-a');
    });
    const swapBtn = el('button', 'dock-btn size-swap-btn', '⇄ Swap');
    swapBtn.type = 'button';
    swapBtn.id = 'size-swap-btn';
    swapBtn.title = 'Swap first and second celestial bodies';
    swapBtn.addEventListener('click', () => {
      const prev = bodyAId;
      bodyAId = bodyBId;
      bodyBId = prev;
      renderPairView('#size-swap-btn');
    });
    const secondCtrl = buildBodySelect('size-body-b', 'Second Body', bodyBId, (val) => {
      bodyBId = val;
      renderPairView('#size-body-b');
    });
    const resetBtn = el('button', 'dock-btn', 'Reset');
    resetBtn.type = 'button';
    resetBtn.id = 'size-reset-btn';
    resetBtn.addEventListener('click', () => {
      bodyAId = 'earth';
      bodyBId = 'jupiter';
      renderPairView('#size-reset-btn');
    });
    controls.append(firstCtrl.wrap, swapBtn, secondCtrl.wrap, resetBtn);
    stageHost.appendChild(controls);

    stageHost.appendChild(makePresetChips((a, b, key) => {
      bodyAId = a;
      bodyBId = b;
      renderPairView(`[data-preset="${key}"]`);
    }));

    const cmp = computePairComparison(bodyAId, bodyBId, maxRenderPx, MIN_VISIBLE_MARKER_PX);
    if (!cmp.valid) {
      stageHost.appendChild(el('p', 'callout-note', cmp.error));
      restoreFocus(focusSelector);
      return;
    }

    // Dynamic comparison banner
    const banner = el('div', 'size-statement-banner');
    banner.setAttribute('aria-live', 'polite');
    banner.appendChild(el('p', 'size-statement-main', cmp.statement));

    const metaRow = el('div', 'size-statement-meta');
    if (cmp.a.body.diameterKm !== cmp.b.body.diameterKm) {
      const largerName = cmp.larger.id === 'sun' ? 'The Sun' : cmp.larger.name;
      const smallerName = cmp.smaller.id === 'sun' ? 'the Sun' : cmp.smaller.name;
      const plural = cmp.smaller.id === 'sun' ? 'Suns' : pluralizeBody(smallerName);
      metaRow.appendChild(el('span', '', `Diameter ratio: ${cmp.ratioLabel}:1`));
      metaRow.appendChild(el('span', '', `Volume ratio: ~${cmp.volumeRatioLabel}× (${largerName} vs ${plural})`));
    } else {
      metaRow.appendChild(el('span', '', 'Diameter ratio: 1:1 (identical mean diameter)'));
    }
    banner.appendChild(metaRow);
    stageHost.appendChild(banner);

    // Side-by-side true-scale region (role="img" strictly on visual stage, NOT wrapping buttons!)
    const arena = el('div', 'size-pair-arena');
    arena.setAttribute('role', 'region');
    arena.setAttribute('aria-label', `Size comparison between ${cmp.a.body.name} and ${cmp.b.body.name}`);

    const anyEnlarged = cmp.a.enlarged || cmp.b.enlarged;
    [cmp.a, cmp.b].forEach((entry) => {
      const col = el('div', 'size-pair-col');
      const visualStage = el('div', 'size-visual-box');
      visualStage.setAttribute('role', 'img');
      visualStage.setAttribute(
        'aria-label',
        `${entry.body.name} scaled sphere, mean diameter ${entry.body.diameterKm.toLocaleString('en-US')} km${entry.enlarged ? ' (enlarged visibility marker, not to scale)' : ''}`
      );
      visualStage.style.minHeight = `${Math.max(maxRenderPx + 22, 164)}px`;
      visualStage.appendChild(
        makeSphereVisual(entry.body, entry.actualPx, entry.enlarged, entry.markerPx, {
          showRingHint: true,
          compactRing: isNarrow,
        })
      );

      const info = el('div', 'size-body-meta');
      const heading = el('h3', 'size-body-name', entry.body.name);
      const dia = el('p', 'size-body-dia', `${entry.body.diameterKm.toLocaleString('en-US')} km`);
      const sub = el('p', 'size-body-sub', `${formatEarthsWide(entry.earthsWide)} · ${entry.body.classification}`);
      info.append(heading, dia, sub);

      if (entry.enlarged) {
        info.appendChild(
          el('span', 'size-enlarged-badge', `Marker enlarged (true size: ${entry.actualPx.toFixed(1)} px)`)
        );
      }
      if (entry.body.equatorialDiameterKm && entry.body.equatorialDiameterKm !== entry.body.diameterKm) {
        info.appendChild(
          el('p', 'size-eq-note', `Equatorial dia: ${entry.body.equatorialDiameterKm.toLocaleString('en-US')} km`)
        );
      }

      if (onInspectBody) {
        const inspectBtn = el('button', 'dock-btn dock-btn--primary', `Inspect ${entry.body.name} in 3D →`);
        inspectBtn.type = 'button';
        inspectBtn.addEventListener('click', () => onInspectBody(entry.body.kind, entry.body.id));
        info.appendChild(inspectBtn);
      }

      col.append(visualStage, info);
      arena.appendChild(col);
    });

    stageHost.appendChild(arena);

    if (anyEnlarged) {
      stageHost.appendChild(
        el(
          'p',
          'callout-note size-marker-disclaimer',
          'Visibility notice: A planet whose true scaled diameter is below 6 px is circled by an enlarged dashed marker so it remains visible. The marker ring is NOT to scale — the inner dot and kilometer value represent the true proportional diameter.'
        )
      );
    }

    stageHost.appendChild(renderFooterNote());
    restoreFocus(focusSelector);
  };

  const renderLineupView = (focusSelector = null) => {
    stageHost.textContent = '';

    const toolbar = el('div', 'lineup-toolbar');
    const toggleWrap = el('div', 'lineup-scale-toggle');

    const btnWithSun = el('button', includeSunInLineup ? 'dock-btn is-active' : 'dock-btn', 'Include Sun (1.39M km)');
    btnWithSun.type = 'button';
    btnWithSun.id = 'lineup-btn-sun';
    btnWithSun.setAttribute('aria-pressed', String(includeSunInLineup));
    btnWithSun.addEventListener('click', () => {
      includeSunInLineup = true;
      renderLineupView('#lineup-btn-sun');
    });

    const btnPlanetsOnly = el('button', !includeSunInLineup ? 'dock-btn is-active' : 'dock-btn', 'Planets Only (Jupiter Scale)');
    btnPlanetsOnly.type = 'button';
    btnPlanetsOnly.id = 'lineup-btn-planets';
    btnPlanetsOnly.setAttribute('aria-pressed', String(!includeSunInLineup));
    btnPlanetsOnly.addEventListener('click', () => {
      includeSunInLineup = false;
      renderLineupView('#lineup-btn-planets');
    });

    toggleWrap.append(btnWithSun, btnPlanetsOnly);
    const refLabel = includeSunInLineup
      ? 'Reference: Sun = 100% scale bar'
      : 'Reference: Jupiter = 100% scale bar (scroll horizontally on narrow screens)';
    toolbar.append(toggleWrap, el('span', 'lineup-ref-note', refLabel));
    stageHost.appendChild(toolbar);

    const maxDiaPx = includeSunInLineup ? 208 : 168;
    const lineup = computeLineupScales({
      includeSun: includeSunInLineup,
      maxDiameterPx: maxDiaPx,
      minMarkerPx: MIN_VISIBLE_MARKER_PX,
    });

    const scrollWrap = el('div', 'lineup-scroll-wrap');
    const track = el('div', 'lineup-track');
    track.setAttribute('role', 'list');
    track.setAttribute(
      'aria-label',
      includeSunInLineup ? 'Sun and all eight planets to relative diameter scale' : 'All eight planets to relative diameter scale'
    );

    let anyEnlarged = false;
    lineup.items.forEach((item) => {
      if (item.enlarged) anyEnlarged = true;
      const cellClass = item.body.id === 'saturn' ? 'lineup-cell lineup-cell--saturn' : 'lineup-cell';
      const cell = el('button', cellClass);
      cell.type = 'button';
      cell.setAttribute('role', 'listitem');
      cell.title = `Click to inspect ${item.body.name} in the 3D planetarium`;

      const visual = el('div', 'lineup-visual');
      visual.style.height = `${maxDiaPx + 18}px`;
      visual.appendChild(
        makeSphereVisual(item.body, item.actualPx, item.enlarged, item.markerPx, {
          showRingHint: false,
          compactRing: true,
        })
      );

      const name = el('span', 'lineup-name', item.body.name);
      const km = el('span', 'lineup-km', `${item.body.diameterKm.toLocaleString('en-US')} km`);
      const ratio = el('span', 'lineup-ratio', formatEarthsWide(item.earthsWide));
      cell.append(visual, name, km, ratio);

      if (item.enlarged) {
        cell.appendChild(el('span', 'size-enlarged-badge', 'Enlarged marker'));
      } else if (item.body.id === 'saturn') {
        cell.appendChild(el('span', 'size-ring-note', 'Rings excluded'));
      }

      cell.addEventListener('click', () => {
        if (onInspectBody) onInspectBody(item.body.kind, item.body.id);
      });

      track.appendChild(cell);
    });

    scrollWrap.appendChild(track);
    stageHost.appendChild(scrollWrap);

    if (anyEnlarged) {
      stageHost.appendChild(
        el(
          'p',
          'callout-note size-marker-disclaimer',
          'Visibility notice: Worlds smaller than 6 px at this shared scale (such as Mercury, Venus, Earth, or Mars when the Sun is shown) display a dashed marker ring enlarged for visibility. Those markers are NOT to scale — switch to “Planets Only (Jupiter Scale)” to view the terrestrial planets larger.'
        )
      );
    }

    stageHost.appendChild(renderFooterNote());
    restoreFocus(focusSelector);
  };

  const setMode = (nextMode, moveTabFocus = false) => {
    mode = nextMode;
    const isPair = mode === 'pair';
    tabPair.classList.toggle('is-active', isPair);
    tabPair.setAttribute('aria-selected', String(isPair));
    tabPair.tabIndex = isPair ? 0 : -1;
    tabLineup.classList.toggle('is-active', !isPair);
    tabLineup.setAttribute('aria-selected', String(!isPair));
    tabLineup.tabIndex = !isPair ? 0 : -1;
    stageHost.setAttribute('aria-labelledby', isPair ? 'size-tab-pair' : 'size-tab-lineup');

    if (moveTabFocus) {
      (isPair ? tabPair : tabLineup).focus();
    }
    if (isPair) {
      renderPairView();
    } else {
      renderLineupView();
    }
  };

  tabList.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setMode(mode === 'pair' ? 'lineup' : 'pair', true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setMode('pair', true);
    } else if (e.key === 'End') {
      e.preventDefault();
      setMode('lineup', true);
    }
  });

  tabPair.addEventListener('click', () => setMode('pair'));
  tabLineup.addEventListener('click', () => setMode('lineup'));

  container.appendChild(root);
  setMode('pair');
}
