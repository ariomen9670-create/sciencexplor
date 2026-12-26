/* ScienceXplor — Interactive 3D Solar System Engine (Three.js 0.172.0) */
import * as THREE from '../../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../../vendor/three/addons/controls/OrbitControls.js';
import { SUN, PLANETS } from '../data/bodies.js';
import { SPACECRAFT } from '../data/spacecraft.js';

const DEFAULT_CAMERA_POS = new THREE.Vector3(38, 27, 98);
const DEFAULT_TARGET = new THREE.Vector3(38, -1, 0);
const CLICK_THRESHOLD_PX = 6;
const TEXTURE_SLOTS = ['map', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'];

function disposeSceneResources(root) {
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
        if (m.uniforms && m.uniforms.uNightMap && m.uniforms.uNightMap.value) {
          texs.add(m.uniforms.uNightMap.value);
        }
      });
    }
  });
  texs.forEach((t) => typeof t.dispose === 'function' && t.dispose());
  mats.forEach((m) => typeof m.dispose === 'function' && m.dispose());
  geos.forEach((g) => typeof g.dispose === 'function' && g.dispose());
}

function isObjectTreeVisible(obj) {
  let curr = obj;
  while (curr) {
    if (!curr.visible) return false;
    curr = curr.parent;
  }
  return true;
}

function createOrbitLine(radiusX, radiusZ, color, opacity = 0.28, segments = 128) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radiusX, 0, Math.sin(a) * radiusZ));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.Line(geo, mat);
}

function createFresnelGlow(radius, colorHex, power = 3.2, intensity = 0.72, side = THREE.BackSide) {
  const geo = new THREE.SphereGeometry(radius, 48, 32);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uPower: { value: power },
      uIntensity: { value: intensity },
      uIsOuterHalo: { value: side === THREE.BackSide ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uIntensity;
      uniform float uIsOuterHalo;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float glow = uIsOuterHalo > 0.5
          ? pow(ndv, uPower) * uIntensity
          : pow(1.0 - ndv, uPower) * uIntensity;
        gl_FragColor = vec4(uColor, clamp(glow, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side,
  });
  return new THREE.Mesh(geo, mat);
}

function createRadialRingGeometry(innerRadius, outerRadius, segments = 96) {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const len = v3.length();
    uv.setXY(i, (len - innerRadius) / Math.max(0.0001, outerRadius - innerRadius), 0.5);
  }
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createIrregularRockGeometry(radius, seed) {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 9.3 + seed) * Math.cos(v.y * 7.1 + seed * 1.7) * Math.sin(v.z * 8.2 + seed * 0.5);
    v.multiplyScalar(0.8 + 0.34 * Math.abs(n));
    pos.setXYZ(i, v.x, v.y * 0.82, v.z * 1.15);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSpacecraftBeacon(colorHex) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.05, 0.22),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 })
  );
  group.add(core, wing);
  return group;
}

function createAsteroidBelt(count = 720, innerR = 34.0, outerR = 38.2) {
  const rockGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8e887f, roughness: 0.94, metalness: 0.08 });
  const mesh = new THREE.InstancedMesh(rockGeo, rockMat, count);
  const dummy = new THREE.Object3D();
  let seed = 4219;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = innerR + rng() * (outerR - innerR);
    dummy.position.set(Math.cos(ang) * rad, (rng() - 0.5) * 1.8, Math.sin(ang) * rad * 0.86);
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    const sc = 0.55 + rng() * 1.25;
    dummy.scale.set(sc, sc * 0.75, sc * 1.1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

function createStarfield(count = 2400) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  let seed = 20261225;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const palette = [
    new THREE.Color('#eef2ff'),
    new THREE.Color('#c7e2ff'),
    new THREE.Color('#ffe8c4'),
    new THREE.Color('#dbeafe'),
  ];
  for (let i = 0; i < count; i++) {
    const u = rng();
    const v = rng();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const r = 185 + rng() * 140;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
    const col = palette[Math.floor(rng() * palette.length)];
    const dim = 0.45 + rng() * 0.55;
    colors[i * 3] = col.r * dim;
    colors[i * 3 + 1] = col.g * dim;
    colors[i * 3 + 2] = col.b * dim;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

export function createSolarSystemScene({
  canvasContainer,
  labelsLayer,
  onSelect,
  onReady,
  onContextLost,
}) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let viewW = canvasContainer.clientWidth || window.innerWidth;
  let viewH = canvasContainer.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(viewW, viewH);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasContainer.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#030712');

  const camera = new THREE.PerspectiveCamera(44, viewW / Math.max(1, viewH), 0.1, 900);
  camera.position.copy(DEFAULT_CAMERA_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.2;
  controls.maxDistance = 260;
  controls.target.copy(DEFAULT_TARGET);
  controls.update();

  const sunLight = new THREE.PointLight(0xfff5e4, 3.8, 0, 0);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);
  scene.add(new THREE.AmbientLight(0x283652, 0.52));
  scene.add(new THREE.HemisphereLight(0x4b638c, 0x0b1120, 0.28));

  const texLoader = new THREE.TextureLoader();
  let loadedTexCount = 0;
  let readyFired = false;
  let readyTimer = null;
  const signalReady = () => {
    if (readyFired) return;
    readyFired = true;
    if (readyTimer) window.clearTimeout(readyTimer);
    if (onReady) onReady();
  };
  readyTimer = window.setTimeout(signalReady, 1500);

  const loadTex = (url, isColor = true) => {
    const tex = texLoader.load(
      url,
      () => {
        loadedTexCount += 1;
        if (loadedTexCount >= 10) signalReady();
      },
      undefined,
      () => {
        loadedTexCount += 1;
        if (loadedTexCount >= 10) signalReady();
      }
    );
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return tex;
  };

  const skyTex = loadTex('../assets/solar-system/textures/stars_milky_way.webp');
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(390, 48, 32),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, color: 0x99abc9 })
    )
  );
  const stars = createStarfield(2400);
  scene.add(stars);

  const heliopauseRing = createOrbitLine(90.5, 77.0, 0x7c3aed, 0.14, 160);
  scene.add(heliopauseRing);

  const pickables = [];
  const labelEntries = [];
  const bodyRegistry = new Map();
  const orbitLinesGroup = new THREE.Group();
  const spacecraftGroup = new THREE.Group();
  const moonOrbitLines = [];
  const probeOrbitLines = [];
  scene.add(orbitLinesGroup, spacecraftGroup);

  function addLabel(id, text, object3d, kind, yOffset) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `scene-label scene-label--${kind}`;
    btn.textContent = text;
    btn.setAttribute('data-label-id', id);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      focusBody(id);
      if (onSelect) onSelect(kind, id);
    });
    labelsLayer.appendChild(btn);
    labelEntries.push({ id, btn, object3d, kind, yOffset });
  }

  // SUN at origin (appears on the LEFT of DEFAULT_CAMERA_POS)
  const sunTex = loadTex(SUN.texture);
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(SUN.visualRadius, 64, 48),
    new THREE.MeshBasicMaterial({ map: sunTex })
  );
  sunMesh.userData = { id: 'sun', kind: 'star' };
  const sunCorona = createFresnelGlow(SUN.visualRadius * 1.48, '#ff9d2e', 3.4, 0.88, THREE.BackSide);
  const sunHalo = createFresnelGlow(SUN.visualRadius * 2.05, '#ff7315', 5.2, 0.42, THREE.BackSide);
  const sunGroup = new THREE.Group();
  sunGroup.add(sunMesh, sunCorona, sunHalo);
  scene.add(sunGroup);
  pickables.push(sunMesh);
  bodyRegistry.set('sun', { kind: 'star', anchor: sunGroup, radius: SUN.visualRadius, data: SUN });
  addLabel('sun', 'Sun', sunGroup, 'star', SUN.visualRadius + 1.4);

  const asteroidBelt = createAsteroidBelt(720, 34.0, 38.2);
  scene.add(asteroidBelt);

  const planetStates = [];
  const moonStates = [];
  let earthCloudMesh = null;

  PLANETS.forEach((planet) => {
    orbitLinesGroup.add(createOrbitLine(planet.visualOrbitX, planet.visualOrbitZ, planet.accentColor, 0.32, 160));

    const orbitPivot = new THREE.Group();
    orbitPivot.position.set(planet.visualOrbitX, 0, 0);
    scene.add(orbitPivot);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(planet.axialTiltDeg);
    orbitPivot.add(tiltGroup);

    const pMesh = new THREE.Mesh(
      new THREE.SphereGeometry(planet.visualRadius, 48, 36),
      new THREE.MeshStandardMaterial({
        map: loadTex(planet.texture),
        roughness: planet.id === 'earth' ? 0.62 : 0.85,
        metalness: 0.05,
      })
    );
    pMesh.userData = { id: planet.id, kind: 'planet' };
    tiltGroup.add(pMesh);
    pickables.push(pMesh);

    if (planet.id === 'earth') {
      const cloudTex = loadTex(planet.cloudsTexture, false);
      earthCloudMesh = new THREE.Mesh(
        new THREE.SphereGeometry(planet.visualRadius * 1.018, 48, 36),
        new THREE.MeshStandardMaterial({
          map: cloudTex,
          alphaMap: cloudTex,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        })
      );
      tiltGroup.add(earthCloudMesh);

      const nightTex = loadTex(planet.nightTexture);
      const nightShell = new THREE.Mesh(
        new THREE.SphereGeometry(planet.visualRadius * 1.006, 48, 36),
        new THREE.ShaderMaterial({
          uniforms: {
            uNightMap: { value: nightTex },
            uSunPos: { value: new THREE.Vector3(0, 0, 0) },
          },
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vWorldNormal;
            varying vec3 vWorldPos;
            void main() {
              vUv = uv;
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorldPos = wp.xyz;
              vWorldNormal = normalize(mat3(modelMatrix) * normal);
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform sampler2D uNightMap;
            uniform vec3 uSunPos;
            varying vec2 vUv;
            varying vec3 vWorldNormal;
            varying vec3 vWorldPos;
            void main() {
              vec3 sunDir = normalize(uSunPos - vWorldPos);
              float nightFactor = smoothstep(0.18, -0.25, dot(normalize(vWorldNormal), sunDir));
              vec3 lights = texture2D(uNightMap, vUv).rgb;
              gl_FragColor = vec4(lights * 1.15, nightFactor * (lights.r * 0.9 + 0.05));
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pMesh.add(nightShell);
      tiltGroup.add(createFresnelGlow(planet.visualRadius * 1.14, '#38bdf8', 3.4, 0.55, THREE.BackSide));
    } else if (planet.id === 'venus') {
      tiltGroup.add(createFresnelGlow(planet.visualRadius * 1.12, '#f3c677', 3.2, 0.42, THREE.BackSide));
    } else if (planet.id === 'mars') {
      tiltGroup.add(createFresnelGlow(planet.visualRadius * 1.1, '#e07a5f', 4.0, 0.25, THREE.BackSide));
    } else if (planet.id === 'jupiter' || planet.id === 'neptune' || planet.id === 'uranus') {
      tiltGroup.add(createFresnelGlow(planet.visualRadius * 1.11, planet.accentColor, 3.8, 0.28, THREE.BackSide));
    }

    if (planet.ringTexture) {
      const ringMat = new THREE.MeshStandardMaterial({
        map: loadTex(planet.ringTexture),
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.0,
        depthWrite: false,
      });
      tiltGroup.add(new THREE.Mesh(createRadialRingGeometry(planet.ringInner, planet.ringOuter, 128), ringMat));
    } else if (planet.faintRing) {
      tiltGroup.add(
        new THREE.Mesh(
          new THREE.RingGeometry(planet.ringInner, planet.ringOuter, 96).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
        )
      );
    }

    const selInner = planet.ringOuter ? planet.ringOuter + 0.25 : planet.visualRadius * 1.42;
    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(selInner, selInner + 0.1, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf5a623, side: THREE.DoubleSide, transparent: true, opacity: 0.58 })
    );
    selectRing.visible = false;
    tiltGroup.add(selectRing);

    planetStates.push({ data: planet, orbitPivot, tiltGroup, mesh: pMesh, selectRing, angle: 0 });
    bodyRegistry.set(planet.id, { kind: 'planet', anchor: orbitPivot, radius: planet.visualRadius, selectRing, data: planet });
    addLabel(planet.id, planet.name, orbitPivot, 'planet', planet.visualRadius + 1.05);

    // Uranus's 5 major moons orbit in its tilted equatorial plane (97.77°)
    const moonHost = planet.id === 'uranus' ? tiltGroup : orbitPivot;
    planet.moons.forEach((moon, idx) => {
      const moonTilt = new THREE.Group();
      const inc = planet.id === 'uranus' ? moon.inclinationDeg || 0 : Math.min(28, moon.inclinationDeg || 0);
      moonTilt.rotation.z = THREE.MathUtils.degToRad(inc);
      moonHost.add(moonTilt);

      const mOrbitX = moon.visualOrbitRadius;
      const mOrbitZ = moon.eccentric ? moon.visualOrbitRadius * 0.62 : moon.visualOrbitRadius;
      const mOrbitLine = createOrbitLine(mOrbitX, mOrbitZ, 0x94a3b8, 0.22, 64);
      moonTilt.add(mOrbitLine);
      moonOrbitLines.push(mOrbitLine);

      const mGeo = moon.irregular
        ? createIrregularRockGeometry(moon.visualRadius, idx * 3.1 + planet.order)
        : new THREE.SphereGeometry(moon.visualRadius, 24, 18);
      const mMat = moon.texture
        ? new THREE.MeshStandardMaterial({ map: loadTex(moon.texture), roughness: 0.92 })
        : new THREE.MeshStandardMaterial({ color: moon.color, roughness: 0.88, metalness: 0.05 });

      const mMesh = new THREE.Mesh(mGeo, mMat);
      mMesh.userData = { id: moon.id, kind: 'moon' };
      moonTilt.add(mMesh);
      pickables.push(mMesh);

      const initAngle = (idx / Math.max(1, planet.moons.length)) * Math.PI * 2 + planet.order * 0.8;
      moonStates.push({ data: moon, mesh: mMesh, orbitX: mOrbitX, orbitZ: mOrbitZ, angle: initAngle });
      bodyRegistry.set(moon.id, { kind: 'moon', anchor: mMesh, radius: Math.max(0.24, moon.visualRadius), data: moon });
      addLabel(moon.id, moon.name, mMesh, 'moon', moon.visualRadius + 0.34);
    });
  });

  // Artificial Satellites & Probes with scientifically honest trajectories
  const spacecraftStates = [];
  SPACECRAFT.forEach((sc, idx) => {
    if (sc.sceneHost === 'none') return;
    const beaconColor = sc.statusKind === 'interstellar' ? 0xc084fc : sc.id === 'parker' ? 0xf59e0b : 0x22d3ee;
    const beacon = createSpacecraftBeacon(beaconColor);
    beacon.traverse((child) => {
      if (child.isMesh) child.userData = { id: sc.id, kind: 'spacecraft' };
    });
    beacon.userData = { id: sc.id, kind: 'spacecraft' };

    if (sc.sceneHost === 'earth' || sc.sceneHost === 'jupiter') {
      const host = bodyRegistry.get(sc.sceneHost);
      const tilt = new THREE.Group();
      tilt.rotation.z = THREE.MathUtils.degToRad(sc.sceneInclinationDeg || 0);
      host.anchor.add(tilt);
      const pLine = createOrbitLine(sc.sceneRadius, sc.sceneRadius, beaconColor, 0.38, 64);
      tilt.add(pLine);
      probeOrbitLines.push(pLine);
      tilt.add(beacon);
      spacecraftStates.push({ data: sc, mesh: beacon, mode: 'orbit', radius: sc.sceneRadius, angle: idx * 1.4 });
    } else if (sc.sceneHost === 'earth-l2') {
      const earthAnchor = bodyRegistry.get('earth').anchor;
      earthAnchor.add(beacon);
      spacecraftStates.push({ data: sc, mesh: beacon, mode: 'l2', hostAnchor: earthAnchor, offsetX: sc.sceneOffsetX, angle: 0 });
    } else if (sc.sceneHost === 'sun-ellipse') {
      // Perihelion x = 1.6 - 9.8 = -8.2 (strictly outside Sun visualRadius 6.4!)
      const pCenterX = 1.6;
      const pOrbitX = 9.8;
      const pOrbitZ = 15.6;
      const pOrbit = createOrbitLine(pOrbitX, pOrbitZ, beaconColor, 0.36, 96);
      pOrbit.position.x = pCenterX;
      spacecraftGroup.add(pOrbit);
      probeOrbitLines.push(pOrbit);
      spacecraftGroup.add(beacon);
      spacecraftStates.push({
        data: sc,
        mesh: beacon,
        mode: 'sun-ellipse',
        centerX: pCenterX,
        orbitX: pOrbitX,
        orbitZ: pOrbitZ,
        angle: 0.65,
      });
    } else if (sc.sceneHost === 'interstellar') {
      const [vx, vy, vz] = sc.scenePos;
      beacon.position.set(vx, vy, vz);
      beacon.scale.setScalar(2.1);
      spacecraftGroup.add(beacon);
      const linePts = [new THREE.Vector3(vx * 0.72, vy * 0.55, vz * 0.72), new THREE.Vector3(vx, vy, vz)];
      const vecLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(linePts),
        new THREE.LineDashedMaterial({ color: beaconColor, dashSize: 1.5, gapSize: 1.0, transparent: true, opacity: 0.55 })
      );
      vecLine.computeLineDistances();
      spacecraftGroup.add(vecLine);
      probeOrbitLines.push(vecLine);
      spacecraftStates.push({ data: sc, mesh: beacon, mode: 'fixed', angle: 0 });
    }

    pickables.push(beacon);
    bodyRegistry.set(sc.id, { kind: 'spacecraft', anchor: beacon, radius: 0.7, data: sc });
    addLabel(sc.id, sc.shortName, beacon, 'spacecraft', 0.85);
  });

  // Reusable scratch vectors (zero per-frame GC allocation)
  const tempWorld = new THREE.Vector3();
  const tempDelta = new THREE.Vector3();
  const tempOutward = new THREE.Vector3();
  const tempPrevFollowPos = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let paused = prefersReduced;
  let speed = 1.0;
  let showLabels = true;
  let showOrbits = true;
  let showMoons = true;
  let showSpacecraft = true;
  let selectedId = null;
  let followId = null;
  let camGoal = null;
  let disposed = false;
  let contextLost = false;
  let downPos = null;
  let lastNow = performance.now();

  function stepPositions(simDt) {
    sunMesh.rotation.y += SUN.rotationSpeed * simDt;
    asteroidBelt.rotation.y += 0.015 * simDt;
    stars.rotation.y += 0.002 * simDt;

    planetStates.forEach((p) => {
      p.angle += p.data.orbitSpeed * simDt * 0.25;
      p.orbitPivot.position.set(
        Math.cos(p.angle) * p.data.visualOrbitX,
        0,
        Math.sin(p.angle) * p.data.visualOrbitZ
      );
      p.mesh.rotation.y += p.data.rotationSpeed * simDt * 0.45;
    });
    if (earthCloudMesh) earthCloudMesh.rotation.y += 0.28 * simDt;

    moonStates.forEach((m) => {
      m.angle += m.data.orbitSpeed * simDt * 0.42;
      m.mesh.position.set(Math.cos(m.angle) * m.orbitX, 0, Math.sin(m.angle) * m.orbitZ);
      m.mesh.rotation.y += 0.2 * simDt;
    });

    spacecraftStates.forEach((sc) => {
      if (sc.mode === 'orbit') {
        sc.angle += sc.data.sceneSpeed * simDt * 0.4;
        sc.mesh.position.set(Math.cos(sc.angle) * sc.radius, 0, Math.sin(sc.angle) * sc.radius);
      } else if (sc.mode === 'l2') {
        // Always stay on the anti-Sun L2 side beyond Earth regardless of Earth's orbital angle
        sc.angle += sc.data.sceneSpeed * simDt * 0.45;
        tempOutward.copy(sc.hostAnchor.position).normalize();
        sc.mesh.position.set(
          tempOutward.x * sc.offsetX + Math.sin(sc.angle) * 0.28 * -tempOutward.z,
          Math.sin(sc.angle * 0.85) * 0.42,
          tempOutward.z * sc.offsetX + Math.sin(sc.angle) * 0.28 * tempOutward.x
        );
      } else if (sc.mode === 'sun-ellipse') {
        sc.angle += sc.data.sceneSpeed * simDt * 0.35;
        sc.mesh.position.set(
          sc.centerX + Math.cos(sc.angle) * sc.orbitX,
          0,
          Math.sin(sc.angle) * sc.orbitZ
        );
      }
      sc.mesh.rotation.y += 0.6 * simDt;
    });
  }

  // Initialize every moon & spacecraft at clean orbital positions immediately (even when paused!)
  stepPositions(0);

  function syncOrbitLineVisibility() {
    orbitLinesGroup.visible = showOrbits;
    heliopauseRing.visible = showOrbits;
    moonOrbitLines.forEach((l) => {
      l.visible = showOrbits && showMoons;
    });
    probeOrbitLines.forEach((l) => {
      l.visible = showOrbits && showSpacecraft;
    });
  }

  function clearSelectionRings() {
    planetStates.forEach((p) => {
      p.selectRing.visible = false;
    });
  }

  function focusBody(id) {
    const entry = bodyRegistry.get(id);
    if (!entry) return false;
    clearSelectionRings();
    if (entry.selectRing) entry.selectRing.visible = true;
    selectedId = id;
    followId = id;

    entry.anchor.getWorldPosition(tempWorld);
    tempPrevFollowPos.copy(tempWorld);

    const dist =
      entry.kind === 'star'
        ? entry.radius * 4.0
        : entry.kind === 'planet'
          ? Math.max(4.4, entry.radius * 4.2 + (entry.data.ringOuter ? 3.2 : 0))
          : entry.kind === 'moon'
            ? Math.max(1.8, entry.radius * 6.5)
            : 12;

    let offset;
    if (entry.kind === 'planet') {
      const toSun = tempWorld.clone().multiplyScalar(-1).normalize();
      const sideDir = new THREE.Vector3(-toSun.z, 0, toSun.x).normalize();
      offset = toSun.multiplyScalar(dist * 0.72).addScaledVector(sideDir, dist * 0.52);
      offset.y = dist * 0.34;
    } else {
      offset = new THREE.Vector3(dist * 0.55, dist * 0.36, dist * 0.92);
    }

    const goalTarget = tempWorld.clone();
    const goalPos = tempWorld.clone().add(offset);
    if (prefersReduced) {
      controls.target.copy(goalTarget);
      camera.position.copy(goalPos);
      camGoal = null;
    } else {
      camGoal = { target: goalTarget, position: goalPos };
    }
    return true;
  }

  function resetView() {
    clearSelectionRings();
    selectedId = null;
    followId = null;
    if (prefersReduced) {
      controls.target.copy(DEFAULT_TARGET);
      camera.position.copy(DEFAULT_CAMERA_POS);
      camGoal = null;
    } else {
      camGoal = { target: DEFAULT_TARGET.clone(), position: DEFAULT_CAMERA_POS.clone() };
    }
  }

  function lineupPlanets() {
    planetStates.forEach((p) => {
      p.angle = 0;
    });
    stepPositions(0);
    resetView();
  }

  function zoomBy(factor) {
    tempDelta.copy(camera.position).sub(controls.target);
    const nextLen = THREE.MathUtils.clamp(tempDelta.length() * factor, controls.minDistance, controls.maxDistance);
    tempDelta.setLength(nextLen);
    camera.position.copy(controls.target).add(tempDelta);
    camGoal = null;
  }

  function updateLabels() {
    const camDist = camera.position.distanceTo(controls.target);

    for (let i = 0; i < labelEntries.length; i++) {
      const entry = labelEntries[i];
      if (!showLabels) {
        entry.btn.hidden = true;
        continue;
      }
      if (entry.kind === 'moon') {
        if (!showMoons) {
          entry.btn.hidden = true;
          continue;
        }
        const mInfo = bodyRegistry.get(entry.id);
        const parentSelected = mInfo && mInfo.data.parentId === selectedId;
        entry.object3d.getWorldPosition(tempWorld);
        if (!parentSelected && selectedId !== entry.id && camera.position.distanceTo(tempWorld) > 22) {
          entry.btn.hidden = true;
          continue;
        }
      } else if (entry.kind === 'spacecraft') {
        if (!showSpacecraft) {
          entry.btn.hidden = true;
          continue;
        }
        const scInfo = bodyRegistry.get(entry.id);
        const isInterstellar = scInfo && scInfo.data.statusKind === 'interstellar';
        const hostSelected = scInfo && (scInfo.data.sceneHost === selectedId || (scInfo.data.sceneHost === 'earth-l2' && selectedId === 'earth'));
        if (!isInterstellar && selectedId !== entry.id && !hostSelected && camDist > 42) {
          entry.btn.hidden = true;
          continue;
        }
        entry.object3d.getWorldPosition(tempWorld);
      } else {
        entry.object3d.getWorldPosition(tempWorld);
      }

      tempWorld.y += entry.yOffset;
      tempWorld.project(camera);

      const inFront = tempWorld.z > -1 && tempWorld.z < 1;
      const sx = (tempWorld.x * 0.5 + 0.5) * viewW;
      const sy = (-tempWorld.y * 0.5 + 0.5) * viewH;
      if (!inFront || sx <= -40 || sx >= viewW + 40 || sy <= -30 || sy >= viewH + 30) {
        entry.btn.hidden = true;
        continue;
      }

      entry.btn.hidden = false;
      entry.btn.classList.toggle('is-selected', entry.id === selectedId);
      entry.btn.style.transform = `translate(-50%, -100%) translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    }
  }

  function handlePointerDown(e) {
    downPos = { x: e.clientX, y: e.clientY };
    camGoal = null;
  }

  function handlePointerUp(e) {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > CLICK_THRESHOLD_PX) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(pickables, true);
    const validHit = hits.find((h) => h.object.userData && h.object.userData.id && isObjectTreeVisible(h.object));
    if (validHit) {
      const { id, kind } = validHit.object.userData;
      focusBody(id);
      if (onSelect) onSelect(kind, id);
    }
  }

  function handleResize() {
    viewW = canvasContainer.clientWidth || window.innerWidth;
    viewH = canvasContainer.clientHeight || window.innerHeight;
    camera.aspect = viewW / Math.max(1, viewH);
    camera.updateProjectionMatrix();
    renderer.setSize(viewW, viewH);
  }

  function handleContextLost(e) {
    e.preventDefault();
    contextLost = true;
    if (onContextLost) onContextLost();
  }

  function handleContextRestored() {
    contextLost = false;
  }

  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  renderer.domElement.addEventListener('pointerup', handlePointerUp);
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);
  window.addEventListener('resize', handleResize);

  let rafId = null;
  function animate(nowMs) {
    if (disposed) return;
    rafId = window.requestAnimationFrame(animate);
    if (document.hidden || contextLost) {
      lastNow = nowMs;
      return;
    }

    const dt = Math.min(0.05, Math.max(0, (nowMs - lastNow) / 1000));
    lastNow = nowMs;

    if (!paused) {
      stepPositions(dt * speed);
    }

    if (followId && !camGoal) {
      const entry = bodyRegistry.get(followId);
      if (entry) {
        entry.anchor.getWorldPosition(tempWorld);
        tempDelta.copy(tempWorld).sub(tempPrevFollowPos);
        controls.target.add(tempDelta);
        camera.position.add(tempDelta);
        tempPrevFollowPos.copy(tempWorld);
      }
    }

    if (camGoal) {
      const lerpAlpha = 1 - Math.exp(-5.0 * dt);
      camera.position.lerp(camGoal.position, lerpAlpha);
      controls.target.lerp(camGoal.target, lerpAlpha);
      if (followId) {
        const entry = bodyRegistry.get(followId);
        if (entry) entry.anchor.getWorldPosition(tempPrevFollowPos);
      }
      if (camera.position.distanceTo(camGoal.position) < 0.08 && controls.target.distanceTo(camGoal.target) < 0.08) {
        camera.position.copy(camGoal.position);
        controls.target.copy(camGoal.target);
        camGoal = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);
    updateLabels();
  }

  rafId = window.requestAnimationFrame(animate);

  return {
    focusBody,
    resetView,
    lineupPlanets,
    zoomBy,
    setPaused(next) {
      paused = Boolean(next);
      return paused;
    },
    isPaused: () => paused,
    setSpeed(next) {
      speed = Math.max(0.1, Math.min(8, Number(next) || 1));
      return speed;
    },
    setLabelsVisible(visible) {
      showLabels = Boolean(visible);
    },
    setOrbitsVisible(visible) {
      showOrbits = Boolean(visible);
      syncOrbitLineVisibility();
    },
    setMoonsVisible(visible) {
      showMoons = Boolean(visible);
      moonStates.forEach((m) => {
        m.mesh.visible = showMoons;
      });
      syncOrbitLineVisibility();
    },
    setSpacecraftVisible(visible) {
      showSpacecraft = Boolean(visible);
      spacecraftGroup.visible = showSpacecraft;
      spacecraftStates.forEach((s) => {
        s.mesh.visible = showSpacecraft;
      });
      syncOrbitLineVisibility();
    },
    getState: () => ({
      paused,
      speed,
      selectedId,
      showLabels,
      showOrbits,
      showMoons,
      showSpacecraft,
      cameraPos: camera.position.toArray(),
      target: controls.target.toArray(),
    }),
    dispose() {
      disposed = true;
      if (readyTimer) window.clearTimeout(readyTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      disposeSceneResources(scene);
      renderer.forceContextLoss();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      labelsLayer.textContent = '';
    },
  };
}
