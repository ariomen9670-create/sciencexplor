# ScienceXplor Interactive Water Cycle — Assets, Sources & Licenses

No AI-generated images, AI illustrations, or AI-generated 3D models are used in the Water Cycle experience. Every 3D model, 2D diagram, and stage illustration comes from a legitimate, freely licensed human-created or public-domain scientific source.

## 1. 3D Models (`assets/water-cycle/models/`, 8.67 MiB / 9.09 MB total)

Models below are licensed under **Creative Commons Attribution 4.0 International ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))** by their original Sketchfab creators (sourced in pre-compressed `.glb` form via the [Zeus-Cyclonix](https://github.com/Leonidas-Adi/Zeus-Cyclonix) open-source repository; no GPL-3.0 code from Zeus-Cyclonix was copied into ScienceXplor). Original creators retain copyright.

| File | Original Model | Creator | License |
|------|----------------|---------|---------|
| `water-cycle.glb` | [Water Cycle (Animated)](https://sketchfab.com/3d-models/water-cycle-animated-203e16058fa94e618829447db71ddba4) | RODX81 (shared by Clement Abai) | CC BY 4.0 |
| `cloud.glb` | [Fluffy Cloud](https://sketchfab.com/3d-models/fluffy-cloud-2c887a28840f47cfae6b5dee0d11b842) | Loïc Norgeot | CC BY 4.0 |
| `snow.glb` | [Looping Snow 2](https://sketchfab.com/3d-models/looping-snow-2-939d059c7a43424f93c3e8e44e1d5489) | Elin | CC BY 4.0 |
| `drop.glb` | [drop of water](https://sketchfab.com/3d-models/drop-of-water-dcbdc5e8905449ad95a47720e4d3c57c) | furret | CC BY 4.0 |
| `h2o.glb` | [H2O Molecule](https://sketchfab.com/3d-models/h2o-molecule-e181944932084b5dbb4d5b625a5e9b10) | Mehdi Mirzaie | CC BY 4.0 |
| `lw.glb` | [Structure of liquid water](https://sketchfab.com/3d-models/structure-of-liquid-water-bbf17bb125f440d5ab2c71af13e5e6eb) | Justus Mutanen | CC BY 4.0 |
| `trees.glb` | [Low Poly Tree Scene Free](https://sketchfab.com/3d-models/low-poly-tree-scene-free-89daa5e21f0d4f08a59dba0d566e88bd) | Nicholas-3D | CC BY 4.0 |
| `plants.glb` | [Plants Asset Set](https://sketchfab.com/3d-models/plants-asset-set-2edf52774f4d4cde8d8c3a19b8dda205) | Em Marshall | CC BY 4.0 |

*Modifications in ScienceXplor:* Red/orange/yellow magma-hued pixels across the `map` and `emissiveMap` textures of `water-cycle.glb` are scanned and repainted at runtime on an offscreen canvas into natural slate sedimentary bedrock (plus a thin slate underside cap mesh), and additional animated clouds, trees, rain/vapor shaders, volumetric sun rays, and subsurface groundwater flow ribbons are layered programmatically in Three.js.

## 2. Shared Solar Surface Texture

- **File:** `assets/solar-system/textures/sun.webp`
- **Source:** [Solar System Scope](https://www.solarsystemscope.com/textures/) (via Wikimedia Commons)
- **License:** [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)

## 3. 2D Cross-Section Scientific Diagrams (`assets/water-cycle/2d/`, 364 KB total)

| File | Title & Source | Creator | License |
|------|----------------|---------|---------|
| `usgs-water-cycle.jpg` | [The Natural Water Cycle (no text)](https://commons.wikimedia.org/wiki/File:Watercycle-notext.jpg) | U.S. Geological Survey (John Evans, Howard Perlman) | Public Domain (PD-USGov) |
| `water-cycle-diagram.svg` | [Water cycle diagram](https://commons.wikimedia.org/wiki/File:Water_cycle_diagram.svg) | Wikimedia Commons community vectorization (based on UPGro student resource) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

*`water-cycle-diagram.svg` adds an explicit `viewBox="0 0 1600 1000"` attribute (replacing `height="1e3"` with `height="1000"`) for reliable responsive rendering and remains under CC BY-SA 4.0; displayed beneath a separate interactive HTML/SVG hotspot overlay.*

## 4. Stage Illustration SVGs (`assets/water-cycle/svg/`, 80 KB total)

- **Files:** `evaporation.svg`, `trees.svg`, `cloud.svg`, `rain.svg`, `groundwater.svg`, `river.svg`, `ocean.svg`, `snow.svg`, `lake.svg`, `glacier.svg`
- **Source:** [Maninae/follow-the-drop](https://github.com/Maninae/follow-the-drop) (handcrafted SVG fallback scene set — *not* the repository's AI-painted PNG assets)
- **License:** [MIT License](https://github.com/Maninae/follow-the-drop/blob/main/LICENSE)

## 5. 3D Rendering Library

- **Library:** Vendored Three.js `0.172.0` (`assets/vendor/three/`)
- **License:** MIT License (`assets/vendor/three/LICENSE`)

## 6. Scientific Data References

- [USGS Water Science School — The Water Cycle](https://www.usgs.gov/water-science-school/science/water-cycle)
- [USGS — How Much Water is There on Earth?](https://www.usgs.gov/water-science-school/science/how-much-water-there-earth) (data compiled from Igor Shiklomanov, 1993)
- [USGS — Evapotranspiration and the Water Cycle](https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle)
- [USGS — Infiltration and the Water Cycle](https://www.usgs.gov/water-science-school/science/infiltration-and-water-cycle)
- [NASA Earth Observatory — The Water Cycle](https://science.nasa.gov/earth/earth-observatory/the-water-cycle/)
- [NOAA National Weather Service — Hydrologic Cycle](https://www.weather.gov/jetstream/hydro)
