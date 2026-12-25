# ScienceXplor

ScienceXplor is an interactive, responsive visual science exploration platform covering **10 foundational modules** across **Space & Physics** and **Earth & Life**. Built with pure HTML5, CSS3, and vanilla JavaScript, it requires no build step or runtime dependencies.

## Features

- **Curved Orbital Topic Carousel** — Prominent, full-bleed subject-matched cards with smooth inertia dragging, perspective `clip-path` geometry, hover pause, Prev/Next single-pointer controls, and keyboard Arrow-key navigation.
- **WebGL Orbital Starfield** — Lightweight GPU-accelerated WebGL1 particle backdrop with a Canvas 2D fallback, subtle pointer parallax, drag-velocity response, and full `prefers-reduced-motion` support.
- **Subject-Matched Scientific Imagery** — Ten custom high-resolution (`1152×864`, 4:3) WebP visuals tailored directly to each module title and optimized for fast delivery (1.39 MB total).
- **Synchronized Catalog, Filtering & Search** — Filter across *All*, *Space & Physics*, and *Earth & Life* from the navigation bar, toolbar tabs, or live search input with `aria-live` count updates and an empty-state reset.
- **10 Complete Module Pages** — Every carousel card and catalog tile opens a dedicated page (`topics/<slug>.html`) featuring key scientific measurements, core equations, four concise concept guides, a reading progress bar, and prev/next navigation.
- **Interactive 3D Solar System Planetarium** — Clicking the **Solar System** card launches `topics/solar-system.html`, a real-time Three.js digital planetarium with the Sun anchored on the left (`Sun → Mercury → Venus → Earth → Mars → Jupiter → Saturn → Uranus → Neptune`), real planetary textures, Saturn's tilted rings, an `InstancedMesh` asteroid belt, **19 named moons**, **8 human spacecraft & probes** (with an interactive 360° viewer for 7 official NASA Public Domain `.glb` models), **Distances & Planet A/B comparison** (km, AU, light travel time), **Hidden Facts + Fact of the Day**, a **13-stop Guided Tour**, live search, and **India's Journey Beyond Earth — ISRO Space Achievements** timeline.
- **Interactive Knowledge Checks** — Each module (including the 3D Solar System's integrated Quiz modal) includes a 3-question quiz with instant explanations, score tracking, retry support, and browser-local (`localStorage`) completion badges reflected back on the main catalog.
- **Accessibility & Security** — Skip link, WCAG-conscious contrast, visible keyboard focus rings, responsive mobile navigation drawer, strict Content Security Policy headers (`script-src 'self'`), and safe DOM rendering (`textContent`).

## Modules Included

| # | Module | Discipline | Key Formula / Theme |
|---|--------|------------|---------------------|
| 01 | Solar System | Space & Physics | Interactive 3D Planetarium (8 Planets, 19 Moons, 8 Probes, ISRO) |
| 02 | Water Cycle | Earth & Life | Watershed Water Balance |
| 03 | Photosynthesis | Earth & Life | Balanced Light-Fixation Equation |
| 04 | Human Body | Earth & Life | Cardiac Output Equation |
| 05 | Atoms & Elements | Space & Physics | Atomic Mass Number |
| 06 | Electricity & Circuits | Space & Physics | Ohm's Law & Power |
| 07 | Gravity & Motion | Space & Physics | Newton's Universal Gravitation |
| 08 | Volcanoes & Earth | Earth & Life | Magma Viscosity Drivers |
| 09 | DNA & Genetics | Earth & Life | Chargaff Base-Pairing Rule |
| 10 | Sound & Waves | Space & Physics | Fundamental Wave Equation |

## Project Structure

```text
sciencexplor/
├── index.html                        # Main showcase, carousel, catalog & about section
├── styles.css                        # Deep Observatory design system & responsive layout
├── app.js                            # Carousel physics, WebGL starfield, filters & search
├── package.json                      # Convenience scripts for local serving & tests
├── assets/
│   ├── css/topic.css                 # Shared topic page layout & quiz styles
│   ├── js/topics-data.js             # Canonical dataset for all 10 modules
│   ├── js/topic-page.js              # Interactive quiz, progress bar & module storage
│   ├── images/                       # Brand favicon.svg + 10 optimized 1152×864 visuals
│   ├── vendor/three/                 # Vendored Three.js 0.172.0 (MIT) for offline/strict-CSP ESM
│   └── solar-system/
│       ├── CREDITS.md                # Full asset attribution & scientific references
│       ├── css/solar-system.css      # 3D planetarium dark-space HUD & responsive styles
│       ├── js/data/                  # Deep-frozen bodies, spacecraft, ISRO & hidden-facts datasets
│       ├── js/engine/                # Three.js solar scene & lazy GLB spacecraft viewer
│       ├── js/ui/                    # Safe DOM panel renderers & HUD controller
│       ├── models/                   # 7 NASA 3D Resources GLB models (pre-decoded, Public Domain)
│       ├── textures/                 # 14 Solar System Scope 2K WebP/PNG textures (CC BY 4.0)
│       └── isro/                     # 5 ISRO mission photos (GODL-India, WebP)
├── topics/
│   ├── solar-system.html             # Dedicated interactive 3D Solar System experience
│   └── *.html                        # 9 semantic HTML module pages with quizzes
└── tests/
    ├── smoke_test.mjs                # Zero-dependency asset, link & content verification
    ├── e2e_playwright.py             # Headless Chromium desktop/tablet/mobile E2E checks
    └── e2e_solar_3d.py               # 3D Solar System WebGL, GLB, ISRO & mobile E2E suite
```

## Technologies Used

- **HTML5** — Semantic markup, Open Graph metadata, strict CSP headers, ARIA landmarks
- **CSS3** — Custom properties, glassmorphism HUD, responsive CSS Grid/Flexbox, `aspect-ratio`, reduced-motion media queries
- **Vanilla JavaScript (ES Modules)** — WebGL1 particle shaders with Canvas 2D fallback, Three.js `0.172.0` (`OrbitControls`, `GLTFLoader`, `InstancedMesh`, custom Fresnel/night-light shaders), `localStorage` persistence
- **Typography** — Space Grotesk, Inter, and JetBrains Mono (via Google Fonts)

## 3D Assets & Attribution

No AI-generated planetary images or 3D models are used inside the 3D Solar System experience. See [assets/solar-system/CREDITS.md](assets/solar-system/CREDITS.md) for complete licensing and scientific references:

- **Spacecraft 3D Models** — NASA 3D Resources (Public Domain), Draco pre-decoded offline for strict `script-src 'self'` CSP
- **Planetary & Milky Way Textures** — Solar System Scope (`solarsystemscope.com`), **CC BY 4.0**
- **ISRO Mission Photos** — Indian Space Research Organisation via Wikimedia Commons, **GODL-India**
- **3D Engine** — Three.js `0.172.0`, **MIT License**

## Getting Started

No installation or bundler is required. Serve the project with any static HTTP server:

```bash
git clone https://github.com/ariomen9670-create/sciencexplor.git
cd sciencexplor

# Using Python 3
python3 -m http.server 8000

# Or via npm script
npm run dev
```

Then open `http://localhost:8000` in your browser (note: ES modules and GLB loading require HTTP rather than `file://`).

## Verification

Run the static integrity checks and (if Playwright and Chromium are installed) the headless browser E2E suites:

```bash
npm test
npm run test:e2e
npm run test:solar
```
