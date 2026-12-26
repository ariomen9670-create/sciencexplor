/* ScienceXplor — Lazy 3D Molecule & Raindrop Viewer (h2o.glb, lw.glb, drop.glb) */
import * as THREE from '../../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../../vendor/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from '../../../vendor/three/addons/loaders/GLTFLoader.js';

export function mountMoleculeViewer(container, modelUrl, onStatus) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    if (onStatus) onStatus('WebGL unavailable for 3D molecule preview.');
    return { dispose() {} };
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const w = Math.max(240, container.clientWidth || 360);
  const h = Math.max(200, container.clientHeight || 240);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 100);
  camera.position.set(0, 0.8, 3.8);

  scene.add(new THREE.HemisphereLight(0xeef8ff, 0x334155, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(4, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x7dd3fc, 0.9);
  fill.position.set(-5, -2, -3);
  scene.add(fill);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 2.0;
  controls.enablePan = false;

  let disposed = false;
  let rafId = 0;
  let hidden = false;
  const loader = new GLTFLoader();

  function disposeResources(root) {
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    root.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material) {
        (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => {
          mats.add(m);
          ['map', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'bumpMap', 'displacementMap', 'envMap', 'lightMap'].forEach((k) => {
            if (m[k]) texs.add(m[k]);
          });
        });
      }
    });
    texs.forEach((t) => t.dispose());
    mats.forEach((m) => m.dispose());
    geos.forEach((g) => g.dispose());
  }

  try {
    if (onStatus) onStatus('Loading real CC BY 4.0 3D model…');
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) {
          disposeResources(gltf.scene);
          return;
        }
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        root.position.sub(center);
        root.scale.setScalar(2.15 / maxDim);
        scene.add(root);
        if (onStatus) onStatus('Drag to rotate · Scroll to zoom');
      },
      undefined,
      () => {
        if (onStatus) onStatus('Could not load 3D model.');
      }
    );
  } catch {
    if (onStatus) onStatus('Could not initialize 3D model loader.');
  }

  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const nw = Math.max(120, container.clientWidth);
    const nh = Math.max(120, container.clientHeight);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });
  resizeObserver.observe(container);

  const onVis = () => { hidden = document.hidden; };
  document.addEventListener('visibilitychange', onVis);

  const animate = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (!hidden) {
      controls.update();
      renderer.render(scene, camera);
    }
  };
  animate();

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      controls.dispose();
      disposeResources(scene);
      renderer.dispose();
      if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    },
  };
}
