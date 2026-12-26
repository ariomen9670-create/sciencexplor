/* ScienceXplor — Interactive 3D Photosynthesis Engine (Three.js 0.172.0)
 *
 * Asset provenance (strictly zero AI-generated models):
 * - Whole Plant view: Real Poly Haven CC0 potted_plant_02_1k.gltf + schematic lab base/cutaway roots
 * - 3D Molecules view: Real NCBI PubChem Public Domain 3D conformers (CIDs 962, 280, 977, 5793)
 * - Leaf Cross-Section & Chloroplast Inside: Clearly disclosed scientific schematic geometry
 *   paired with real Wikimedia Commons CC BY-SA 3.0 vector diagrams in the UI inspector.
 */
import * as THREE from '../../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../../vendor/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from '../../../vendor/three/addons/loaders/GLTFLoader.js';
import { MOLECULES, CPK_COLORS, CPK_RADII } from '../data/molecules.js';
import { PLANT_PARTS, LEAF_LAYERS, CHLOROPLAST_PARTS } from '../data/science-data.js';

function disposeObject(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        Object.keys(m).forEach((k) => {
          const v = m[k];
          if (v && v.isTexture) v.dispose();
        });
        m.dispose();
      });
    }
  });
}

function buildMoleculeMesh(key) {
  const data = MOLECULES[key] || MOLECULES.h2o;
  const group = new THREE.Group();
  const sphereGeo = new THREE.SphereGeometry(1, 24, 18);
  const bondGeo = new THREE.CylinderGeometry(0.065, 0.065, 1, 14);
  const bondMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.3 });

  // Center molecule around its bounding centroid
  const cx = data.atoms.reduce((s, a) => s + a.x, 0) / data.atoms.length;
  const cy = data.atoms.reduce((s, a) => s + a.y, 0) / data.atoms.length;
  const cz = data.atoms.reduce((s, a) => s + a.z, 0) / data.atoms.length;

  const mats = {};
  const pts = data.atoms.map((a) => new THREE.Vector3(a.x - cx, a.y - cy, a.z - cz));
  data.atoms.forEach((a, i) => {
    if (!mats[a.el]) {
      mats[a.el] = new THREE.MeshStandardMaterial({
        color: CPK_COLORS[a.el] ?? 0x64748b,
        roughness: 0.28,
        metalness: a.el === 'C' ? 0.22 : 0.08,
      });
    }
    const m = new THREE.Mesh(sphereGeo, mats[a.el]);
    const r = CPK_RADII[a.el] ?? 0.24;
    m.scale.setScalar(r);
    m.position.copy(pts[i]);
    group.add(m);
  });

  const up = new THREE.Vector3(0, 1, 0);
  data.bonds.forEach((b) => {
    const p1 = pts[b.a];
    const p2 = pts[b.b];
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
    const offsetDir = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).multiplyScalar(0.085);

    if (b.order === 2) {
      [-1, 1].forEach((side) => {
        const cyl = new THREE.Mesh(bondGeo, bondMat);
        cyl.scale.set(0.75, len, 0.75);
        cyl.quaternion.copy(quat);
        cyl.position.copy(mid).addScaledVector(offsetDir, side);
        group.add(cyl);
      });
    } else {
      const cyl = new THREE.Mesh(bondGeo, bondMat);
      cyl.scale.set(1, len, 1);
      cyl.quaternion.copy(quat);
      cyl.position.copy(mid);
      group.add(cyl);
    }
  });

  const scale = key === 'glucose' ? 0.62 : 1.15;
  group.scale.setScalar(scale);
  return group;
}

export function createPhotosynthesisScene({ container, labelsLayer, onSelectItem, onReady, onError }) {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = container.clientWidth || window.innerWidth;
  let height = container.clientHeight || window.innerHeight;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (_err) {
    if (onError) onError('WebGL is unavailable in this browser.');
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e8f4ec');
  scene.fog = new THREE.Fog('#e8f4ec', 14, 34);

  const camera = new THREE.PerspectiveCamera(44, width / Math.max(1, height), 0.1, 80);
  camera.position.set(0.8, 2.5, 6.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 1.5;
  controls.maxDistance = 16;
  controls.target.set(0, 1.0, 0);
  controls.update();

  // Soft sunlit conservatory lighting
  const hemi = new THREE.HemisphereLight(0xfef9e7, 0x2f5a3f, 0.95);
  scene.add(hemi);
  const sunDir = new THREE.DirectionalLight(0xfff4d6, 2.2);
  sunDir.position.set(-4.5, 6.2, 4.0);
  sunDir.castShadow = true;
  sunDir.shadow.mapSize.set(1024, 1024);
  scene.add(sunDir);
  const fillLight = new THREE.DirectionalLight(0xcbe8df, 0.65);
  fillLight.position.set(5, 2.5, -3);
  scene.add(fillLight);

  // State
  let currentView = 'plant'; // 'plant' | 'leaf' | 'chloroplast' | 'molecules'
  let activeMoleculeKey = 'glucose';
  let activeStageId = null;
  let paused = prefersReduced;
  let userMotionOverride = false;
  let showLabels = true;
  let rateFactor = 0.72; // 0..1 from limiting-factor lab
  let disposed = false;
  let rafId = null;
  let lastTs = 0;

  let camGoalPos = null;
  let camGoalTarget = null;

  // View root groups
  const plantGroup = new THREE.Group();
  const leafGroup = new THREE.Group();
  const chloroGroup = new THREE.Group();
  const molGroup = new THREE.Group();
  scene.add(plantGroup, leafGroup, chloroGroup, molGroup);

  // ── 1. WHOLE PLANT VIEW (Real Poly Haven CC0 potted_plant_02_1k.gltf) ──
  const labFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.5, 0.16, 48),
    new THREE.MeshStandardMaterial({ color: 0xd5e5da, roughness: 0.9 })
  );
  labFloor.position.y = -1.18;
  labFloor.receiveShadow = true;
  plantGroup.add(labFloor);

  // Schematic transparent soil cutaway beneath plant pot showing root pathways
  const soilBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 0.92, 0.85, 32, 1, false),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95, transparent: true, opacity: 0.72 })
  );
  soilBase.position.y = -0.68;
  plantGroup.add(soilBase);

  const rootMat = new THREE.MeshStandardMaterial({ color: 0xd7b892, roughness: 0.85 });
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.12, -0.22, Math.sin(ang) * 0.12),
      new THREE.Vector3(Math.cos(ang) * 0.42, -0.56, Math.sin(ang) * 0.42),
      new THREE.Vector3(Math.cos(ang + 0.3) * 0.74, -0.92, Math.sin(ang + 0.3) * 0.74),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.032, 8, false), rootMat);
    plantGroup.add(tube);
  }

  // Sun lamp sphere (left-top)
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  sunOrb.position.set(-2.65, 3.05, 0);
  plantGroup.add(sunOrb);

  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.32, depthWrite: false })
  );
  sunHalo.position.copy(sunOrb.position);
  plantGroup.add(sunHalo);

  // Subtle sunlight beams directed toward plant foliage
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  [0, 0.35, -0.32].forEach((offset) => {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.48, 3.55, 16, 1, true), beamMat);
    beam.position.set(-1.35, 2.25 + offset * 0.3, offset * 0.5);
    beam.rotation.z = Math.PI * 0.33;
    plantGroup.add(beam);
  });

  // Load real Poly Haven CC0 potted_plant_02_1k.gltf
  const loader = new GLTFLoader();
  let plantHero = null;
  loader.load(
    '../assets/photosynthesis/models/potted_plant_02/potted_plant_02_1k.gltf',
    (gltf) => {
      if (disposed) {
        disposeObject(gltf.scene);
        return;
      }
      plantHero = gltf.scene;
      const box = new THREE.Box3().setFromObject(plantHero);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = 2.65 / Math.max(0.001, size.y);
      plantHero.scale.setScalar(scale);
      box.setFromObject(plantHero);
      const center = new THREE.Vector3();
      box.getCenter(center);
      plantHero.position.set(-center.x, -box.min.y - 0.25, -center.z);
      plantHero.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      plantGroup.add(plantHero);
      if (onReady) onReady();
    },
    undefined,
    () => {
      if (onReady) onReady();
    }
  );

  // Plant particles: Photons (gold), H2O xylem uptake (sky blue), CO2 intake (slate/cyan), O2 output (emerald)
  const makeFlowParticles = (count, color, size = 0.065) => {
    const arr = [];
    const geo = new THREE.SphereGeometry(size, 10, 8);
    const mat = new THREE.MeshBasicMaterial({ color });
    const grp = new THREE.Group();
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(geo, mat);
      m.userData = { t: i / count, phase: i * 1.7, lane: (i % 5) - 2 };
      grp.add(m);
      arr.push(m);
    }
    return { grp, arr };
  };

  const photons = makeFlowParticles(14, 0xfbbf24, 0.055);
  const waterUp = makeFlowParticles(14, 0x0ea5e9, 0.052);
  const co2In = makeFlowParticles(12, 0x64748b, 0.055);
  const o2Out = makeFlowParticles(12, 0x10b981, 0.058);
  plantGroup.add(photons.grp, waterUp.grp, co2In.grp, o2Out.grp);

  // ── 2. LEAF CROSS-SECTION (Scientific Schematic Cutaway) ──
  const leafLayerMeshes = new Map();
  const buildBoxLayer = (id, y, h, color, opacity = 1) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, h, 2.5),
      new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, transparent: opacity < 1, opacity })
    );
    mesh.position.y = y;
    mesh.userData = { layerId: id };
    leafGroup.add(mesh);
    leafLayerMeshes.set(id, mesh);
    return mesh;
  };
  buildBoxLayer('cuticle', 1.56, 0.14, 0xa3e635, 0.65);
  buildBoxLayer('upper-epidermis', 1.28, 0.34, 0xd9f99d, 0.88);
  buildBoxLayer('lower-epidermis', -0.82, 0.32, 0xbef264, 0.92);

  // Palisade mesophyll vertical columns packed with green chloroplasts
  const palisadeGrp = new THREE.Group();
  const palGeo = new THREE.CapsuleGeometry(0.18, 0.68, 6, 12);
  const palMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
  const chloroDotGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const chloroDotMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  for (let ix = -4; ix <= 4; ix += 1) {
    for (let iz = -2; iz <= 2; iz += 1) {
      const cell = new THREE.Mesh(palGeo, palMat);
      cell.position.set(ix * 0.54, 0.65, iz * 0.48);
      palisadeGrp.add(cell);
      const dot = new THREE.Mesh(chloroDotGeo, chloroDotMat);
      dot.position.set(ix * 0.54 + 0.12, 0.72, iz * 0.48 + 0.12);
      palisadeGrp.add(dot);
    }
  }
  leafGroup.add(palisadeGrp);
  leafLayerMeshes.set('palisade', palisadeGrp);

  // Spongy mesophyll looser cells
  const spongyGrp = new THREE.Group();
  const spongyGeo = new THREE.IcosahedronGeometry(0.24, 1);
  const spongyMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 });
  for (let i = 0; i < 20; i += 1) {
    const m = new THREE.Mesh(spongyGeo, spongyMat);
    const col = i % 5;
    const row = Math.floor(i / 5);
    m.position.set(-2.0 + col * 0.96 + (row % 2) * 0.25, -0.18 - (row % 2) * 0.22, -0.95 + (row * 0.55) % 1.9);
    spongyGrp.add(m);
  }
  leafGroup.add(spongyGrp);
  leafLayerMeshes.set('spongy', spongyGrp);

  // Vascular bundle (xylem & phloem vein)
  const veinGrp = new THREE.Group();
  const xylem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 2.75, 18),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  xylem.rotation.x = Math.PI / 2;
  xylem.position.set(-1.35, 0.08, 0);
  const phloem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 2.75, 18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 })
  );
  phloem.rotation.x = Math.PI / 2;
  phloem.position.set(-0.92, -0.08, 0);
  veinGrp.add(xylem, phloem);
  leafGroup.add(veinGrp);
  leafLayerMeshes.set('vein', veinGrp);

  // Guard cells framing stomatal pore
  const guardGrp = new THREE.Group();
  const guardGeo = new THREE.TorusGeometry(0.28, 0.095, 12, 24, Math.PI);
  const guardMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.48 });
  const guardL = new THREE.Mesh(guardGeo, guardMat);
  guardL.rotation.set(Math.PI / 2, 0, Math.PI * 0.5);
  guardL.position.set(-0.18, -0.98, 0.55);
  const guardR = new THREE.Mesh(guardGeo, guardMat);
  guardR.rotation.set(Math.PI / 2, 0, -Math.PI * 0.5);
  guardR.position.set(0.18, -0.98, 0.55);
  guardGrp.add(guardL, guardR);
  leafGroup.add(guardGrp);
  leafLayerMeshes.set('stomata-pore', guardGrp);

  // Leaf gas diffusion particles (CO2 entering up, O2 exiting down)
  const leafCo2 = makeFlowParticles(10, 0x64748b, 0.06);
  const leafO2 = makeFlowParticles(10, 0x10b981, 0.06);
  leafGroup.add(leafCo2.grp, leafO2.grp);

  // ── 3. CHLOROPLAST INSIDE (Scientific Schematic Cutaway) ──
  const outerMem = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 42, 28, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  outerMem.scale.set(1.35, 0.72, 0.92);
  chloroGroup.add(outerMem);

  const innerMem = new THREE.Mesh(
    new THREE.SphereGeometry(2.18, 42, 28, 0, Math.PI * 2, Math.PI * 0.37, Math.PI * 0.63),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.45, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  innerMem.scale.set(1.33, 0.7, 0.9);
  chloroGroup.add(innerMem);

  // Stroma fluid disc
  const stromaDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.62, 2.38, 0.16, 40),
    new THREE.MeshStandardMaterial({ color: 0xbbf7d0, roughness: 0.35, transparent: true, opacity: 0.52 })
  );
  stromaDisc.scale.set(1.06, 1, 0.76);
  stromaDisc.position.y = -0.35;
  chloroGroup.add(stromaDisc);

  // Stacked Grana (Thylakoids)
  const thylakoidMat = new THREE.MeshStandardMaterial({ color: 0x15803d, emissive: 0x064e3b, emissiveIntensity: 0.25, roughness: 0.35 });
  const discGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24);
  const granaPositions = [
    [-1.45, -0.05, 0.1, 6],
    [-0.45, -0.05, -0.55, 5],
    [0.05, -0.05, 0.55, 4],
  ];
  const granaMeshes = [];
  granaPositions.forEach(([x, y, z, count]) => {
    const stack = new THREE.Group();
    for (let i = 0; i < count; i += 1) {
      const d = new THREE.Mesh(discGeo, thylakoidMat);
      d.position.y = i * 0.16;
      stack.add(d);
    }
    stack.position.set(x, y - 0.2, z);
    chloroGroup.add(stack);
    granaMeshes.push(stack);
  });

  // Stroma Lamellae connecting bridges
  const lamMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
  const lam1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.2), lamMat);
  lam1.position.set(-0.95, -0.02, -0.22);
  lam1.rotation.y = 0.55;
  const lam2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.2), lamMat);
  lam2.position.set(-0.7, 0.14, 0.32);
  lam2.rotation.y = -0.3;
  chloroGroup.add(lam1, lam2);

  // Calvin Cycle glowing ring inside the Stroma (right side)
  const calvinRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.055, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  calvinRing.rotation.x = Math.PI / 2;
  calvinRing.position.set(1.38, 0.25, 0);
  chloroGroup.add(calvinRing);

  // ATP / NADPH carrier pulses from Grana → Calvin Cycle
  const atpPackets = makeFlowParticles(10, 0xf59e0b, 0.075);
  chloroGroup.add(atpPackets.grp);

  // ── 4. 3D MOLECULES VIEW (Real NCBI PubChem Coordinates) ──
  let activeMolMesh = buildMoleculeMesh(activeMoleculeKey);
  molGroup.add(activeMolMesh);

  // ── Projected HTML Labels ──
  const labelNodes = [];
  const buildLabels = () => {
    labelsLayer.textContent = '';
    labelNodes.length = 0;

    let defs = [];
    if (currentView === 'plant') {
      defs = [
        { id: 'sun', text: 'Sun', pos: new THREE.Vector3(-2.65, 3.62, 0), kind: 'part' },
        { id: 'leaves', text: 'Leaves', pos: new THREE.Vector3(0.55, 2.05, 0.35), kind: 'part' },
        { id: 'chloroplast', text: 'Chloroplasts', pos: new THREE.Vector3(-0.72, 1.48, 0.65), kind: 'part' },
        { id: 'stomata', text: 'Stomata', pos: new THREE.Vector3(0.92, 1.15, 0.52), kind: 'part' },
        { id: 'stem', text: 'Stem (Xylem)', pos: new THREE.Vector3(0.18, 0.42, 0.38), kind: 'part' },
        { id: 'roots', text: 'Roots & Soil', pos: new THREE.Vector3(0.25, -0.56, 0.85), kind: 'part' },
      ];
    } else if (currentView === 'leaf') {
      defs = LEAF_LAYERS.map((l, idx) => ({
        id: l.id,
        text: l.name,
        pos: new THREE.Vector3(idx % 2 === 0 ? -2.25 : 2.15, l.y, 1.3),
        kind: 'leaf',
      }));
    } else if (currentView === 'chloroplast') {
      defs = [
        { id: 'outer-mem', text: 'Outer Membrane', pos: new THREE.Vector3(-2.65, -0.95, 1.25), kind: 'chloro' },
        { id: 'inner-mem', text: 'Inner Membrane', pos: new THREE.Vector3(2.3, -1.0, 1.2), kind: 'chloro' },
        { id: 'grana', text: 'Grana (Light Rxns)', pos: new THREE.Vector3(-1.45, 1.05, 0.1), kind: 'chloro' },
        { id: 'lamellae', text: 'Stroma Lamellae', pos: new THREE.Vector3(-0.85, 0.38, 0.45), kind: 'chloro' },
        { id: 'thylakoids', text: 'Thylakoids', pos: new THREE.Vector3(-0.35, 0.9, -0.55), kind: 'chloro' },
        { id: 'stroma', text: 'Stroma (Calvin Cycle)', pos: new THREE.Vector3(1.38, 0.82, 0), kind: 'chloro' },
      ];
    }

    defs.forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scene-pin';
      btn.dataset.pinId = d.id;
      btn.textContent = d.text;
      btn.addEventListener('click', () => {
        if (onSelectItem) onSelectItem(d.kind, d.id);
      });
      labelsLayer.appendChild(btn);
      labelNodes.push({ ...d, el: btn });
    });
  };

  function setView(viewName) {
    currentView = viewName;
    plantGroup.visible = viewName === 'plant';
    leafGroup.visible = viewName === 'leaf';
    chloroGroup.visible = viewName === 'chloroplast';
    molGroup.visible = viewName === 'molecules';

    if (viewName === 'plant') {
      scene.background = new THREE.Color('#e8f4ec');
      scene.fog = new THREE.Fog('#e8f4ec', 14, 34);
      camGoalPos = new THREE.Vector3(0.6, 2.35, 6.2);
      camGoalTarget = new THREE.Vector3(0, 1.05, 0);
    } else if (viewName === 'leaf') {
      scene.background = new THREE.Color('#eef7f0');
      scene.fog = new THREE.Fog('#eef7f0', 14, 34);
      camGoalPos = new THREE.Vector3(0.6, 0.55, 6.4);
      camGoalTarget = new THREE.Vector3(0, 0.2, 0);
    } else if (viewName === 'chloroplast') {
      scene.background = new THREE.Color('#0c2618');
      scene.fog = new THREE.Fog('#0c2618', 14, 32);
      camGoalPos = new THREE.Vector3(0.5, 3.3, 6.2);
      camGoalTarget = new THREE.Vector3(0, -0.1, 0);
    } else {
      scene.background = new THREE.Color('#10202e');
      scene.fog = new THREE.Fog('#10202e', 14, 34);
      camGoalPos = new THREE.Vector3(0.9, 1.1, 7.2);
      camGoalTarget = new THREE.Vector3(0.6, 0, 0);
    }
    buildLabels();
  }

  function setMolecule(key) {
    if (!MOLECULES[key]) return;
    activeMoleculeKey = key;
    if (activeMolMesh) {
      molGroup.remove(activeMolMesh);
      disposeObject(activeMolMesh);
    }
    activeMolMesh = buildMoleculeMesh(key);
    molGroup.add(activeMolMesh);
  }

  function focusPart(id) {
    const part = PLANT_PARTS.find((p) => p.id === id);
    if (part && currentView === 'plant') {
      camGoalPos = new THREE.Vector3(...part.cameraPos);
      camGoalTarget = new THREE.Vector3(...part.target);
    }
    labelNodes.forEach((n) => n.el.classList.toggle('is-active', n.id === id));
  }

  function isFrozen() {
    return paused || (prefersReduced && !userMotionOverride);
  }

  const tmpVec = new THREE.Vector3();
  let simTime = 0;

  function animate(ts) {
    if (disposed) return;
    rafId = window.requestAnimationFrame(animate);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!isFrozen() && !document.hidden) {
      simTime += dt * (0.4 + rateFactor * 0.9);
    }

    // Smooth camera lerp
    if (camGoalPos && camGoalTarget) {
      camera.position.lerp(camGoalPos, 0.08);
      controls.target.lerp(camGoalTarget, 0.08);
      if (camera.position.distanceTo(camGoalPos) < 0.04 && controls.target.distanceTo(camGoalTarget) < 0.04) {
        camGoalPos = null;
        camGoalTarget = null;
      }
    }
    controls.update();

    // Animate active view particles & subtle motion
    if (currentView === 'plant') {
      sunHalo.scale.setScalar(0.95 + Math.sin(simTime * 2.2) * 0.08);
      photons.arr.forEach((m) => {
        const u = (simTime * 0.48 + m.userData.t) % 1;
        m.position.set(-2.5 + u * 2.5, 2.95 - u * 1.65, m.userData.lane * 0.24);
        m.visible = activeStageId ? activeStageId === 'light' || activeStageId === 'light-rxn' : rateFactor > 0.04;
      });
      waterUp.arr.forEach((m) => {
        const u = (simTime * 0.42 + m.userData.t) % 1;
        m.position.set(Math.sin(u * 6 + m.userData.phase) * 0.14, -0.88 + u * 2.35, Math.cos(u * 6 + m.userData.phase) * 0.14);
        m.visible = activeStageId ? activeStageId === 'water' || activeStageId === 'light-rxn' : rateFactor > 0.04;
      });
      co2In.arr.forEach((m) => {
        const u = (simTime * 0.36 + m.userData.t) % 1;
        m.position.set(2.1 - u * 1.75, 1.35 + Math.sin(u * 4 + m.userData.phase) * 0.22, 0.55 - u * 0.35);
        m.visible = activeStageId ? activeStageId === 'co2' || activeStageId === 'calvin' : rateFactor > 0.04;
      });
      o2Out.arr.forEach((m) => {
        const u = (simTime * 0.38 + m.userData.t) % 1;
        m.position.set(0.35 + u * 1.85, 1.5 + u * 0.95 + Math.sin(u * 5 + m.userData.phase) * 0.14, 0.25 + m.userData.lane * 0.18);
        m.visible = activeStageId ? activeStageId === 'outputs' || activeStageId === 'light-rxn' : rateFactor > 0.08;
      });
      if (plantHero && !isFrozen()) {
        plantHero.rotation.y = Math.sin(simTime * 0.25) * 0.05;
      }
    } else if (currentView === 'leaf') {
      const poreOpen = 0.14 + rateFactor * 0.14;
      guardL.position.x = -poreOpen;
      guardR.position.x = poreOpen;
      leafCo2.arr.forEach((m) => {
        const u = (simTime * 0.4 + m.userData.t) % 1;
        m.position.set((m.userData.lane) * 0.08, -1.65 + u * 1.8, 0.55 + Math.sin(u * 5) * 0.12);
      });
      leafO2.arr.forEach((m) => {
        const u = (simTime * 0.42 + m.userData.t) % 1;
        m.position.set(0.22 + (m.userData.lane) * 0.08, 0.25 - u * 1.9, 0.55 + Math.cos(u * 5) * 0.12);
      });
    } else if (currentView === 'chloroplast') {
      calvinRing.rotation.z = simTime * 1.1;
      atpPackets.arr.forEach((m) => {
        const u = (simTime * 0.52 + m.userData.t) % 1;
        m.position.set(-0.6 + u * 1.98, 0.25 + Math.sin(u * Math.PI) * 0.48, Math.sin(m.userData.phase) * 0.35);
      });
      thylakoidMat.emissiveIntensity = 0.22 + (0.28 + Math.sin(simTime * 3) * 0.12) * rateFactor;
    } else if (currentView === 'molecules' && activeMolMesh && !isFrozen()) {
      activeMolMesh.rotation.y += dt * 0.55;
    }

    renderer.render(scene, camera);

    // Update HTML projected labels
    labelsLayer.hidden = !showLabels || currentView === 'molecules';
    if (!labelsLayer.hidden) {
      labelNodes.forEach((n) => {
        tmpVec.copy(n.pos).project(camera);
        const visible = tmpVec.z < 1 && tmpVec.x >= -1.05 && tmpVec.x <= 1.05 && tmpVec.y >= -1.05 && tmpVec.y <= 1.05;
        n.el.hidden = !visible;
        if (visible) {
          const x = (tmpVec.x * 0.5 + 0.5) * width;
          const y = (-tmpVec.y * 0.5 + 0.5) * height;
          n.el.style.transform = `translate(-50%, -50%) translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        }
      });
    }
  }

  const onResize = () => {
    width = container.clientWidth || window.innerWidth;
    height = container.clientHeight || window.innerHeight;
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };
  window.addEventListener('resize', onResize);

  const onCancelGoal = () => {
    camGoalPos = null;
    camGoalTarget = null;
  };
  controls.addEventListener('start', onCancelGoal);

  setView('plant');
  rafId = window.requestAnimationFrame(animate);

  return {
    setView,
    setMolecule,
    focusPart,
    setActiveStage(stageId) {
      activeStageId = stageId || null;
    },
    setPaused(flag) {
      paused = Boolean(flag);
      if (!paused) userMotionOverride = true;
    },
    isPaused() {
      return isFrozen();
    },
    setRateFactor(pct) {
      rateFactor = Math.max(0, Math.min(1, Number(pct) / 100));
    },
    setLabelsVisible(flag) {
      showLabels = Boolean(flag);
    },
    resetView() {
      setView(currentView);
    },
    dispose() {
      disposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onCancelGoal);
      controls.dispose();
      disposeObject(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      labelsLayer.textContent = '';
    },
  };
}
