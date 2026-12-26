/* ScienceXplor — Interactive 3D Gravity & Motion Physics Lab Engine (Three.js 0.172.0)
 *
 * Asset provenance (strictly zero AI-generated models):
 * - Free Fall / Planet Gravity: Poly Haven CC0 food_apple_01_1k.gltf & baseball_01_1k.gltf
 * - Newton's Laws / Friction / Ramp: Poly Haven CC0 cardboard_box_01_1k.gltf
 * - Orbital Motion: Official NASA Public Domain iss.glb + Solar System Scope CC BY 4.0 earth_day.webp
 * - Planet Gravity globes: Solar System Scope CC BY 4.0 textures (reused from assets/solar-system/textures/)
 * - Pendulum frame, grid, tracks & force vectors: Disclosed mathematical/scientific schematic proxies
 */
import * as THREE from '../../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../../vendor/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from '../../../vendor/three/addons/loaders/GLTFLoader.js';
import {
  PLANET_GRAVITY,
  FRICTION_SURFACES,
  computeUniversalGravity,
  computeWeightOnPlanet,
  computeSecondLaw,
  computeThirdLaw,
  stepFreeFallRK4,
  stepProjectileRK4,
  computeIdealProjectileMetrics,
  stepOrbitVerlet,
  computeRealOrbitInfo,
  computeInclinedPlane,
  stepPendulumRK4,
  computeSmallAnglePeriod,
} from '../physics/solver.js';

function disposeObject(root, { skipShared = false } = {}) {
  root.traverse((obj) => {
    if (skipShared && obj.userData && obj.userData.sharedAsset) return;
    if (obj.geometry && !(skipShared && obj.geometry.userData && obj.geometry.userData.sharedAsset)) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (skipShared && m.userData && m.userData.sharedAsset) return;
        Object.keys(m).forEach((k) => {
          const v = m[k];
          if (v && v.isTexture && !(skipShared && v.userData && v.userData.sharedAsset)) {
            v.dispose();
          }
        });
        m.dispose();
      });
    }
  });
}

function markShared(root) {
  root.traverse((obj) => {
    obj.userData = { ...(obj.userData || {}), sharedAsset: true };
    if (obj.geometry) obj.geometry.userData = { ...(obj.geometry.userData || {}), sharedAsset: true };
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        m.userData = { ...(m.userData || {}), sharedAsset: true };
        Object.keys(m).forEach((k) => {
          const v = m[k];
          if (v && v.isTexture) v.userData = { ...(v.userData || {}), sharedAsset: true };
        });
      });
    }
  });
}

function normalizeModel(root, targetHeight) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(0.001, size.x, size.y, size.z);
  root.scale.setScalar(targetHeight / maxDim);
  box.setFromObject(root);
  const center = new THREE.Vector3();
  box.getCenter(center);
  root.position.sub(center);
  root.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  markShared(root);
  return root;
}

export function createPhysicsLabScene({ container, onTelemetry, onPauseChange, onReady, onError }) {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = container.clientWidth || window.innerWidth;
  let height = container.clientHeight || window.innerHeight;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (_err) {
    if (onError) onError('WebGL is unavailable.');
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1322');
  scene.fog = new THREE.Fog('#0b1322', 20, 52);

  const camera = new THREE.PerspectiveCamera(45, width / Math.max(1, height), 0.1, 120);
  camera.position.set(0, 4.2, 11.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.5;
  controls.maxDistance = 30;
  controls.target.set(0, 1.4, 0);
  controls.update();

  // Studio Physics Lab lighting
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(6, 10, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
  rimLight.position.set(-7, 4, -6);
  scene.add(rimLight);

  // Calibrated Lab Floor Grid
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 38),
    new THREE.MeshStandardMaterial({ color: 0x0f1a2e, roughness: 0.88, metalness: 0.12 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(32, 32, 0x1d4ed8, 0x1e2f4a);
  grid.position.y = 0.01;
  scene.add(grid);

  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const planetTexCache = {};
  const getPlanetTex = (url) => {
    if (!planetTexCache[url]) {
      const t = texLoader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.userData = { ...(t.userData || {}), sharedAsset: true };
      planetTexCache[url] = t;
    }
    return planetTexCache[url];
  };

  // Preload shared real CC0 / NASA GLB assets
  const prototypes = { apple: null, ball: null, crate: null, iss: null };
  const ASSET_EXP_MAP = {
    apple: ['planet-gravity', 'free-fall'],
    ball: ['free-fall', 'projectile'],
    crate: ['newton-1', 'newton-2', 'newton-3', 'friction'],
    iss: ['orbit'],
  };
  let loadedCount = 0;
  const finishLoad = () => {
    loadedCount += 1;
    if (loadedCount >= 4 && onReady) onReady();
  };

  const loadAsset = (key, path, size) => {
    gltfLoader.load(
      path,
      (gltf) => {
        if (disposed) {
          disposeObject(gltf.scene);
          return;
        }
        prototypes[key] = normalizeModel(gltf.scene, size);
        if (ASSET_EXP_MAP[key] && ASSET_EXP_MAP[key].includes(activeExp)) {
          buildExperiment();
        }
        finishLoad();
      },
      undefined,
      () => finishLoad()
    );
  };

  loadAsset('apple', '../assets/gravity-motion/models/food_apple_01/food_apple_01_1k.gltf', 0.72);
  loadAsset('ball', '../assets/gravity-motion/models/baseball_01/baseball_01_1k.gltf', 0.56);
  loadAsset('crate', '../assets/gravity-motion/models/cardboard_box_01/cardboard_box_01_1k.gltf', 0.95);
  loadAsset('iss', '../assets/solar-system/models/iss.glb', 1.1);

  const cloneOrFallback = (key, makeFallbackGeo, color) => {
    if (prototypes[key]) {
      const g = new THREE.Group();
      g.add(prototypes[key].clone(true));
      return g;
    }
    const m = new THREE.Mesh(makeFallbackGeo(), new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.15 }));
    m.castShadow = true;
    const g = new THREE.Group();
    g.add(m);
    return g;
  };

  // Shared active stage group
  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  // Simulation state
  let activeExp = 'universal-gravity';
  let paused = prefersReduced;
  let userMotionOverride = false;
  let speed = 1;
  let disposed = false;
  let rafId = null;
  let lastTs = 0;
  let simTime = 0;
  let telemetryAccum = 0;

  let params = {
    // Universal Gravity
    m1: 1000,
    m2: 1000,
    dist: 4.0,
    // Planet Gravity
    planetId: 'earth',
    massKg: 10,
    // Newton 1/2/3
    frictionOn: false,
    forceN: 24,
    mass2: 6,
    mass3A: 4,
    mass3B: 8,
    // Free Fall & Projectile
    dropHeight: 12,
    useDrag: false,
    v0: 14,
    angleDeg: 45,
    // Orbit
    orbitEcc: 0, // 0 = circular, >0 = elliptical
    orbitAltKm: 408,
    // Friction / Inclined Plane
    surfaceId: 'wood',
    rampDeg: 26,
    // Pendulum
    pendLen: 2.2,
    pendDeg: 30,
    pendDamp: 0.04,
  };

  // Dynamic experiment objects & state
  let refs = {};
  let sim = {};

  function clearStage() {
    while (stageGroup.children.length) {
      const c = stageGroup.children[0];
      stageGroup.remove(c);
      disposeObject(c, { skipShared: true });
    }
    refs = {};
    sim = {};
    simTime = 0;
  }

  const MAX_TRAIL = 260;
  function makeTrailLine(color) {
    const positions = new Float32Array(MAX_TRAIL * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setDrawRange(0, 0);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
    stageGroup.add(line);
    return { line, positions, count: 0 };
  }

  function pushTrail(trail, x, y, z = 0) {
    if (trail.count < MAX_TRAIL) {
      const idx = trail.count * 3;
      trail.positions[idx] = x;
      trail.positions[idx + 1] = y;
      trail.positions[idx + 2] = z;
      trail.count += 1;
    } else {
      trail.positions.copyWithin(0, 3);
      const idx = (MAX_TRAIL - 1) * 3;
      trail.positions[idx] = x;
      trail.positions[idx + 1] = y;
      trail.positions[idx + 2] = z;
    }
    trail.line.geometry.setDrawRange(0, trail.count);
    trail.line.geometry.attributes.position.needsUpdate = true;
  }

  function buildExperiment() {
    clearStage();
    floor.visible = activeExp !== 'orbit' && activeExp !== 'universal-gravity';
    grid.visible = activeExp !== 'orbit';

    if (activeExp === 'universal-gravity') {
      const sphereA = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 32, 24),
        new THREE.MeshStandardMaterial({ map: getPlanetTex('../assets/solar-system/textures/earth_day.webp'), roughness: 0.55 })
      );
      const sphereB = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 32, 24),
        new THREE.MeshStandardMaterial({ map: getPlanetTex('../assets/solar-system/textures/moon.webp'), roughness: 0.85 })
      );
      const fieldRingA = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.18, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      fieldRingA.rotation.x = -Math.PI / 2;
      const fieldRingB = fieldRingA.clone();
      const arrowAB = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1.6, 0xf59e0b, 0.3, 0.2);
      const arrowBA = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1.6, 0xf59e0b, 0.3, 0.2);
      stageGroup.add(sphereA, sphereB, fieldRingA, fieldRingB, arrowAB, arrowBA);
      refs = { sphereA, sphereB, fieldRingA, fieldRingB, arrowAB, arrowBA };
      camera.position.set(0, 4.8, 10.6);
      controls.target.set(0, 1.5, 0);
    } else if (activeExp === 'planet-gravity') {
      const body = PLANET_GRAVITY.find((p) => p.id === params.planetId) || PLANET_GRAVITY[0];
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(1.65, 42, 32),
        new THREE.MeshStandardMaterial({ map: getPlanetTex(body.texture), roughness: 0.72 })
      );
      globe.position.set(-2.6, 2.0, 0);
      const apple = cloneOrFallback('apple', () => new THREE.SphereGeometry(0.36, 24, 18), 0xdc2626);
      apple.position.set(2.4, 3.6, 0);
      const weightArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(2.4, 3.2, 0), 1.5, 0xef4444, 0.3, 0.2);
      stageGroup.add(globe, apple, weightArrow);
      refs = { globe, apple, weightArrow };
      sim = { y: 4.5, vy: 0, ay: -body.g };
      camera.position.set(0, 3.8, 10.5);
      controls.target.set(0, 2.0, 0);
    } else if (activeExp === 'newton-1') {
      const track = new THREE.Mesh(new THREE.BoxGeometry(12, 0.16, 2.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
      track.position.y = 0.08;
      const box = cloneOrFallback('crate', () => new THREE.BoxGeometry(0.95, 0.95, 0.95), 0xd97706);
      box.position.set(-3.5, 0.64, 0);
      const vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-3.5, 1.35, 0), 1.5, 0x10b981, 0.28, 0.18);
      stageGroup.add(track, box, vArrow);
      refs = { box, vArrow };
      sim = { x: -3.5, vx: 2.2, ax: 0 };
      camera.position.set(0, 3.4, 9.6);
      controls.target.set(0, 0.9, 0);
    } else if (activeExp === 'newton-2') {
      const track = new THREE.Mesh(new THREE.BoxGeometry(14, 0.16, 2.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
      track.position.y = 0.08;
      const box = cloneOrFallback('crate', () => new THREE.BoxGeometry(0.95, 0.95, 0.95), 0xf59e0b);
      box.position.set(-5.0, 0.64, 0);
      const fArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-5, 1.4, 0), 1.6, 0xef4444, 0.3, 0.2);
      stageGroup.add(track, box, fArrow);
      refs = { box, fArrow };
      sim = { x: -5.0, vx: 0, ax: 0 };
      camera.position.set(0, 3.4, 11.2);
      controls.target.set(0, 0.9, 0);
    } else if (activeExp === 'newton-3') {
      const boxA = cloneOrFallback('crate', () => new THREE.BoxGeometry(0.9, 0.9, 0.9), 0x38bdf8);
      const boxB = cloneOrFallback('crate', () => new THREE.BoxGeometry(1.15, 1.15, 1.15), 0xf59e0b);
      boxA.position.set(-0.6, 0.5, 0);
      boxB.position.set(0.6, 0.55, 0);
      const actArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.6, 1.35, 0), 1.5, 0xef4444, 0.28, 0.18);
      const reactArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-0.6, 1.35, 0), 1.5, 0x38bdf8, 0.28, 0.18);
      stageGroup.add(boxA, boxB, actArrow, reactArrow);
      refs = { boxA, boxB, actArrow, reactArrow };
      sim = { xA: -0.6, xB: 0.6, vA: 0, vB: 0, phase: 0 };
      camera.position.set(0, 3.2, 9.2);
      controls.target.set(0, 0.8, 0);
    } else if (activeExp === 'free-fall') {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 0.18), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      tower.position.set(0, 3.1, -0.8);
      const appleVac = cloneOrFallback('apple', () => new THREE.SphereGeometry(0.32, 20, 16), 0xdc2626);
      const ballDrag = cloneOrFallback('ball', () => new THREE.SphereGeometry(0.32, 20, 16), 0xe2e8f0);
      stageGroup.add(tower, appleVac, ballDrag);
      refs = { appleVac, ballDrag };
      const y0 = params.dropHeight;
      sim = {
        vac: { y: y0, vy: 0, ay: -9.80665, landed: false },
        drag: { y: y0, vy: 0, ay: -9.80665, landed: false },
      };
      camera.position.set(0, 3.5, 11.4);
      controls.target.set(0, 2.8, 0);
    } else if (activeExp === 'projectile') {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.9), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      stand.position.set(-5.0, 0.2, 0);
      const ball = cloneOrFallback('ball', () => new THREE.SphereGeometry(0.28, 20, 16), 0xf8fafc);
      const vxArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x10b981, 0.22, 0.14);
      const vyArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x38bdf8, 0.22, 0.14);
      const gArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.95, 0xef4444, 0.22, 0.14);
      stageGroup.add(stand, ball, vxArrow, vyArrow, gArrow);
      const trail = makeTrailLine(0xf59e0b);
      refs = { ball, vxArrow, vyArrow, gArrow, trail };
      const rad = (params.angleDeg * Math.PI) / 180;
      sim = { x: 0, y: 0.4, vx: params.v0 * Math.cos(rad), vy: params.v0 * Math.sin(rad), ax: 0, ay: -9.80665, landed: false };
      camera.position.set(0, 4.4, 15.6);
      controls.target.set(0.5, 2.2, 0);
    } else if (activeExp === 'orbit') {
      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(1.85, 48, 36),
        new THREE.MeshStandardMaterial({ map: getPlanetTex('../assets/solar-system/textures/earth_day.webp'), roughness: 0.65 })
      );
      const sat = cloneOrFallback('iss', () => new THREE.OctahedronGeometry(0.32, 0), 0xe2e8f0);
      const gArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(3.8, 0, 0), 1.0, 0xef4444, 0.24, 0.16);
      const vArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(3.8, 0, 0), 1.1, 0x10b981, 0.24, 0.16);
      stageGroup.add(earth, sat, gArrow, vArrow);
      const trail = makeTrailLine(0x38bdf8);
      refs = { earth, sat, gArrow, vArrow, trail };
      const r0 = 3.8;
      const vCirc = Math.sqrt(18 / r0);
      const vFactor = 1 + params.orbitEcc * 0.22;
      sim = { x: -r0, y: 0, vx: 0, vy: -vCirc * vFactor, ax: 0, ay: 0, radius: r0, speed: vCirc * vFactor };
      camera.position.set(1.5, 6.4, 13.0);
      controls.target.set(1.5, 0, 0);
    } else if (activeExp === 'friction') {
      const surf = FRICTION_SURFACES.find((s) => s.id === params.surfaceId) || FRICTION_SURFACES[2];
      const rampGroup = new THREE.Group();
      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.28, 2.5),
        new THREE.MeshStandardMaterial({ color: surf.color, roughness: surf.id === 'ice' ? 0.15 : 0.78 })
      );
      const rad = (params.rampDeg * Math.PI) / 180;
      rampGroup.rotation.z = -rad;
      rampGroup.position.set(0, 2.1, 0);
      const box = cloneOrFallback('crate', () => new THREE.BoxGeometry(0.9, 0.9, 0.9), 0xf59e0b);
      box.position.set(-3.1, 0.62, 0);
      const fArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-3.1, 0.62, 0.7), 1.0, 0xef4444, 0.22, 0.15);
      const nArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-3.1, 0.62, 0), 1.0, 0x38bdf8, 0.22, 0.15);
      rampGroup.add(ramp, box, fArrow, nArrow);
      stageGroup.add(rampGroup);
      refs = { box, fArrow, nArrow };
      sim = { s: -3.1, v: 0, a: 0 };
      camera.position.set(0, 3.8, 10.5);
      controls.target.set(0, 2.0, 0);
    } else if (activeExp === 'pendulum') {
      const frame = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.35 });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), postMat);
      topBar.position.y = 4.6;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.6, 0.14), postMat);
      legL.position.set(-1.2, 2.3, 0);
      const legR = legL.clone();
      legR.position.x = 1.2;
      frame.add(topBar, legL, legR);
      const pivot = new THREE.Group();
      pivot.position.set(0, 4.55, 0);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      rod.position.y = -0.5;
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 20), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.55, roughness: 0.25 }));
      bob.position.y = -1;
      pivot.add(rod, bob);
      stageGroup.add(frame, pivot);
      refs = { pivot, rod, bob };
      const rad = (params.pendDeg * Math.PI) / 180;
      sim = { theta: rad, omega: 0, alpha: 0 };
      camera.position.set(0, 3.2, 8.2);
      controls.target.set(0, 2.7, 0);
    }
    emitTelemetry(0, 0, 0, true);
  }

  function syncActiveAssets() {
    buildExperiment();
  }

  function emitTelemetry(pos = 0, vel = 0, acc = 0, forceImmediate = false) {
    if (!onTelemetry) return;
    if (!forceImmediate && telemetryAccum < 0.08) return;
    telemetryAccum = 0;

    let rows = [];
    if (activeExp === 'universal-gravity') {
      const gRes = computeUniversalGravity(params.m1, params.m2, params.dist);
      rows = [
        ['Mass 1 / Mass 2', `${params.m1} kg / ${params.m2} kg`],
        ['Distance r', `${params.dist.toFixed(2)} m`],
        ['Gravitational Force F', `${gRes.forceN.toExponential(3)} N`],
      ];
    } else if (activeExp === 'planet-gravity') {
      const w = computeWeightOnPlanet(params.massKg, params.planetId);
      rows = [
        ['Body', `${w.body.name} (g = ${w.g.toFixed(2)} m/s²)`],
        ['Constant Mass', `${w.massKg.toFixed(1)} kg`],
        ['Weight W = mg', `${w.weightN.toFixed(2)} N`],
      ];
    } else if (activeExp === 'newton-1') {
      rows = [
        ['Position x', `${sim.x.toFixed(2)} m`],
        ['Velocity v', `${sim.vx.toFixed(2)} m/s`],
        ['Friction', params.frictionOn ? 'Enabled' : 'Zero (Ideal Coast)'],
      ];
    } else if (activeExp === 'newton-2') {
      const r = computeSecondLaw(params.forceN, params.mass2);
      rows = [
        ['Force / Mass', `${r.forceN} N / ${r.massKg} kg`],
        ['Acceleration a = F/m', `${r.accel.toFixed(2)} m/s²`],
        ['Speed v', `${sim.vx.toFixed(2)} m/s`],
      ];
    } else if (activeExp === 'newton-3') {
      const r = computeThirdLaw(params.forceN, params.mass3A, params.mass3B);
      rows = [
        ['Force on Body A', `${r.forceOnAN.toFixed(1)} N (a = ${r.accelA.toFixed(2)} m/s²)`],
        ['Force on Body B', `+${r.forceOnBN.toFixed(1)} N (a = +${r.accelB.toFixed(2)} m/s²)`],
        ['Pair Check', 'Equal & opposite on DIFFERENT bodies'],
      ];
    } else if (activeExp === 'free-fall') {
      rows = [
        ['Vacuum Apple y / v', `${sim.vac.y.toFixed(2)} m · ${sim.vac.vy.toFixed(2)} m/s`],
        ['Air-Drag Ball y / v', `${sim.drag.y.toFixed(2)} m · ${sim.drag.vy.toFixed(2)} m/s`],
        ['Time t', `${simTime.toFixed(2)} s`],
      ];
    } else if (activeExp === 'projectile') {
      const ideal = computeIdealProjectileMetrics({ v0: params.v0, angleDeg: params.angleDeg, h0: 0.4 });
      rows = [
        ['Position (x, y)', `${sim.x.toFixed(2)} m, ${sim.y.toFixed(2)} m`],
        ['Velocity (vₓ, vᵧ)', `${sim.vx.toFixed(2)}, ${sim.vy.toFixed(2)} m/s`],
        [params.useDrag ? 'Drag Note' : 'Ideal Range / Max H', params.useDrag ? 'RK4 quadratic drag active' : `${ideal.range.toFixed(1)} m / ${ideal.maxHeight.toFixed(1)} m`],
      ];
    } else if (activeExp === 'orbit') {
      const info = computeRealOrbitInfo(params.orbitAltKm);
      const eTrue = Math.max(0, (1 + params.orbitEcc * 0.22) ** 2 - 1);
      rows = [
        ['Orbit Shape (e ≈)', eTrue > 0.02 ? `Elliptical (${eTrue.toFixed(2)})` : 'Circular (0.00)'],
        [`Speed at ${Math.round(params.orbitAltKm)} km`, `${info.vCircularKmS.toFixed(2)} km/s`],
        ['Period / Escape v', `${info.periodMin.toFixed(1)} min · ${info.vEscapeKmS.toFixed(2)} km/s`],
      ];
    } else if (activeExp === 'friction') {
      const surf = FRICTION_SURFACES.find((s) => s.id === params.surfaceId) || FRICTION_SURFACES[2];
      const inc = computeInclinedPlane({ massKg: 5, angleDeg: params.rampDeg, muS: surf.muS, muK: surf.muK });
      rows = [
        ['Surface', `${surf.name} (μₛ=${surf.muS}, μₖ=${surf.muK})`],
        ['mg sin θ / Normal N', `${inc.fGravityParallel.toFixed(1)} N / ${inc.normalForce.toFixed(1)} N`],
        ['State / Accel', inc.isStatic ? 'Static (No Slide)' : `Sliding · ${inc.accel.toFixed(2)} m/s²`],
      ];
    } else if (activeExp === 'pendulum') {
      const tSmall = computeSmallAnglePeriod(params.pendLen, 9.80665);
      rows = [
        ['Angle θ', `${((sim.theta * 180) / Math.PI).toFixed(1)}°`],
        ['Angular Vel ω', `${sim.omega.toFixed(2)} rad/s`],
        ['Small-angle T = 2π√(L/g)', `${tSmall.toFixed(2)} s`],
      ];
    }

    onTelemetry({ t: simTime, pos, vel, acc, rows });
  }

  function stepPhysics(dt) {
    simTime += dt;
    let gPos = 0;
    let gVel = 0;
    let gAcc = 0;

    if (activeExp === 'universal-gravity') {
      const half = params.dist * 0.5;
      refs.sphereA.position.set(-half, 1.5, 0);
      refs.sphereB.position.set(half, 1.5, 0);
      refs.fieldRingA.position.set(-half, 1.5, 0);
      refs.fieldRingB.position.set(half, 1.5, 0);
      const scaleA = 0.75 + Math.log10(Math.max(10, params.m1)) * 0.14;
      const scaleB = 0.65 + Math.log10(Math.max(10, params.m2)) * 0.14;
      refs.sphereA.scale.setScalar(scaleA);
      refs.sphereB.scale.setScalar(scaleB);
      const res = computeUniversalGravity(params.m1, params.m2, params.dist);
      const arrowLen = Math.max(0.5, Math.min(2.6, 0.5 + Math.log10(Math.max(1e-10, res.forceN * 1e7)) * 0.45));
      refs.arrowAB.position.set(-half, 1.5, 0);
      refs.arrowAB.setLength(arrowLen);
      refs.arrowBA.position.set(half, 1.5, 0);
      refs.arrowBA.setLength(arrowLen);
      gPos = params.dist;
      gAcc = res.forceN * 1e5;
    } else if (activeExp === 'planet-gravity') {
      const body = PLANET_GRAVITY.find((p) => p.id === params.planetId) || PLANET_GRAVITY[0];
      refs.globe.rotation.y += dt * 0.25;
      sim.vy -= body.g * dt * 0.22;
      sim.y += sim.vy * dt;
      if (sim.y <= 0.42) {
        sim.y = 4.5;
        sim.vy = 0;
      }
      refs.apple.position.y = sim.y;
      const wLen = Math.max(0.5, Math.min(2.8, (params.massKg * body.g) / 100));
      refs.weightArrow.position.set(2.4, sim.y - 0.15, 0);
      refs.weightArrow.setLength(wLen);
      gPos = sim.y;
      gVel = sim.vy;
      gAcc = -body.g;
    } else if (activeExp === 'newton-1') {
      const drag = params.frictionOn ? 0.55 : 0;
      sim.ax = -drag * sim.vx;
      sim.vx += sim.ax * dt;
      sim.x += sim.vx * dt;
      if (sim.x > 5.2) sim.x = -5.2;
      if (sim.x < -5.2) sim.x = 5.2;
      refs.box.position.x = sim.x;
      refs.vArrow.position.set(sim.x, 1.35, 0);
      refs.vArrow.setDirection(new THREE.Vector3(sim.vx >= 0 ? 1 : -1, 0, 0));
      refs.vArrow.setLength(Math.max(0.35, Math.abs(sim.vx) * 0.65));
      gPos = sim.x;
      gVel = sim.vx;
      gAcc = sim.ax;
    } else if (activeExp === 'newton-2') {
      const r = computeSecondLaw(params.forceN, params.mass2);
      sim.ax = r.accel * 0.45;
      sim.vx += sim.ax * dt;
      sim.x += sim.vx * dt;
      if (sim.x > 5.8) {
        sim.x = -5.8;
        sim.vx = 0;
      }
      refs.box.position.x = sim.x;
      refs.fArrow.position.set(sim.x, 1.4, 0);
      refs.fArrow.setLength(Math.max(0.45, Math.min(2.8, Math.abs(params.forceN) / 16)));
      gPos = sim.x;
      gVel = sim.vx;
      gAcc = r.accel;
    } else if (activeExp === 'newton-3') {
      const r = computeThirdLaw(params.forceN, params.mass3A, params.mass3B);
      if (sim.phase < 0.7) {
        sim.vA += r.accelA * dt * 0.16;
        sim.vB += r.accelB * dt * 0.16;
        sim.phase += dt;
      }
      sim.xA += sim.vA * dt;
      sim.xB += sim.vB * dt;
      if (Math.abs(sim.xA) > 4.8 || Math.abs(sim.xB) > 4.8) {
        sim.xA = -0.6;
        sim.xB = 0.6;
        sim.vA = 0;
        sim.vB = 0;
        sim.phase = 0;
      }
      refs.boxA.position.x = sim.xA;
      refs.boxB.position.x = sim.xB;
      const pushing = sim.phase < 0.7;
      const arrowLen3 = Math.max(0.45, Math.min(2.6, Math.abs(params.forceN) / 16));
      refs.actArrow.visible = pushing;
      refs.reactArrow.visible = pushing;
      refs.actArrow.position.set(sim.xB, 1.35, 0);
      refs.actArrow.setLength(arrowLen3);
      refs.reactArrow.position.set(sim.xA, 1.35, 0);
      refs.reactArrow.setLength(arrowLen3);
      gPos = sim.xB - sim.xA;
      gVel = sim.vB;
      gAcc = pushing ? r.accelB : 0;
    } else if (activeExp === 'free-fall') {
      if (!sim.vac.landed) {
        sim.vac = stepFreeFallRK4(sim.vac, dt, { g: 9.80665, massKg: 0.18, useDrag: false });
      }
      if (!sim.drag.landed) {
        sim.drag = stepFreeFallRK4(sim.drag, dt, { g: 9.80665, massKg: 0.145, dragCoeff: 1.15, areaM2: 0.045, useDrag: params.useDrag });
      }
      const scaleY = 5.4 / Math.max(1, params.dropHeight);
      refs.appleVac.position.set(-1.1, 0.35 + sim.vac.y * scaleY, 0);
      refs.ballDrag.position.set(1.1, 0.35 + sim.drag.y * scaleY, 0);
      gPos = sim.vac.y;
      gVel = sim.vac.vy;
      gAcc = sim.vac.ay;
    } else if (activeExp === 'projectile') {
      if (!sim.landed) {
        sim = stepProjectileRK4(sim, dt, { g: 9.80665, useDrag: params.useDrag, dragCoeff: 0.65, areaM2: 0.012 });
        const px = -5 + sim.x * 0.55;
        const py = 0.3 + sim.y * 0.55;
        refs.ball.position.set(px, py, 0);
        pushTrail(refs.trail, px, py, 0);
        refs.vxArrow.position.set(px, py, 0);
        refs.vxArrow.setLength(Math.max(0.2, Math.abs(sim.vx) * 0.08));
        refs.vyArrow.position.set(px, py, 0);
        refs.vyArrow.setDirection(new THREE.Vector3(0, sim.vy >= 0 ? 1 : -1, 0));
        refs.vyArrow.setLength(Math.max(0.2, Math.abs(sim.vy) * 0.08));
        refs.gArrow.position.set(px, py, 0);
      }
      gPos = sim.y;
      gVel = Math.hypot(sim.vx, sim.vy);
      gAcc = sim.ay;
    } else if (activeExp === 'orbit') {
      sim = stepOrbitVerlet(sim, dt * 0.9, 18);
      refs.earth.rotation.y += dt * 0.2;
      refs.sat.position.set(sim.x, 0, sim.y);
      pushTrail(refs.trail, sim.x, 0, sim.y);
      const toCenter = new THREE.Vector3(-sim.x, 0, -sim.y).normalize();
      refs.gArrow.position.set(sim.x, 0, sim.y);
      refs.gArrow.setDirection(toCenter);
      const vDir = new THREE.Vector3(sim.vx, 0, sim.vy).normalize();
      refs.vArrow.position.set(sim.x, 0, sim.y);
      refs.vArrow.setDirection(vDir);
      gPos = sim.radius;
      gVel = sim.speed;
      gAcc = Math.hypot(sim.ax, sim.ay);
    } else if (activeExp === 'friction') {
      const surf = FRICTION_SURFACES.find((s) => s.id === params.surfaceId) || FRICTION_SURFACES[2];
      const inc = computeInclinedPlane({ massKg: 5, angleDeg: params.rampDeg, muS: surf.muS, muK: surf.muK });
      if (!inc.isStatic) {
        sim.a = inc.accel;
        sim.v += sim.a * dt * 0.55;
        sim.s += sim.v * dt;
        if (sim.s > 3.2) {
          sim.s = -3.1;
          sim.v = 0;
        }
      } else {
        sim.a = 0;
        sim.v = 0;
      }
      refs.box.position.x = sim.s;
      refs.fArrow.position.set(sim.s, 0.62, 0.65);
      refs.fArrow.setLength(Math.max(0.3, Math.abs(inc.frictionForce) / 30));
      refs.nArrow.position.set(sim.s, 0.62, 0);
      refs.nArrow.setLength(Math.max(0.4, inc.normalForce / 40));
      gPos = sim.s;
      gVel = sim.v;
      gAcc = inc.accel;
    } else if (activeExp === 'pendulum') {
      sim = stepPendulumRK4(sim, dt, { lengthM: params.pendLen, g: 9.80665, damping: params.pendDamp });
      const visualLen = Math.min(3.8, params.pendLen * 1.15);
      refs.rod.scale.y = visualLen;
      refs.rod.position.y = -visualLen * 0.5;
      refs.bob.position.y = -visualLen;
      refs.pivot.rotation.z = sim.theta;
      gPos = (sim.theta * 180) / Math.PI;
      gVel = sim.omega;
      gAcc = sim.alpha;
    }

    telemetryAccum += dt;
    emitTelemetry(gPos, gVel, gAcc, false);
  }

  function isFrozen() {
    return paused || (prefersReduced && !userMotionOverride);
  }

  function animate(ts) {
    if (disposed) return;
    rafId = window.requestAnimationFrame(animate);
    if (document.hidden) {
      lastTs = ts;
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.04, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!isFrozen()) {
      stepPhysics(dt * speed);
    }
    controls.update();
    renderer.render(scene, camera);
  }

  const onResize = () => {
    width = container.clientWidth || window.innerWidth;
    height = container.clientHeight || window.innerHeight;
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };
  window.addEventListener('resize', onResize);

  const REBUILD_KEYS = new Set(['planetId', 'surfaceId', 'rampDeg', 'orbitEcc', 'dropHeight', 'useDrag', 'v0', 'angleDeg', 'pendDeg']);

  buildExperiment();
  stepPhysics(0);
  rafId = window.requestAnimationFrame(animate);

  return {
    setExperiment(id) {
      activeExp = id;
      buildExperiment();
      stepPhysics(0);
    },
    setParams(patch) {
      params = { ...params, ...patch };
      const needsRebuild = Object.keys(patch).some((k) => REBUILD_KEYS.has(k));
      if (needsRebuild) {
        buildExperiment();
      }
      stepPhysics(0);
    },
    applyImpulse(dv = 2.0) {
      if (activeExp === 'newton-1') {
        sim.vx += dv;
        userMotionOverride = true;
        paused = false;
        if (onPauseChange) onPauseChange(false);
      }
    },
    setPaused(flag) {
      paused = Boolean(flag);
      if (!paused) userMotionOverride = true;
    },
    isPaused() {
      return isFrozen();
    },
    setSpeed(v) {
      speed = Math.max(0.25, Math.min(3, Number(v) || 1));
    },
    stepOnce() {
      stepPhysics(0.04);
    },
    reset() {
      buildExperiment();
      stepPhysics(0);
    },
    dispose() {
      disposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      Object.values(prototypes).forEach((p) => { if (p) disposeObject(p); });
      Object.values(planetTexCache).forEach((t) => t.dispose());
      disposeObject(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    },
  };
}
