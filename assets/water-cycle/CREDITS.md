# ScienceXplor Interactive 2D Water Cycle Lab — Assets, Sources & Licenses

No AI-generated images, AI illustrations, or AI-generated models are used in the Water Cycle experience. All externally sourced diagrams and stage illustrations come from freely licensed human-created or public-domain scientific sources.

*Note on Architecture:* Following the Master Development Task requirement to keep the Water Cycle a pure **2D animated educational experience**, the previous 3D cutaway diorama (`.glb` models, `water-scene.js`, and `molecule-viewer.js`) was removed (`8.67 MiB` saved).

## 1. Externally Sourced 2D Cross-Section Scientific Diagrams (`assets/water-cycle/2d/`, 371 KB total)

| File | Title & Source | Creator | License |
|------|----------------|---------|---------|
| `usgs-water-cycle.jpg` | [The Natural Water Cycle (no text)](https://commons.wikimedia.org/wiki/File:Watercycle-notext.jpg) | U.S. Geological Survey (John Evans, Howard Perlman) | Public Domain (PD-USGov) |
| `water-cycle-diagram.svg` | [Water cycle diagram](https://commons.wikimedia.org/wiki/File:Water_cycle_diagram.svg) | Wikimedia Commons community vectorization (based on UPGro student resource) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

*`water-cycle-diagram.svg` adds an explicit `viewBox="0 0 1600 1000"` attribute (replacing `height="1e3"` with `height="1000"`) for reliable responsive rendering and remains under CC BY-SA 4.0; displayed beneath a separate interactive HTML/SVG hotspot overlay.*

## 2. Externally Sourced Stage Illustration SVGs (`assets/water-cycle/svg/`, 70.6 KB total)

- **Files:** `evaporation.svg`, `trees.svg`, `cloud.svg`, `rain.svg`, `groundwater.svg`, `river.svg`, `ocean.svg`, `snow.svg`, `lake.svg`, `glacier.svg`
- **Source:** [Maninae/follow-the-drop](https://github.com/Maninae/follow-the-drop) (handcrafted SVG fallback scene set — *not* the repository's AI-painted PNG assets)
- **License:** [MIT License](https://github.com/Maninae/follow-the-drop/blob/main/LICENSE)

## 3. Native Technical Fallback Animations (Transparent Disclosure)

- **Default `Animated Landscape` view** (`assets/water-cycle/js/engine/diagram-2d.js`): Hand-authored native SVG watershed geometry paired with CSS keyframe animations (rotating solar rays, drifting clouds, swaying trees, ocean waves, stream & aquifer dashes) and a real-time HTML5 Canvas 2D particle engine (evaporation vapor, transpiration mist, rain streaks, alpine snowflakes, runoff droplets, soil infiltration, and aquifer flow).
- **USGS overlay:** Native SVG animated streams positioned over the Public Domain USGS diagram.
- These procedural SVG/CSS/Canvas techniques are implemented strictly as technical fallbacks where freely licensed, cohesive, pre-animated multi-layer watershed Lottie/SVG files were unavailable. They are **not** presented as externally sourced models.

## 4. Scientific Data References

- [USGS Water Science School — The Water Cycle](https://www.usgs.gov/water-science-school/science/water-cycle)
- [USGS — How Much Water is There on Earth?](https://www.usgs.gov/water-science-school/science/how-much-water-there-earth) (data compiled from Igor Shiklomanov, 1993)
- [USGS — Evapotranspiration and the Water Cycle](https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle)
- [USGS — Infiltration and the Water Cycle](https://www.usgs.gov/water-science-school/science/infiltration-and-water-cycle)
- [USGS — Groundwater and the Water Cycle](https://www.usgs.gov/water-science-school/science/groundwater-flow-and-water-cycle)
- [NASA Earth Observatory — The Water Cycle](https://science.nasa.gov/earth/earth-observatory/the-water-cycle/)
- [NOAA National Weather Service — Hydrologic Cycle](https://www.weather.gov/jetstream/hydro)
