# ScienceXplor

ScienceXplor is an interactive, responsive visual science exploration platform covering **10 foundational modules** across **Space & Physics** and **Earth & Life**. Built with pure HTML5, CSS3, and vanilla JavaScript, it requires no build step or runtime dependencies.

## Features

- **Curved Orbital Topic Carousel** — Prominent, full-bleed subject-matched cards with smooth inertia dragging, perspective `clip-path` geometry, hover pause, Prev/Next single-pointer controls, and keyboard Arrow-key navigation.
- **WebGL Orbital Starfield** — Lightweight GPU-accelerated WebGL1 particle backdrop with a Canvas 2D fallback, subtle pointer parallax, drag-velocity response, and full `prefers-reduced-motion` support.
- **Subject-Matched Scientific Imagery** — Ten custom high-resolution (`1152×864`, 4:3) WebP visuals tailored directly to each module title and optimized for fast delivery (1.39 MB total).
- **Synchronized Catalog, Filtering & Search** — Filter across *All*, *Space & Physics*, and *Earth & Life* from the navigation bar, toolbar tabs, or live search input with `aria-live` count updates and an empty-state reset.
- **10 Complete Module Pages** — Every carousel card and catalog tile opens a dedicated page (`topics/<slug>.html`) featuring key scientific measurements, core equations, four concise concept guides, a reading progress bar, and prev/next navigation.
- **Interactive 3D Solar System Planetarium** — Clicking the **Solar System** card launches `topics/solar-system.html`, a real-time Three.js digital planetarium with the Sun anchored on the left (`Sun → Mercury → Venus → Earth → Mars → Jupiter → Saturn → Uranus → Neptune`), real planetary textures, Saturn's tilted rings, an `InstancedMesh` asteroid belt, **19 named moons**, **8 human spacecraft & probes** (with an interactive 360° viewer for 7 official NASA Public Domain `.glb` models), **Distances & Planet A/B comparison** (km, AU, light travel time), **Compare Sizes** (true shared linear mean-diameter comparison for any two bodies plus an **All Planets Lineup** with Sun/Jupiter reference modes and small-body visibility markers), **Hidden Facts**, a **13-stop Guided Tour**, live search, and **India's Journey Beyond Earth — ISRO Space Achievements** timeline.
- **Interactive 2D Water Cycle Lab** — Clicking the **Water Cycle** card launches `topics/water-cycle.html`, a pure **2D animated** daytime science-museum experience with three cohesive 2D views (**Animated Landscape** with native SVG geometry + live Canvas 2D particle hydrology, **USGS Natural Diagram** with animated overlays, and **Wikimedia CC BY-SA 4.0 Vector Cross-Section**), **7 interactive clickable stages**, a **10-step Guided Tour**, **Climate sliders** (Sun's Heat, Humidity, Wind), **USGS Water Distribution & Hidden Facts**, **Process Comparisons**, searchable **Glossary + Groundwater overview**, and a **Knowledge Check Quiz**.
- **Interactive Knowledge Checks** — Each module (including both interactive labs via integrated Quiz modals) includes a 3-question quiz with instant explanations, score tracking, retry support, and browser-local (`localStorage`) completion badges reflected back on the main catalog.
- **Accessibility & Security** — Skip link, WCAG-conscious contrast, visible keyboard focus rings, modal Tab focus traps, responsive mobile navigation drawer, strict Content Security Policy headers (`script-src 'self'`), and safe DOM rendering (`textContent`).

## Modules Included

| # | Module | Discipline | Key Formula / Theme |
|---|--------|------------|---------------------|
| 01 | Solar System | Space & Physics | Interactive 3D Planetarium (8 Planets, Compare Sizes, 19 Moons, 8 Probes, ISRO) |
| 02 | Water Cycle | Earth & Life | Interactive 2D Animated Lab (7 Stages, Guided Tour, USGS & Vector Diagrams) |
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
│   ├── solar-system/                 # 3D Solar System engine, Compare Sizes, NASA GLBs, textures & ISRO photos
│   └── water-cycle/
│       ├── CREDITS.md                # Asset attribution, fallback disclosures & USGS/NASA/NOAA refs
│       ├── css/water-cycle.css       # Bright daytime science-museum stylesheet (solid buttons)
│       ├── js/data/                  # Deep-frozen stages, facts, distribution & glossary data
│       ├── js/engine/                # Pure 2D animated watershed SVG/Canvas & diagram switcher
│       ├── js/ui/                    # Safe DOM panel renderers & controller
│       ├── 2d/                       # USGS Public Domain diagram & Wikimedia CC BY-SA 4.0 SVG
│       └── svg/                      # 10 MIT handcrafted stage illustration SVGs
├── topics/
│   ├── solar-system.html             # Dedicated interactive 3D Solar System experience
│   ├── water-cycle.html              # Dedicated interactive 2D Water Cycle Lab
│   └── *.html                        # 8 semantic HTML module pages with quizzes
└── tests/
    ├── smoke_test.mjs                # Zero-dependency asset, link & content verification
    ├── e2e_playwright.py             # Headless Chromium desktop/tablet/mobile E2E checks
    ├── e2e_solar_3d.py               # 3D Solar System, Compare Sizes, GLB, ISRO & mobile E2E
    └── e2e_water_cycle.py            # Pure 2D Water Cycle, 3 views, Tour, Quiz & mobile E2E
```

## Technologies Used

- **HTML5** — Semantic markup, Open Graph metadata, strict CSP headers, ARIA landmarks
- **CSS3** — Custom properties, solid tactile button design system, responsive CSS Grid/Flexbox, `aspect-ratio`, reduced-motion media queries
- **Vanilla JavaScript (ES Modules)** — WebGL1 starfield with Canvas 2D fallback, Three.js `0.172.0` (Solar System only), Canvas 2D hydrology particle engine (Water Cycle), `localStorage` persistence
- **Typography** — Space Grotesk, Inter, and JetBrains Mono (via Google Fonts)

## Assets & Attribution

No AI-generated planetary images, water cycle illustrations, or 3D models are used inside the Solar System or Water Cycle experiences. See [assets/solar-system/CREDITS.md](assets/solar-system/CREDITS.md) and [assets/water-cycle/CREDITS.md](assets/water-cycle/CREDITS.md) for full licensing and transparent fallback disclosures:

- **Solar System Models & Textures** — NASA 3D Resources (Public Domain), Solar System Scope (**CC BY 4.0**), ISRO via Wikimedia Commons (**GODL-India**)
- **Water Cycle Diagrams & Stage Illustrations** — USGS Natural Water Cycle (**Public Domain**), Wikimedia Commons vector diagram (**CC BY-SA 4.0**), `Maninae/follow-the-drop` handcrafted SVG set (**MIT**), plus native SVG/CSS/Canvas animation fallback disclosed in `CREDITS.md`
- **3D Engine (Solar System)** — Three.js `0.172.0`, **MIT License**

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
npm run test:water
```
