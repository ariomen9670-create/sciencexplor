/* ScienceXplor — Lazy-Loaded Real NASA GLB Spacecraft 3D Inspector */
import * as THREE from '../../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../../vendor/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from '../../../vendor/three/addons/loaders/GLTFLoader.js';

const TEXTURE_SLOTS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap',
  'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap',
];

function disposeObjectTree(root) {
  if (!root) return;
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();

  root.traverse((node) => {
    if (node.geometry) geos.add(node.geometry);
    if (node.material) {
      const list = Array.isArray(node.material) ? node.material : [node.material];
      list.forEach((m) => {
        if (!m) return;
        mats.add(m);
        TEXTURE_SLOTS.forEach((slot) => {
          if (m[slot]) texs.add(m[slot]);
        });
      });
    }
  });

  texs.forEach((t) => {
    if (typeof t.dispose === 'function') t.dispose();
  });
  mats.forEach((m) => {
    if (typeof m.dispose === 'function') m.dispose();
  });
  geos.forEach((g) => {
    if (typeof g.dispose === 'function') g.dispose();
  });
}

export function createSpacecraftViewer(container, statusEl) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let currentGroup = null;
  let rafId = null;
  let resizeObserver = null;
  let autoSpin = !prefersReduced;
  let loadToken = 0;
  let contextLost = false;

  const loader = new GLTFLoader();

  function onContextLost(e) {
    e.preventDefault();
    contextLost = true;
    if (statusEl) statusEl.textContent = '3D model viewer paused (WebGL context lost).';
  }

  function onContextRestored() {
    contextLost = false;
  }

  function ensureRenderer() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const w = Math.max(260, container.clientWidth || 340);
    const h = Math.max(200, container.clientHeight || 240);
    renderer.setSize(w, h);
    container.textContent = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, w / h, 0.05, 100);
    camera.position.set(2.4, 1.4, 3.2);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 1.4;
    controls.maxDistance = 8.0;

    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.45));
    const key = new THREE.DirectionalLight(0xfff4df, 2.3);
    key.position.set(4, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rim.position.set(-4, -2, -4);
    scene.add(rim);

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
    }

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden || contextLost) return;
      if (currentGroup && autoSpin) {
        currentGroup.rotation.y += 0.006;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = Math.max(240, container.clientWidth || 340);
    const h = Math.max(200, container.clientHeight || 240);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function clearModel() {
    if (!currentGroup || !scene) return;
    scene.remove(currentGroup);
    disposeObjectTree(currentGroup);
    currentGroup = null;
  }

  function buildProceduralFallback() {
    const g = new THREE.Group();
    const bus = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.5, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.3 })
    );
    const wingGeo = new THREE.BoxGeometry(1.4, 0.04, 0.55);
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.5, roughness: 0.25 });
    const leftWing = new THREE.Mesh(wingGeo, panelMat);
    leftWing.position.x = -1.15;
    const rightWing = new THREE.Mesh(wingGeo, panelMat);
    rightWing.position.x = 1.15;
    const dish = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0xf5a623, metalness: 0.7, roughness: 0.25 })
    );
    dish.rotation.x = Math.PI / 2;
    dish.position.z = 0.35;
    g.add(bus, leftWing, rightWing, dish);
    return g;
  }

  function showFallback(msg) {
    const fallback = buildProceduralFallback();
    currentGroup = fallback;
    scene.add(fallback);
    if (statusEl) statusEl.textContent = msg;
  }

  function loadModel(modelPath, label) {
    ensureRenderer();
    clearModel();
    const myToken = (loadToken += 1);
    if (statusEl) statusEl.textContent = `Loading NASA 3D model: ${label}…`;
    resize();

    try {
      loader.load(
        modelPath,
        (gltf) => {
          if (myToken !== loadToken || !scene) {
            disposeObjectTree(gltf.scene);
            return;
          }
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 2.15 / maxDim;
          root.position.sub(center);

          const wrapper = new THREE.Group();
          wrapper.add(root);
          wrapper.scale.setScalar(scale);
          currentGroup = wrapper;
          scene.add(wrapper);
          camera.position.set(2.3, 1.35, 3.1);
          controls.target.set(0, 0, 0);
          controls.update();
          if (statusEl) statusEl.textContent = 'Drag to rotate 360° · Scroll to zoom · NASA Public Domain GLB';
        },
        undefined,
        () => {
          if (myToken !== loadToken || !scene) return;
          showFallback('Model failed to decode — showing procedural fallback silhouette.');
        }
      );
    } catch (_err) {
      if (myToken === loadToken && scene) {
        showFallback('Model loader unavailable — showing procedural fallback silhouette.');
      }
    }
  }

  return {
    loadModel,
    isAutoSpinning: () => autoSpin,
    setAutoSpin(val) {
      autoSpin = Boolean(val);
    },
    resize,
    dispose() {
      loadToken += 1;
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      clearModel();
      if (controls) controls.dispose();
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.forceContextLoss();
        renderer.dispose();
        if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer = null;
      scene = null;
      camera = null;
      controls = null;
    },
  };
}
