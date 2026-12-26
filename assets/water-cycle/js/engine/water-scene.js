/* ScienceXplor — Three.js 3D Floating Cutaway Water Cycle Diorama */
import * as THREE from '../../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../../vendor/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from '../../../vendor/three/addons/loaders/GLTFLoader.js';

const MODEL_BASE = '../assets/water-cycle/models/';
const SUN_TEX_PATH = '../assets/solar-system/textures/sun.webp';

const DEFAULT_CAMERA = {
  pos: new THREE.Vector3(-0.6, 5.1, 22.8),
  target: new THREE.Vector3(0.0, 1.85, 0.0),
};

const DISPOSAL_MAP_KEYS = [
  'map', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap',
  'emissiveMap', 'aoMap', 'bumpMap', 'displacementMap', 'envMap', 'lightMap',
];

function collectAndDispose(root) {
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geos.add(obj.geometry);
    if (obj.material) {
      (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => {
        mats.add(m);
        DISPOSAL_MAP_KEYS.forEach((k) => {
          if (m[k]) texs.add(m[k]);
        });
      });
    }
  });
  texs.forEach((t) => t.dispose());
  mats.forEach((m) => m.dispose());
  geos.forEach((g) => g.dispose());
}

/** Repaint glowing red/orange magma pixels on map/emissiveMap into natural slate bedrock. */
function repaintMagmaTexture(srcTex, cache, originalsToDispose) {
  if (!srcTex || !srcTex.image) return { tex: srcTex, hadMagma: false };
  if (cache.has(srcTex.uuid)) return cache.get(srcTex.uuid);

  const img = srcTex.image;
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) return { tex: srcTex, hadMagma: false };

  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { tex: srcTex, hadMagma: false };
    ctx.drawImage(img, 0, 0, width, height);
    const frame = ctx.getImageData(0, 0, width, height);
    const px = frame.data;
    let changed = 0;

    for (let i = 0; i < px.length; i += 4) {
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      // Detect red, orange, and glowing yellow-lava hues typical of magma underside bands
      const isLava =
        (r > 80 && r > g * 1.28 && r > b * 1.85 && b < 130 && !(r > 190 && g > 165)) ||
        (r > 48 && r < 115 && g < 36 && b < 32 && r > b * 1.45);
      if (isLava) {
        const lum = (r * 0.25 + g * 0.5 + b * 0.25) / 255;
        px[i] = Math.round(52 + lum * 36);
        px[i + 1] = Math.round(62 + lum * 38);
        px[i + 2] = Math.round(74 + lum * 36);
        changed += 1;
      }
    }

    if (changed > 80) {
      ctx.putImageData(frame, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = srcTex.colorSpace;
      tex.flipY = srcTex.flipY;
      tex.wrapS = srcTex.wrapS;
      tex.wrapT = srcTex.wrapT;
      tex.minFilter = srcTex.minFilter;
      tex.magFilter = srcTex.magFilter;
      tex.anisotropy = srcTex.anisotropy;
      tex.offset.copy(srcTex.offset);
      tex.repeat.copy(srcTex.repeat);
      tex.rotation = srcTex.rotation;
      tex.needsUpdate = true;
      originalsToDispose.add(srcTex);
      const result = { tex, hadMagma: true };
      cache.set(srcTex.uuid, result);
      return result;
    }
  } catch {
    // Graceful fallback if image canvas readback fails
  }

  const unchanged = { tex: srcTex, hadMagma: false };
  cache.set(srcTex.uuid, unchanged);
  return unchanged;
}

function createFresnelCorona() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#ffd369') },
      uPower: { value: 2.3 },
      uIntensity: { value: 0.92 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        // BackSide faces point away from the camera, so negate vNormal
        float ndv = max(dot(-vNormal, vViewDir), 0.0);
        float glow = pow(ndv, uPower) * uIntensity;
        gl_FragColor = vec4(uColor, clamp(glow, 0.0, 0.78));
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function createSunRayShader(baseAlpha) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#ffe89a') },
      uOpacity: { value: baseAlpha },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float alpha = edge * vertical * uOpacity;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.28));
      }
    `,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function createSoftParticleTexture(inner, outer) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, outer);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createWaterCycleScene({
  container,
  labelsLayer,
  stages,
  onSelectStage,
  onReady,
  onProgress,
  onFallback,
  onFatalError,
}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
  } catch {
    if (onFallback) onFallback('WebGL is unavailable in this browser. Switching to the interactive 2D diagram.');
    return null;
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const initW = Math.max(1, container.clientWidth);
  const initH = Math.max(1, container.clientHeight);
  const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 180);
  camera.position.copy(DEFAULT_CAMERA.pos);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(initW, initH);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.target.copy(DEFAULT_CAMERA.target);
  controls.minDistance = 6.5;
  controls.maxDistance = 32;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.minPolarAngle = 0.12;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x5c6d56, 1.32));
  const keySunLight = new THREE.DirectionalLight(0xfff1cc, 2.3);
  keySunLight.position.set(-10, 12, 8);
  scene.add(keySunLight);
  const rimLight = new THREE.DirectionalLight(0xa3d8f5, 0.72);
  rimLight.position.set(11, 5, -9);
  scene.add(rimLight);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const groups = {
    diorama: new THREE.Group(),
    sun: new THREE.Group(),
    rays: new THREE.Group(),
    clouds: new THREE.Group(),
    flora: new THREE.Group(),
    snow: new THREE.Group(),
    vapor: new THREE.Group(),
    transpiration: new THREE.Group(),
    rain: new THREE.Group(),
    runoff: new THREE.Group(),
    aquifer: new THREE.Group(),
    arrows: new THREE.Group(),
  };
  Object.values(groups).forEach((g) => worldGroup.add(g));

  // State
  let disposed = false;
  let active = true;
  let paused = reducedMotion;
  let speed = 1;
  let activeStageId = null;
  let simTime = 0;
  let hiddenPaused = false;
  let rafId = 0;
  let lastFrame = performance.now();
  let contextLost = false;
  let readyFired = false;

  const weather = {
    tempC: 28,
    humidity: 68,
    windMs: 4.5,
  };

  const layers = {
    labels: true,
    rays: true,
    arrows: true,
  };

  const camGoal = {
    active: false,
    pos: DEFAULT_CAMERA.pos.clone(),
    target: DEFAULT_CAMERA.target.clone(),
  };

  const tmpV = new THREE.Vector3();

  const mixers = [];
  const cloudDriftItems = [];
  const sunRayMeshes = [];
  const labelEls = new Map();
  let vaporData = null;
  let transpData = null;
  let rainData = null;
  let infilData = null;
  const runoffBeads = [];
  let runoffMat = null;
  const aquiferBeads = [];
  let mainSunMesh = null;
  let bakedSunBone = null;
  const terrainTargets = [];
  const texRepaintCache = new Map();
  const replacedOrigTextures = new Set();

  // ── Sun (Solar System Scope CC BY 4.0 texture) + Fresnel corona + soft volumetric rays ──
  const texLoader = new THREE.TextureLoader();
  const sunGroupPos = new THREE.Vector3(-7.4, 4.95, -0.8);
  groups.sun.position.copy(sunGroupPos);

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe48e });
  texLoader.load(
    SUN_TEX_PATH,
    (tex) => {
      if (disposed) { tex.dispose(); return; }
      tex.colorSpace = THREE.SRGBColorSpace;
      sunMat.map = tex;
      sunMat.color.setHex(0xffffff);
      sunMat.needsUpdate = true;
    },
    undefined,
    (err) => {
      console.warn('Water Cycle: sun texture failed to load', err);
    }
  );
  mainSunMesh = new THREE.Mesh(new THREE.SphereGeometry(0.95, 36, 28), sunMat);
  groups.sun.add(mainSunMesh);

  const coronaMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 32, 24),
    createFresnelCorona()
  );
  groups.sun.add(coronaMesh);

  const rayConfigs = [
    { offset: [0.35, -2.55, 0.3], tiltZ: -0.26, rTop: 0.38, rBot: 1.0, h: 5.1, alpha: 0.19 },
    { offset: [1.25, -2.65, 0.45], tiltZ: -0.37, rTop: 0.32, rBot: 1.15, h: 5.4, alpha: 0.15 },
    { offset: [2.1, -2.5, 0.1], tiltZ: -0.49, rTop: 0.28, rBot: 1.0, h: 5.7, alpha: 0.12 },
  ];
  rayConfigs.forEach((cfg, idx) => {
    const geom = new THREE.CylinderGeometry(cfg.rTop, cfg.rBot, cfg.h, 20, 1, true);
    const mat = createSunRayShader(cfg.alpha);
    const m = new THREE.Mesh(geom, mat);
    m.position.set(sunGroupPos.x + cfg.offset[0], sunGroupPos.y + cfg.offset[1], sunGroupPos.z + cfg.offset[2]);
    m.rotation.z = cfg.tiltZ;
    groups.rays.add(m);
    sunRayMeshes.push({ mesh: m, baseOpacity: cfg.alpha, phase: idx * 1.4 });
  });

  // ── Sleek outer hydrologic cycle arc arrows ──
  function buildCycleArc(points, colorHex) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 64, 0.028, 8, false),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      })
    );
    groups.arrows.add(tube);
    const endPt = curve.getPoint(1);
    const tangent = curve.getTangent(1).normalize();
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.38, 12),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 })
    );
    cone.position.copy(endPt);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    groups.arrows.add(cone);
  }
  buildCycleArc(
    [
      new THREE.Vector3(-5.6, 3.1, -1.2),
      new THREE.Vector3(-3.0, 5.55, -1.2),
      new THREE.Vector3(1.1, 6.2, -1.2),
      new THREE.Vector3(4.8, 4.95, -1.2),
    ],
    0xfff7dc
  );
  buildCycleArc(
    [
      new THREE.Vector3(4.9, -1.8, 2.5),
      new THREE.Vector3(1.5, -2.55, 2.5),
      new THREE.Vector3(-2.5, -2.55, 2.5),
      new THREE.Vector3(-5.6, -1.75, 2.5),
    ],
    0x67e8f9
  );

  // ── Soft particle textures ──
  const softMistTex = createSoftParticleTexture('rgba(248,252,255,0.86)', 'rgba(186,230,253,0.34)');
  const softTranspTex = createSoftParticleTexture('rgba(209,250,229,0.82)', 'rgba(110,231,183,0.3)');
  const softCyanTex = createSoftParticleTexture('rgba(165,243,252,0.92)', 'rgba(34,211,238,0.42)');

  function buildEvaporation() {
    const count = 82;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      seeds[i * 4] = -6.5 + Math.random() * 3.5;
      seeds[i * 4 + 1] = -1.6 + Math.random() * 3.2;
      seeds[i * 4 + 2] = Math.random();
      seeds[i * 4 + 3] = 0.65 + Math.random() * 0.7;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: softMistTex,
      size: 0.64,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    groups.vapor.add(pts);

    const ribbons = [];
    for (let r = 0; r < 3; r += 1) {
      const bx = -5.85 + r * 1.1;
      const bz = -0.65 + r * 0.55;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.25, bz),
        new THREE.Vector3(bx - 0.3, 1.4, bz + 0.12),
        new THREE.Vector3(bx + 0.55, 2.6, bz - 0.08),
        new THREE.Vector3(bx + 1.45, 3.85, bz - 0.18),
      ]);
      const rm = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.06, 8, false),
        new THREE.MeshBasicMaterial({
          color: 0xeef8ff,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        })
      );
      groups.vapor.add(rm);
      ribbons.push({ mesh: rm, phase: r * 2.1 });
    }
    vaporData = { pts, geo, mat, seeds, count, ribbons };
  }

  function buildTranspiration() {
    const count = 44;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      seeds[i * 4] = -1.6 + Math.random() * 2.9;
      seeds[i * 4 + 1] = -0.7 + Math.random() * 2.4;
      seeds[i * 4 + 2] = Math.random();
      seeds[i * 4 + 3] = 0.7 + Math.random() * 0.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: softTranspTex,
      size: 0.44,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    groups.transpiration.add(new THREE.Points(geo, mat));
    transpData = { geo, mat, seeds, count };
  }

  function buildRainCurtain() {
    const count = 150;
    const positions = new Float32Array(count * 6);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      seeds[i * 4] = -0.5 + Math.random() * 4.4;
      seeds[i * 4 + 1] = -1.4 + Math.random() * 2.8;
      seeds[i * 4 + 2] = Math.random();
      seeds[i * 4 + 3] = 0.8 + Math.random() * 0.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    groups.rain.add(new THREE.LineSegments(geo, mat));
    rainData = { geo, mat, seeds, count };
  }

  function buildRunoffPulses() {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.9, 2.35, -0.55),
      new THREE.Vector3(3.6, 1.35, -0.15),
      new THREE.Vector3(2.1, 0.7, 0.25),
      new THREE.Vector3(0.7, 0.28, -0.15),
      new THREE.Vector3(-1.1, 0.14, 0.25),
      new THREE.Vector3(-2.7, 0.08, 0.05),
      new THREE.Vector3(-3.8, 0.03, -0.05),
    ]);
    runoffMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.84,
    });
    const beadGeo = new THREE.SphereGeometry(0.095, 10, 8);
    for (let i = 0; i < 14; i += 1) {
      const m = new THREE.Mesh(beadGeo, runoffMat);
      groups.runoff.add(m);
      runoffBeads.push({ mesh: m, curve, t: i / 14 });
    }
  }

  function buildAquiferAndInfiltration() {
    const aquiferCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.55, -0.56, 2.55),
      new THREE.Vector3(2.8, -1.04, 2.58),
      new THREE.Vector3(0.65, -1.16, 2.58),
      new THREE.Vector3(-1.55, -1.04, 2.58),
      new THREE.Vector3(-3.7, -0.82, 2.55),
      new THREE.Vector3(-5.5, -0.72, 2.48),
    ]);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    groups.aquifer.add(new THREE.Mesh(new THREE.TubeGeometry(aquiferCurve, 64, 0.075, 8, false), tubeMat));

    const beadGeo = new THREE.SphereGeometry(0.115, 10, 8);
    const beadMat = new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.92,
    });
    for (let i = 0; i < 12; i += 1) {
      const m = new THREE.Mesh(beadGeo, beadMat);
      groups.aquifer.add(m);
      aquiferBeads.push({ mesh: m, curve: aquiferCurve, t: i / 12 });
    }

    const count = 34;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      seeds[i * 3] = -1.6 + Math.random() * 5.6;
      seeds[i * 3 + 1] = Math.random();
      seeds[i * 3 + 2] = 0.55 + Math.random() * 0.65;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: softCyanTex,
      size: 0.28,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    groups.aquifer.add(new THREE.Points(geo, mat));
    infilData = { geo, mat, tubeMat, beadMat, seeds, count };
  }

  buildEvaporation();
  buildTranspiration();
  buildRainCurtain();
  buildRunoffPulses();
  buildAquiferAndInfiltration();

  // ── Clickable 3D stage pins ──
  stages.forEach((stage) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'scene-pin';
    btn.dataset.stageId = stage.id;
    btn.setAttribute('aria-label', `Inspect ${stage.name}`);
    btn.setAttribute('aria-pressed', 'false');
    const dot = document.createElement('span');
    dot.className = 'scene-pin-dot';
    dot.style.backgroundColor = stage.color;
    const num = document.createElement('span');
    num.className = 'scene-pin-num';
    num.textContent = String(stage.order);
    const text = document.createElement('span');
    text.className = 'scene-pin-text';
    text.textContent = stage.shortLabel;
    btn.append(dot, num, text);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onSelectStage) onSelectStage(stage.id);
    });
    labelsLayer.appendChild(btn);
    labelEls.set(stage.id, { el: btn, stage });
  });

  // ── Load real CC BY 4.0 GLB models ──
  const gltfLoader = new GLTFLoader();
  let loadedCount = 0;
  const totalModels = 5;

  function tickProgress(label) {
    loadedCount += 1;
    if (typeof needsRender !== 'undefined') needsRender = true;
    if (onProgress) onProgress(Math.round((loadedCount / totalModels) * 100), label);
    if (!readyFired && loadedCount >= 1) {
      readyFired = true;
      if (onReady) onReady();
    }
  }

  function loadGLB(file) {
    return new Promise((resolve, reject) => {
      try {
        gltfLoader.load(`${MODEL_BASE}${file}`, resolve, undefined, reject);
      } catch (err) {
        reject(err);
      }
    });
  }

  /** Extract normalized tree/plant prototypes preserving parent transforms. */
  function extractFloraPrototypes(root, kind) {
    const list = [];
    if (!root) return list;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;
      box.setFromObject(obj);
      const sz = box.getSize(new THREE.Vector3());
      const h = sz.y;
      if (h > 0.01 && Math.max(sz.x, sz.z) / h < 3.2) {
        const clone = obj.clone(false);
        clone.matrixAutoUpdate = true;
        obj.matrixWorld.decompose(clone.position, clone.quaternion, clone.scale);
        const wrapper = new THREE.Group();
        wrapper.add(clone);
        const wBox = new THREE.Box3().setFromObject(wrapper);
        const wCenter = wBox.getCenter(new THREE.Vector3());
        clone.position.x -= wCenter.x;
        clone.position.z -= wCenter.z;
        clone.position.y -= wBox.min.y;
        const wSize = wBox.getSize(new THREE.Vector3());
        list.push({ wrapper, h: Math.max(0.01, wSize.y), kind });
      }
    });
    return list;
  }

  function populateTreesAndPlants(treesRoot, plantsRoot) {
    if (!terrainTargets.length) return;
    const protos = [
      ...extractFloraPrototypes(treesRoot, 'tree'),
      ...extractFloraPrototypes(plantsRoot, 'plant'),
    ];
    if (!protos.length) return;

    // Single fast vertex pass across child meshes (avoids 24× SkinnedMesh bone raycasts)
    const samples = [];
    const v = new THREE.Vector3();
    terrainTargets.forEach((target) => {
      target.traverse((mesh) => {
        if (!mesh.isMesh || !mesh.geometry || !mesh.geometry.attributes || !mesh.geometry.attributes.position) return;
        mesh.updateMatrixWorld(true);
        const posAttr = mesh.geometry.attributes.position;
        const step = Math.max(1, Math.floor(posAttr.count / 1400));
        for (let i = 0; i < posAttr.count; i += step) {
          v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
          if (v.x >= -2.25 && v.x <= 2.45 && v.z >= -1.85 && v.z <= 1.85 && v.y >= -1.15 && v.y <= 0.72) {
            samples.push([v.x, v.y, v.z]);
          }
        }
      });
    });

    const spotCoords = [
      [-1.7, 1.1], [-1.1, 1.5], [-0.4, 0.7], [0.25, 1.35], [0.85, 0.9],
      [-1.35, -0.8], [-0.65, -1.2], [0.1, -0.9], [0.75, -1.35], [1.4, 1.0],
      [1.85, -0.95], [1.55, 1.45], [-0.15, 1.72], [2.15, 1.15], [-2.05, -0.15],
      [0.45, -1.6], [1.15, -0.45], [-0.95, 0.25], [2.25, 0.45], [0.05, 0.15],
      [-1.55, 0.55], [0.65, 0.15], [1.25, -1.45], [-0.45, -0.25],
    ];

    spotCoords.forEach(([tx, tz], i) => {
      let bestY = null;
      let bestD2 = Infinity;
      for (let s = 0; s < samples.length; s += 1) {
        const dx = samples[s][0] - tx;
        const dz = samples[s][2] - tz;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestY = samples[s][1];
        }
      }
      if (bestY === null || bestD2 > 0.45) return;
      const p = protos[i % protos.length];
      const inst = p.wrapper.clone(true);
      const targetH = p.kind === 'tree' ? 0.52 + (i % 4) * 0.11 : 0.22 + (i % 3) * 0.06;
      inst.scale.setScalar(targetH / p.h);
      inst.position.set(tx, bestY - 0.03, tz);
      inst.rotation.y = (i * 1.9) % (Math.PI * 2);
      groups.flora.add(inst);
    });
  }

  async function initModels() {
    let treesScene = null;
    let plantsScene = null;

    try {
      const gltf = await loadGLB('water-cycle.glb');
      if (disposed) {
        collectAndDispose(gltf.scene);
        return;
      }
      const root = gltf.scene;
      const rawBox = new THREE.Box3().setFromObject(root);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const scale = 14.5 / Math.max(rawSize.x, rawSize.z);
      root.scale.setScalar(scale);
      root.rotation.y = -Math.PI / 2;
      root.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(root);
      const center = box.getCenter(new THREE.Vector3());
      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= box.min.y + 1.5;

      root.traverse((obj) => {
        if (obj.name && /^Sun\.?39$|^Sun$/i.test(obj.name)) {
          bakedSunBone = obj;
          obj.scale.set(0.0001, 0.0001, 0.0001);
          obj.visible = false;
        }
        if (obj.name && /water_cycle_a/i.test(obj.name)) {
          terrainTargets.push(obj);
        }
        if (obj.isMesh && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) {
              const res = repaintMagmaTexture(m.map, texRepaintCache, replacedOrigTextures);
              if (res.hadMagma) {
                m.map = res.tex;
                m.needsUpdate = true;
              }
            }
            if (m.emissiveMap) {
              const resE = repaintMagmaTexture(m.emissiveMap, texRepaintCache, replacedOrigTextures);
              if (resE.hadMagma) {
                m.emissiveMap = resE.tex;
                // Keep soft cloud/snow luminance while magma pixels are now dark slate
                m.emissiveIntensity = 0.65;
                m.needsUpdate = true;
              }
            }
          });
        }
      });

      // Dispose overwritten original textures now that repainted textures replaced them
      replacedOrigTextures.forEach((t) => t.dispose());
      replacedOrigTextures.clear();

      if (!terrainTargets.length) terrainTargets.push(root);

      groups.diorama.add(root);

      const clip = gltf.animations.find((a) => a.name === 'idle') || gltf.animations[0];
      if (clip) {
        const mixer = new THREE.AnimationMixer(root);
        mixer.clipAction(clip).play();
        mixer.update(0.6);
        if (bakedSunBone) {
          bakedSunBone.scale.set(0.0001, 0.0001, 0.0001);
          bakedSunBone.visible = false;
          bakedSunBone.updateMatrixWorld(true);
        }
        mixers.push({ mixer, root });
      }
      tickProgress('Watershed terrain loaded');
    } catch (err) {
      console.warn('Water Cycle: primary watershed GLB failed', err);
      if (onFatalError) onFatalError('Could not load 3D watershed model — showing interactive 2D diagram.');
      else if (onFallback) onFallback('Could not load 3D watershed model — showing interactive 2D diagram.');
      return;
    }

    const cloudPromise = loadGLB('cloud.glb')
      .then((gltf) => {
        if (disposed) {
          collectAndDispose(gltf.scene);
          return;
        }
        const base = gltf.scene;
        const b = new THREE.Box3().setFromObject(base);
        const s = b.getSize(new THREE.Vector3());
        const unit = 1 / Math.max(s.x, s.y, s.z);
        const placements = [
          { x: -1.4, y: 4.1, z: -0.65, scale: 2.35, spd: 0.16 },
          { x: 1.55, y: 4.35, z: -0.35, scale: 3.1, spd: 0.14 },
          { x: 4.1, y: 3.95, z: 0.15, scale: 2.55, spd: 0.12 },
        ];
        const origMats = new Set();
        base.traverse((o) => {
          if (o.isMesh && o.material) origMats.add(o.material);
        });
        placements.forEach((pl, idx) => {
          const clone = idx === 0 ? base : base.clone(true);
          clone.scale.setScalar(unit * pl.scale);
          clone.position.set(pl.x, pl.y, pl.z);
          clone.rotation.y = idx * 1.1;
          clone.traverse((o) => {
            if (o.isMesh && o.material) {
              o.material = o.material.clone();
              o.material.transparent = true;
              o.material.opacity = 0.88;
              if (o.material.color) o.material.color.setHex(0xeef6fc);
            }
          });
          groups.clouds.add(clone);
          cloudDriftItems.push({ obj: clone, baseX: pl.x, range: 1.65, spd: pl.spd, phase: idx * 1.5 });
        });
        origMats.forEach((m) => m.dispose());
        tickProgress('Volumetric clouds loaded');
      })
      .catch((err) => {
        console.warn('Water Cycle: cloud.glb skipped', err);
        tickProgress('Clouds skipped');
      });

    const snowPromise = loadGLB('snow.glb')
      .then((gltf) => {
        if (disposed) {
          collectAndDispose(gltf.scene);
          return;
        }
        const sRoot = gltf.scene;
        const b = new THREE.Box3().setFromObject(sRoot);
        const sz = b.getSize(new THREE.Vector3());
        const sc = 3.0 / Math.max(sz.x, sz.y, sz.z);
        sRoot.scale.setScalar(sc);
        sRoot.position.set(4.5, 2.75, 0.0);
        sRoot.traverse((o) => {
          if (o.isMesh && o.material) {
            o.material.color.setHex(0xffffff);
            o.material.emissive = new THREE.Color(0xffffff);
            o.material.emissiveIntensity = 0.85;
            o.material.alphaTest = 0.35;
            o.material.depthWrite = false;
            o.material.needsUpdate = true;
          }
        });
        groups.snow.add(sRoot);
        if (gltf.animations && gltf.animations[0]) {
          const m = new THREE.AnimationMixer(sRoot);
          m.clipAction(gltf.animations[0]).play();
          m.update(0.2);
          mixers.push({ mixer: m, root: sRoot });
        }
        tickProgress('Snow animation loaded');
      })
      .catch((err) => {
        console.warn('Water Cycle: snow.glb skipped', err);
        tickProgress('Snow skipped');
      });

    const treesPromise = loadGLB('trees.glb')
      .then((gltf) => {
        if (disposed) {
          collectAndDispose(gltf.scene);
          return;
        }
        treesScene = gltf.scene;
        tickProgress('Forest trees loaded');
      })
      .catch((err) => {
        console.warn('Water Cycle: trees.glb skipped', err);
        tickProgress('Trees skipped');
      });

    const plantsPromise = loadGLB('plants.glb')
      .then((gltf) => {
        if (disposed) {
          collectAndDispose(gltf.scene);
          return;
        }
        plantsScene = gltf.scene;
        tickProgress('Plants loaded');
      })
      .catch((err) => {
        console.warn('Water Cycle: plants.glb skipped', err);
        tickProgress('Plants skipped');
      });

    await Promise.all([cloudPromise, snowPromise, treesPromise, plantsPromise]);
    if (disposed) {
      if (treesScene) collectAndDispose(treesScene);
      if (plantsScene) collectAndDispose(plantsScene);
      return;
    }
    populateTreesAndPlants(treesScene, plantsScene);
    // Dispose any unreferenced geometries/materials from source trees/plants GLBs
    // while keeping resources currently attached to scene in groups.flora.
    const usedGeos = new Set();
    const usedMats = new Set();
    const usedTexs = new Set();
    groups.flora.traverse((o) => {
      if (o.geometry) usedGeos.add(o.geometry);
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          usedMats.add(m);
          DISPOSAL_MAP_KEYS.forEach((k) => { if (m[k]) usedTexs.add(m[k]); });
        });
      }
    });
    [treesScene, plantsScene].forEach((src) => {
      if (!src) return;
      src.traverse((o) => {
        if (o.geometry && !usedGeos.has(o.geometry)) o.geometry.dispose();
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
            if (!usedMats.has(m)) {
              DISPOSAL_MAP_KEYS.forEach((k) => { if (m[k] && !usedTexs.has(m[k])) m[k].dispose(); });
              m.dispose();
            }
          });
        }
      });
    });
  }

  initModels();

  // ── Simulation step ──
  function stepSim(dt) {
    const heatNorm = (weather.tempC - 10) / 35;
    const humNorm = (weather.humidity - 20) / 75;
    const windNorm = weather.windMs / 12;

    const evapRate = (0.35 + heatNorm * 0.95) * (1.15 - humNorm * 0.45) * (0.65 + windNorm * 0.7);
    const precipRate = Math.max(0.1, humNorm * 1.15);
    const focusBoost = (id) => (!activeStageId ? 1.0 : activeStageId === id ? 1.45 : 0.35);

    simTime += dt;

    const mixerDt = dt * (0.55 + precipRate * 0.5);
    mixers.forEach(({ mixer }) => mixer.update(mixerDt));
    // Re-suppress baked Sun bone after animation tick so only our textured Sun shows
    if (bakedSunBone) bakedSunBone.scale.set(0.0001, 0.0001, 0.0001);

    if (mainSunMesh) mainSunMesh.rotation.y += dt * 0.14;
    groups.rays.visible = layers.rays;
    sunRayMeshes.forEach(({ mesh, baseOpacity, phase }) => {
      const pulse = 0.85 + 0.2 * Math.sin(simTime * 1.4 + phase);
      mesh.material.uniforms.uOpacity.value = baseOpacity * (0.6 + heatNorm * 0.65) * pulse * focusBoost('evaporation');
    });

    groups.arrows.visible = layers.arrows;
    groups.arrows.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material.opacity = activeStageId ? 0.2 : 0.6;
      }
    });

    const cloudDark = 1.0 - humNorm * 0.22;
    cloudDriftItems.forEach((item) => {
      const drift = Math.sin(simTime * (item.spd + windNorm * 0.18) + item.phase) * item.range;
      item.obj.position.x = item.baseX + drift;
      item.obj.traverse((o) => {
        if (o.isMesh && o.material && o.material.color) {
          o.material.color.setRGB(cloudDark, cloudDark + 0.02, Math.min(1, cloudDark + 0.04));
          o.material.opacity = Math.min(0.98, (0.56 + humNorm * 0.42) * Math.min(1.12, focusBoost('condensation') + 0.2));
        }
      });
    });

    if (vaporData) {
      const attr = vaporData.geo.attributes.position;
      for (let i = 0; i < vaporData.count; i += 1) {
        const x0 = vaporData.seeds[i * 4];
        const z0 = vaporData.seeds[i * 4 + 1];
        const ph = (vaporData.seeds[i * 4 + 2] + simTime * 0.22 * evapRate * vaporData.seeds[i * 4 + 3]) % 1;
        attr.setXYZ(
          i,
          x0 + ph * (0.8 + windNorm * 1.8) + Math.sin(simTime * 1.6 + i) * 0.2,
          0.35 + ph * 3.75,
          z0 + Math.cos(simTime * 1.2 + i * 0.7) * 0.16
        );
      }
      attr.needsUpdate = true;
      vaporData.mat.opacity = Math.min(0.82, 0.24 + evapRate * 0.32) * focusBoost('evaporation');
      vaporData.ribbons.forEach((r) => {
        r.mesh.material.opacity = Math.min(0.45, 0.12 + evapRate * 0.16) * focusBoost('evaporation');
        r.mesh.position.x = Math.sin(simTime * 0.8 + r.phase) * 0.12;
      });
    }

    if (transpData) {
      const attr = transpData.geo.attributes.position;
      for (let i = 0; i < transpData.count; i += 1) {
        const x0 = transpData.seeds[i * 4];
        const z0 = transpData.seeds[i * 4 + 1];
        const ph = (transpData.seeds[i * 4 + 2] + simTime * 0.19 * evapRate * transpData.seeds[i * 4 + 3]) % 1;
        attr.setXYZ(i, x0 + ph * (0.35 + windNorm * 1.1), 0.45 + ph * 3.25, z0 + Math.sin(simTime + i) * 0.14);
      }
      attr.needsUpdate = true;
      transpData.mat.opacity = Math.min(0.9, 0.3 + evapRate * 0.26) * focusBoost('transpiration');
    }

    if (rainData) {
      const attr = rainData.geo.attributes.position;
      const slant = 0.08 + windNorm * 0.28;
      for (let i = 0; i < rainData.count; i += 1) {
        const x0 = rainData.seeds[i * 4];
        const z0 = rainData.seeds[i * 4 + 1];
        const ph = (rainData.seeds[i * 4 + 2] + simTime * 0.9 * precipRate * rainData.seeds[i * 4 + 3]) % 1;
        const y = 4.2 - ph * 4.05;
        const x = x0 + ph * slant * 2.1;
        attr.setXYZ(i * 2, x, y, z0);
        attr.setXYZ(i * 2 + 1, x - slant * 0.4, y + 0.34, z0);
      }
      attr.needsUpdate = true;
      rainData.mat.opacity = Math.min(0.88, 0.18 + humNorm * 0.5) * focusBoost('precipitation');
    }

    // Gradually fade snow rather than snapping off abruptly
    const snowFade = Math.max(0, Math.min(1, (42 - weather.tempC) / 14));
    groups.snow.visible = snowFade > 0.02;
    groups.snow.scale.setScalar(0.88 + snowFade * 0.14);

    if (runoffMat) {
      runoffMat.opacity = Math.min(1, 0.72 * focusBoost('runoff'));
    }
    const beadScale = activeStageId === 'runoff' ? 1.38 : 0.9;
    runoffBeads.forEach((b) => {
      b.t = (b.t + dt * (0.14 + precipRate * 0.12)) % 1;
      b.curve.getPointAt(b.t, tmpV);
      b.mesh.position.copy(tmpV);
      b.mesh.scale.setScalar(beadScale);
    });

    const aqScale = activeStageId === 'infiltration' ? 1.36 : 0.95;
    aquiferBeads.forEach((b) => {
      b.t = (b.t + dt * (0.085 + precipRate * 0.06)) % 1;
      b.curve.getPointAt(b.t, tmpV);
      b.mesh.position.copy(tmpV);
      b.mesh.scale.setScalar(aqScale);
    });
    if (infilData) {
      const attr = infilData.geo.attributes.position;
      for (let i = 0; i < infilData.count; i += 1) {
        const x0 = infilData.seeds[i * 3];
        const ph = (infilData.seeds[i * 3 + 1] + simTime * 0.25 * precipRate * infilData.seeds[i * 3 + 2]) % 1;
        attr.setXYZ(i, x0, 0.05 - ph * 1.25, 2.58);
      }
      attr.needsUpdate = true;
      infilData.mat.opacity = Math.min(1, 0.65 * focusBoost('infiltration'));
      infilData.tubeMat.opacity = Math.min(0.95, 0.56 * focusBoost('infiltration'));
      infilData.beadMat.opacity = Math.min(1, 0.85 * focusBoost('infiltration'));
    }
  }

  function projectLabels() {
    if (!layers.labels || !active) {
      labelsLayer.classList.add('is-hidden');
      return;
    }
    labelsLayer.classList.remove('is-hidden');
    const w = container.clientWidth;
    const h = container.clientHeight;
    labelEls.forEach(({ el, stage }) => {
      tmpV.set(stage.anchor3D.pos[0], stage.anchor3D.pos[1], stage.anchor3D.pos[2]);
      tmpV.project(camera);
      const visible = tmpV.z > -1 && tmpV.z < 1 && tmpV.x >= -1.04 && tmpV.x <= 1.04 && tmpV.y >= -1.04 && tmpV.y <= 1.04;
      if (!visible) {
        el.classList.add('is-offscreen');
        return;
      }
      el.classList.remove('is-offscreen');
      const sx = (tmpV.x * 0.5 + 0.5) * w;
      const sy = (-tmpV.y * 0.5 + 0.5) * h;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      const isAct = activeStageId === stage.id;
      el.classList.toggle('is-active', isAct);
      el.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
  }

  let needsRender = true;

  function renderOnce(dt = 0.016) {
    if (disposed || contextLost || !active) return;
    if (camGoal.active) {
      const alpha = 1 - Math.exp(-5.5 * Math.max(0.001, dt));
      camera.position.lerp(camGoal.pos, alpha);
      controls.target.lerp(camGoal.target, alpha);
      if (camera.position.distanceTo(camGoal.pos) < 0.04 && controls.target.distanceTo(camGoal.target) < 0.04) {
        camera.position.copy(camGoal.pos);
        controls.target.copy(camGoal.target);
        camGoal.active = false;
      }
      needsRender = true;
    }
    controls.update();
    renderer.render(scene, camera);
    projectLabels();
    needsRender = false;
  }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!active || contextLost) return;
    if (!paused && !hiddenPaused) {
      stepSim(dt * speed);
      renderOnce(dt);
    } else if (camGoal.active || needsRender) {
      renderOnce(dt);
    }
  }

  stepSim(0);
  renderOnce(0.016);
  rafId = requestAnimationFrame(animate);

  const stopCamTween = () => {
    camGoal.active = false;
    needsRender = true;
  };
  const onControlsChange = () => {
    needsRender = true;
  };
  controls.addEventListener('start', stopCamTween);
  controls.addEventListener('change', onControlsChange);

  const onVisibilityChange = () => {
    hiddenPaused = document.hidden;
    lastFrame = performance.now();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const resizeObserver = new ResizeObserver(() => {
    if (disposed || !active) return;
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderOnce(0.016);
  });
  resizeObserver.observe(container);

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
    lastFrame = performance.now();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  function snapToGoal(pos, target) {
    camGoal.pos.copy(pos);
    camGoal.target.copy(target);
    if (reducedMotion) {
      camera.position.copy(pos);
      controls.target.copy(target);
      camGoal.active = false;
    } else {
      camGoal.active = true;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    controls.removeEventListener('start', stopCamTween);
    controls.removeEventListener('change', onControlsChange);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
    mixers.forEach(({ mixer, root }) => {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    });
    mixers.length = 0;
    controls.dispose();
    replacedOrigTextures.forEach((t) => t.dispose());
    replacedOrigTextures.clear();
    collectAndDispose(scene);
    renderer.dispose();
    if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss();
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    labelsLayer.textContent = '';
  }

  return {
    setActive(flag) {
      active = Boolean(flag);
      lastFrame = performance.now();
      if (active) {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderOnce(0.016);
      }
    },
    focusStage(id) {
      activeStageId = id;
      const stage = stages.find((s) => s.id === id);
      if (stage) {
        snapToGoal(new THREE.Vector3(...stage.anchor3D.cam), new THREE.Vector3(...stage.anchor3D.target));
      }
      stepSim(0);
      renderOnce(0.016);
    },
    replayStage(id) {
      activeStageId = id;
      stepSim(0.01);
      this.focusStage(id);
    },
    clearFocus() {
      activeStageId = null;
      snapToGoal(DEFAULT_CAMERA.pos, DEFAULT_CAMERA.target);
      stepSim(0);
      renderOnce(0.016);
    },
    resetView() {
      activeStageId = null;
      snapToGoal(DEFAULT_CAMERA.pos, DEFAULT_CAMERA.target);
      stepSim(0);
      renderOnce(0.016);
    },
    setPaused(flag) {
      paused = Boolean(flag);
      lastFrame = performance.now();
    },
    setSpeed(val) {
      speed = Math.max(0.25, Math.min(3, Number(val) || 1));
    },
    setWeather(next) {
      Object.assign(weather, next);
      stepSim(0);
      renderOnce(0.016);
    },
    setLayer(name, enabled) {
      layers[name] = Boolean(enabled);
      stepSim(0);
      renderOnce(0.016);
    },
    zoom(delta) {
      tmpV.copy(camera.position).sub(controls.target);
      const len = Math.max(6.5, Math.min(32, tmpV.length() * delta));
      tmpV.setLength(len);
      camera.position.copy(controls.target).add(tmpV);
      camGoal.active = false;
      renderOnce(0.016);
    },
    dispose,
  };
}
