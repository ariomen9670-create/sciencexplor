# ScienceXplor 3D Solar System — Assets, Sources & Licenses

All planetary textures and spacecraft 3D models inside this module come from legitimate, freely licensed public scientific sources. No AI-generated planetary imagery or 3D models are used in the 3D Solar System experience.

## 1. 3D Spacecraft Models (`assets/solar-system/models/`)
- **Source:** [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources)
- **License:** Public Domain (NASA media — no copyright; please review [NASA Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/))
- **Files:**
  - `iss.glb` — International Space Station (ISS) (B)
  - `hubble.glb` — Hubble Space Telescope (A)
  - `jwst.glb` — James Webb Space Telescope (B)
  - `voyager.glb` — Voyager Probe (A)
  - `parker.glb` — Parker Solar Probe
  - `juno.glb` — Juno (B)
  - `cassini.glb` — Cassini-Huygens (B)
  - *Note:* Draco mesh compression was pre-decoded offline using `gltf-transform` (`iss.glb` and `cassini`/`jwst` optimized where appropriate) so all models load directly in `GLTFLoader` under strict `script-src 'self'` CSP with no WASM workers.

## 2. Planetary & Skybox Textures (`assets/solar-system/textures/`)
- **Source:** [Solar System Scope](https://www.solarsystemscope.com/textures/) (archived on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Solar_System_Scope))
- **License:** Creative Commons Attribution 4.0 International (**CC BY 4.0**) — *“Textures: Solar System Scope (solarsystemscope.com), CC BY 4.0.”*
- **Basis:** NASA elevation and imagery data, color-tuned from Messenger, Viking, Cassini, and Hubble imagery.
- **Files (converted from 2048×1024 JPEG to WebP for faster delivery; ring alpha PNG unmodified):**
  - `sun.webp`, `mercury.webp`, `venus_atmosphere.webp`
  - `earth_day.webp`, `earth_night.webp`, `earth_clouds.webp`, `moon.webp`
  - `mars.webp`, `jupiter.webp`, `saturn.webp`, `saturn_ring_alpha.png`
  - `uranus.webp`, `neptune.webp`, `stars_milky_way.webp`

## 3. Procedural 3D Fallback Bodies
- Smaller moons (Phobos, Deimos, Galilean moons, Saturnian/Uranian/Neptunian moons) and the Main Asteroid Belt use procedural Three.js `MeshStandardMaterial` spheres/displaced rock geometries tinted from verified NASA/JPL color albedo profiles.

## 4. 3D Rendering Library (`assets/vendor/three/`)
- **Library:** Three.js `0.172.0` (`three.module.min.js`, `three.core.min.js`, `OrbitControls.js`, `GLTFLoader.js`, `BufferGeometryUtils.js`)
- **License:** MIT License (`assets/vendor/three/LICENSE`)
- **Modification:** Bare `'three'` ES module imports in the three vendored addon files were rewritten to relative `'../../three.module.min.js'` paths so the application runs strictly under CSP `script-src 'self'` without inline import maps.

## 5. ISRO Mission Visuals (`assets/solar-system/isro/`)
- **Source:** Indian Space Research Organisation (ISRO) via Wikimedia Commons
- **License:** Government Open Data License – India (**GODL-India**)
- Any mission without a local verified image renders a clean vector emblem/timeline card without fabricated mission photography.

## 6. Scientific Data References
- NASA Science Planets, Moons & Fact Sheets (`science.nasa.gov`, updated 2026)
- NASA/JPL Solar System Dynamics & Eyes on the Solar System
- NASA Voyager Mission Status (Voyager 1 reached 1 light-day milestone on Nov 18, 2026)
- ISRO Official Mission Archive (`isro.gov.in`) & Department of Space / PIB Year-End Review 2026
- IAU Minor Planet Center confirmed moon announcements (2025–2026)
