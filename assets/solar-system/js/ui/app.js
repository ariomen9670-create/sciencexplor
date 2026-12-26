/* ScienceXplor — 3D Solar System Digital Planetarium Controller */
import { SUN, PLANETS, ALL_MOONS, getPlanetById, getMoonById } from '../data/bodies.js';
import { SPACECRAFT } from '../data/spacecraft.js';
import { ISRO_MISSIONS } from '../data/isro-missions.js';
import { createSolarSystemScene } from '../engine/solar-scene.js';
import { createSpacecraftViewer } from '../engine/spacecraft-viewer.js';
import {
  renderBodyInspector,
  renderMoonInspector,
  renderSpacecraftInspector,
  renderMoonsDirectory,
  renderSpacecraftCatalog,
  renderDistancesPanel,
  renderHiddenFactsPanel,
  renderISROPanel,
  renderCreditsPanel,
  renderQuizModal,
} from './panels.js';
import { renderCompareSizesPanel } from './compare-sizes.js';

const STORAGE_KEY = 'sciencexplor_completed_modules_v1';

const TOUR_STOPS = [
  { kind: 'star', id: 'sun', label: 'The Sun — 99.86% of System Mass' },
  { kind: 'planet', id: 'mercury', label: 'Mercury — Innermost World' },
  { kind: 'planet', id: 'venus', label: 'Venus — Runaway Greenhouse' },
  { kind: 'planet', id: 'earth', label: 'Earth — Our Ocean Planet' },
  { kind: 'moon', id: 'moon', label: 'Earth’s Moon — Chandrayaan-1 & 3' },
  { kind: 'planet', id: 'mars', label: 'Mars — Mangalyaan Destination' },
  { kind: 'planet', id: 'jupiter', label: 'Jupiter — Giant Shield & Juno' },
  { kind: 'moon', id: 'europa', label: 'Europa — Subsurface Ocean' },
  { kind: 'planet', id: 'saturn', label: 'Saturn — Rings & 274 Confirmed Moons' },
  { kind: 'planet', id: 'uranus', label: 'Uranus — Sideways Ice Giant' },
  { kind: 'planet', id: 'neptune', label: 'Neptune — Supersonic Winds' },
  { kind: 'spacecraft', id: 'voyager-1', label: 'Voyager 1 — 1 Light-Day Away (Nov 2026)' },
  { kind: 'modal', id: 'isro', label: 'India’s Journey Beyond Earth (ISRO)' },
];

const canvasContainer = document.getElementById('solar-canvas');
const labelsLayer = document.getElementById('labels-layer');
const loaderOverlay = document.getElementById('loader-overlay');
const fallbackBanner = document.getElementById('fallback-banner');

const inspectorEl = document.getElementById('inspector');
const inspectorKicker = document.getElementById('inspector-kicker');
const inspectorTitle = document.getElementById('inspector-title');
const inspectorSub = document.getElementById('inspector-sub');
const inspectorBody = document.getElementById('inspector-body');
const inspectorClose = document.getElementById('inspector-close');

const modalOverlay = document.getElementById('modal-overlay');
const modalKicker = document.getElementById('modal-kicker');
const modalTitle = document.getElementById('modal-title');
const modalSub = document.getElementById('modal-sub');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');

const navTabs = Array.from(document.querySelectorAll('.nav-tab'));
const searchInput = document.getElementById('global-search');
const searchResults = document.getElementById('search-results');

const tourBtn = document.getElementById('btn-tour');
const tourBar = document.getElementById('tour-bar');
const tourLabel = document.getElementById('tour-label');
const tourPrev = document.getElementById('tour-prev');
const tourNext = document.getElementById('tour-next');
const tourExit = document.getElementById('tour-exit');

const playPauseBtn = document.getElementById('ctrl-play');
const speedSlider = document.getElementById('ctrl-speed');
const speedVal = document.getElementById('ctrl-speed-val');
const lineupBtn = document.getElementById('ctrl-lineup');
const resetBtn = document.getElementById('ctrl-reset');
const zoomInBtn = document.getElementById('ctrl-zoom-in');
const zoomOutBtn = document.getElementById('ctrl-zoom-out');
const toggleOrbitsBtn = document.getElementById('ctrl-orbits');
const toggleLabelsBtn = document.getElementById('ctrl-labels');
const toggleMoonsBtn = document.getElementById('ctrl-moons');
const toggleProbesBtn = document.getElementById('ctrl-probes');
const scalePill = document.getElementById('scale-pill');
const creditsBtn = document.getElementById('credits-btn');

const heroBadge = document.querySelector('.hero-badge');
let activeViewer = null;
let sceneApi = null;
let tourIndex = -1;
let lastTriggerEl = null;

function disposeActiveViewer() {
  if (activeViewer) {
    activeViewer.dispose();
    activeViewer = null;
  }
}

function setActiveNav(key) {
  navTabs.forEach((btn) => {
    const match = btn.getAttribute('data-nav') === key;
    btn.classList.toggle('is-active', match);
    btn.setAttribute('aria-pressed', String(match));
  });
}

function syncHeroBadge() {
  if (!heroBadge) return;
  heroBadge.hidden = !inspectorEl.hidden || !modalOverlay.hidden;
}

function restoreFocusSafely(el, fallbackSelector) {
  if (el && el.isConnected && el.offsetParent !== null && typeof el.focus === 'function') {
    el.focus();
    return;
  }
  const fb = fallbackSelector ? document.querySelector(fallbackSelector) : null;
  if (fb && typeof fb.focus === 'function') fb.focus();
}

function closeInspector(restoreFocus = false) {
  disposeActiveViewer();
  inspectorEl.hidden = true;
  syncHeroBadge();
  if (restoreFocus) {
    restoreFocusSafely(lastTriggerEl, '.nav-tab[data-nav="overview"]');
    lastTriggerEl = null;
  }
}

function closeModal(restoreFocus = false) {
  const prevKey = navTabs.find((b) => b.classList.contains('is-active'))?.getAttribute('data-nav') || 'overview';
  modalOverlay.hidden = true;
  setActiveNav('overview');
  syncHeroBadge();
  if (restoreFocus) {
    restoreFocusSafely(lastTriggerEl, `.nav-tab[data-nav="${prevKey}"]`);
    lastTriggerEl = null;
  }
}

function openModal(key, extraArg) {
  lastTriggerEl = document.activeElement;
  closeInspector(false);
  modalOverlay.hidden = false;
  setActiveNav(key);
  syncHeroBadge();

  if (key === 'planets') {
    modalKicker.textContent = 'Solar System Catalog';
    modalTitle.textContent = 'Sun & Eight Planets';
    modalSub.textContent = 'Select any celestial body to fly the 3D camera directly to it.';
    modalBody.textContent = '';
    const grid = document.createElement('div');
    grid.className = 'card-grid-3';
    [SUN, ...PLANETS].forEach((b) => {
      const card = document.createElement('article');
      card.className = 'data-card';
      const title = document.createElement('h3');
      title.textContent = b.kind === 'star' ? 'Sun (Star)' : `${b.order}. ${b.name}`;
      const meta = document.createElement('p');
      meta.textContent = b.kind === 'star'
        ? `${b.diameterKm.toLocaleString('en-US')} km dia · ${b.moonsDateNote}`
        : `${b.diameterKm.toLocaleString('en-US')} km dia · ${b.distanceAU} AU · ${b.moonsCount} known moons`;
      const desc = document.createElement('p');
      desc.textContent = b.tagline;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-btn dock-btn--primary';
      btn.textContent = `Fly to ${b.name} →`;
      btn.addEventListener('click', () => {
        closeModal(false);
        selectEntity(b.kind, b.id);
      });
      card.append(title, meta, desc, btn);
      grid.appendChild(card);
    });
    modalBody.appendChild(grid);
  } else if (key === 'moons') {
    modalKicker.textContent = 'Natural Satellites';
    modalTitle.textContent = 'Major Moons Explorer';
    modalSub.textContent = '19 featured natural satellites orbiting Earth, Mars, Jupiter, Saturn, Uranus, and Neptune.';
    renderMoonsDirectory(modalBody, (moonId) => {
      closeModal(false);
      selectEntity('moon', moonId);
    });
  } else if (key === 'satellites') {
    modalKicker.textContent = 'Human Space Exploration';
    modalTitle.textContent = 'Artificial Satellites & Probes';
    modalSub.textContent = 'Lazy-loaded NASA Public Domain 3D (.glb) spacecraft models with accurate trajectories.';
    renderSpacecraftCatalog(modalBody, (scId) => {
      closeModal(false);
      selectEntity('spacecraft', scId);
    });
  } else if (key === 'distances') {
    modalKicker.textContent = 'Scale & Orbital Geometry';
    modalTitle.textContent = 'Actual Planetary Distances';
    modalSub.textContent = 'Compare real AU, kilometers, and light travel times between any two worlds.';
    renderDistancesPanel(modalBody, extraArg || 'earth', extraArg === 'mars' ? 'jupiter' : 'mars');
  } else if (key === 'compare') {
    modalKicker.textContent = 'Proportional Scale Lab';
    modalTitle.textContent = 'Compare Celestial Body Sizes';
    modalSub.textContent = 'Side-by-side and full lineup views using one shared linear mean-diameter scale (NASA/JPL).';
    renderCompareSizesPanel(modalBody, {
      initialA: extraArg || 'earth',
      initialB: extraArg === 'jupiter' ? 'saturn' : 'jupiter',
      onInspectBody: (bodyKind, bodyId) => {
        closeModal(false);
        selectEntity(bodyKind, bodyId);
      },
    });
  } else if (key === 'facts') {
    modalKicker.textContent = 'Curated Astronomy Archive';
    modalTitle.textContent = 'Hidden Facts & Discoveries';
    modalSub.textContent = 'Verified phenomena sourced from NASA, ESA, JPL, and ISRO.';
    renderHiddenFactsPanel(modalBody);
  } else if (key === 'isro') {
    modalKicker.textContent = 'Indian Space Research Organisation';
    modalTitle.textContent = 'India’s Journey Beyond Earth — ISRO Space Achievements';
    modalSub.textContent = 'Verified timeline from Aryabhata (1975) through Chandrayaan-3, Aditya-L1, SpaDeX, NISAR, and Gaganyaan.';
    renderISROPanel(modalBody);
  } else if (key === 'quiz') {
    modalKicker.textContent = 'Knowledge Check';
    modalTitle.textContent = 'Solar System Module Quiz';
    modalSub.textContent = 'Earn your completion badge on the main ScienceXplor catalog.';
    const topicData = (window.SCIENCEXPLOR_TOPICS || []).find((t) => t.id === 'solar-system');
    renderQuizModal(modalBody, topicData, STORAGE_KEY);
  } else if (key === 'credits') {
    modalKicker.textContent = 'Attribution & Licenses';
    modalTitle.textContent = 'Asset Sources & Scientific References';
    modalSub.textContent = 'All 3D models, planetary textures, and ISRO photos come from free legitimate public sources.';
    renderCreditsPanel(modalBody);
  }
  modalClose.focus();
}

function selectEntity(kind, id) {
  lastTriggerEl = document.activeElement;
  disposeActiveViewer();
  modalOverlay.hidden = true;

  if (kind === 'star' || kind === 'planet') {
    const body = kind === 'star' ? SUN : getPlanetById(id);
    if (!body) return;
    if (sceneApi) sceneApi.focusBody(body.id);
    inspectorEl.hidden = false;
    renderBodyInspector({
      body,
      bodyEl: inspectorBody,
      headKicker: inspectorKicker,
      headTitle: inspectorTitle,
      headSub: inspectorSub,
      onSelectMoon: (moonId) => selectEntity('moon', moonId),
      onOpenDistances: (planetId) => openModal('distances', planetId),
      onOpenCompareSizes: (bodyId) => openModal('compare', bodyId),
    });
  } else if (kind === 'moon') {
    const moon = getMoonById(id);
    if (!moon) return;
    if (sceneApi) sceneApi.focusBody(moon.id);
    inspectorEl.hidden = false;
    renderMoonInspector({
      moon,
      bodyEl: inspectorBody,
      headKicker: inspectorKicker,
      headTitle: inspectorTitle,
      headSub: inspectorSub,
      onSelectPlanet: (pId) => selectEntity('planet', pId),
    });
  } else if (kind === 'spacecraft') {
    const craft = SPACECRAFT.find((s) => s.id === id);
    if (!craft) return;
    if (sceneApi && craft.sceneHost !== 'none') sceneApi.focusBody(craft.id);
    inspectorEl.hidden = false;
    let viewerRef = { setAutoSpin: () => {} };
    const { stage, capText } = renderSpacecraftInspector({
      craft,
      bodyEl: inspectorBody,
      headKicker: inspectorKicker,
      headTitle: inspectorTitle,
      headSub: inspectorSub,
      viewer: {
        setAutoSpin: (v) => viewerRef.setAutoSpin(v),
      },
    });
    activeViewer = createSpacecraftViewer(stage, capText);
    viewerRef = activeViewer;
    activeViewer.loadModel(craft.modelPath, craft.name);
  }
  syncHeroBadge();
}

// Search index across Sun, Planets, Moons, Spacecraft, and ISRO Missions
const SEARCH_INDEX = [
  { kind: 'star', id: 'sun', name: 'Sun', tag: 'Star' },
  ...PLANETS.map((p) => ({ kind: 'planet', id: p.id, name: p.name, tag: 'Planet' })),
  ...ALL_MOONS.map((m) => ({ kind: 'moon', id: m.id, name: m.name, tag: `Moon · ${m.parentId}` })),
  ...SPACECRAFT.map((s) => ({ kind: 'spacecraft', id: s.id, name: s.name, tag: 'Spacecraft' })),
  ...ISRO_MISSIONS.map((m) => ({ kind: 'isro', id: m.id, name: m.name, tag: `ISRO · ${m.year}` })),
];

function bindSearch() {
  if (!searchInput || !searchResults) return;
  const render = () => {
    const q = searchInput.value.trim().toLowerCase();
    searchResults.textContent = '';
    if (!q) {
      searchResults.hidden = true;
      return;
    }
    const matches = SEARCH_INDEX.filter((item) => item.name.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)).slice(0, 10);
    if (matches.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'search-item';
      empty.textContent = 'No matching objects or missions.';
      searchResults.appendChild(empty);
    } else {
      matches.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-item';
        const nm = document.createElement('span');
        nm.textContent = item.name;
        const tg = document.createElement('span');
        tg.className = 'search-kind';
        tg.textContent = item.tag;
        btn.append(nm, tg);
        btn.addEventListener('click', () => {
          searchResults.hidden = true;
          searchInput.value = '';
          if (item.kind === 'isro') {
            openModal('isro');
          } else {
            selectEntity(item.kind, item.id);
          }
        });
        searchResults.appendChild(btn);
      });
    }
    searchResults.hidden = false;
  };
  searchInput.addEventListener('input', render);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) searchResults.hidden = true;
  });
}

// Guided Tour
function goToTourStop(index) {
  tourIndex = ((index % TOUR_STOPS.length) + TOUR_STOPS.length) % TOUR_STOPS.length;
  const stop = TOUR_STOPS[tourIndex];
  tourBar.hidden = false;
  tourLabel.textContent = `${tourIndex + 1}/${TOUR_STOPS.length} · ${stop.label}`;
  if (stop.kind === 'modal') {
    openModal(stop.id);
  } else {
    selectEntity(stop.kind, stop.id);
  }
}

function exitTour() {
  tourIndex = -1;
  tourBar.hidden = true;
}

// Boot 3D scene safely
try {
  sceneApi = createSolarSystemScene({
    canvasContainer,
    labelsLayer,
    onSelect: (kind, id) => selectEntity(kind, id),
    onReady: () => {
      loaderOverlay.classList.add('is-hidden');
    },
    onContextLost: () => {
      fallbackBanner.hidden = false;
    },
  });
  const startPaused = sceneApi.isPaused();
  playPauseBtn.textContent = startPaused ? 'Play' : 'Pause';
  playPauseBtn.setAttribute('aria-pressed', String(startPaused));
} catch (_err) {
  loaderOverlay.classList.add('is-hidden');
  fallbackBanner.hidden = false;
}

// Wire controls
navTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.getAttribute('data-nav');
    if (key === 'overview') {
      closeModal(false);
      closeInspector(false);
      exitTour();
      if (sceneApi) sceneApi.resetView();
    } else {
      exitTour();
      openModal(key);
    }
  });
});

inspectorClose.addEventListener('click', () => {
  closeInspector(true);
  if (sceneApi) sceneApi.resetView();
});
modalClose.addEventListener('click', () => closeModal(true));
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal(true);
});
scalePill.addEventListener('click', () => openModal('distances'));
creditsBtn.addEventListener('click', () => openModal('credits'));

tourBtn.addEventListener('click', () => goToTourStop(0));
tourPrev.addEventListener('click', () => goToTourStop(tourIndex - 1));
tourNext.addEventListener('click', () => goToTourStop(tourIndex + 1));
tourExit.addEventListener('click', () => {
  exitTour();
  closeModal(false);
  closeInspector(false);
  if (sceneApi) sceneApi.resetView();
});

playPauseBtn.addEventListener('click', () => {
  if (!sceneApi) return;
  const next = sceneApi.setPaused(!sceneApi.isPaused());
  playPauseBtn.textContent = next ? 'Play' : 'Pause';
  playPauseBtn.setAttribute('aria-pressed', String(next));
});

speedSlider.addEventListener('input', () => {
  if (!sceneApi) return;
  const s = sceneApi.setSpeed(speedSlider.value);
  speedVal.textContent = `${s.toFixed(1)}×`;
});

lineupBtn.addEventListener('click', () => {
  exitTour();
  closeInspector(false);
  closeModal(false);
  if (sceneApi) sceneApi.lineupPlanets();
});

resetBtn.addEventListener('click', () => {
  exitTour();
  closeInspector(false);
  closeModal(false);
  if (sceneApi) sceneApi.resetView();
});

zoomInBtn.addEventListener('click', () => sceneApi && sceneApi.zoomBy(0.76));
zoomOutBtn.addEventListener('click', () => sceneApi && sceneApi.zoomBy(1.32));

function bindLayerToggle(btn, fn) {
  let on = true;
  btn.addEventListener('click', () => {
    on = !on;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
    fn(on);
  });
}

bindLayerToggle(toggleOrbitsBtn, (v) => sceneApi && sceneApi.setOrbitsVisible(v));
bindLayerToggle(toggleLabelsBtn, (v) => sceneApi && sceneApi.setLabelsVisible(v));
bindLayerToggle(toggleMoonsBtn, (v) => sceneApi && sceneApi.setMoonsVisible(v));
bindLayerToggle(toggleProbesBtn, (v) => sceneApi && sceneApi.setSpacecraftVisible(v));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !modalOverlay.hidden) {
    const focusables = Array.from(
      modalOverlay.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')
    ).filter((node) => node.offsetParent !== null);
    if (focusables.length > 0) {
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
    if (searchResults && !searchResults.hidden) {
      searchResults.hidden = true;
      searchInput.focus();
    } else if (!modalOverlay.hidden) {
      closeModal(true);
    } else if (!inspectorEl.hidden) {
      closeInspector(true);
      if (sceneApi) sceneApi.resetView();
    } else if (tourIndex >= 0) {
      exitTour();
    }
  }
});

bindSearch();
