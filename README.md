# ScienceXplor

[![Visit Live Site](https://img.shields.io/badge/Live%20Site-GitHub%20Pages-2ea44f?style=flat-square&logo=github)](https://ariomen9670-create.github.io/sciencexplor/)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%20Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-0.172.0-000000?style=flat-square&logo=three.js&logoColor=white)

ScienceXplor is an interactive, responsive visual science exploration platform covering **10 foundational modules** across **Space & Physics** and **Earth & Life**. Built with pure HTML5, CSS3, and vanilla JavaScript, it requires no build step or runtime dependencies.

**Visit Site:** [https://ariomen9670-create.github.io/sciencexplor/](https://ariomen9670-create.github.io/sciencexplor/)

## Table of Contents

- [Features](#features)
- [Modules Included](#modules-included)
- [Project Structure](#project-structure)
- [Technologies Used](#technologies-used)
- [Assets & Attribution](#assets--attribution)
- [Getting Started](#getting-started)
- [Verification](#verification)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

## Features

- **Curved Orbital Topic Carousel** — Prominent, full-bleed subject-matched cards with smooth inertia dragging, perspective `clip-path` geometry, hover pause, Prev/Next single-pointer controls, and keyboard Arrow-key navigation.
- **WebGL Orbital Starfield** — Lightweight GPU-accelerated WebGL1 particle backdrop with a Canvas 2D fallback, subtle pointer parallax, drag-velocity response, and full `prefers-reduced-motion` support.
- **Subject-Matched Scientific Imagery** — Ten custom high-resolution (`1152×864`, 4:3) WebP visuals tailored directly to each module title and optimized for fast delivery (1.39 MB total).
- **Synchronized Catalog, Filtering & Search** — Filter across *All*, *Space & Physics*, and *Earth & Life* from the navigation bar, toolbar tabs, or live search input with `aria-live` count updates and an empty-state reset.
- **10 Complete Module Pages** — Every carousel card and catalog tile opens a dedicated page (`topics/<slug>.html`) featuring key scientific measurements, core equations, four concise concept guides, a reading progress bar, and prev/next navigation.
- **Interactive 3D Solar System Planetarium** — Clicking the **Solar System** card launches `topics/solar-system.html`, a real-time Three.js digital planetarium with the Sun anchored on the left (`Sun → Mercury → Venus → Earth → Mars → Jupiter → Saturn → Uranus → Neptune`), real planetary textures, Saturn's tilted rings, an `InstancedMesh` asteroid belt, **19 named moons**, **8 human spacecraft & probes** (with an interactive 360° viewer for 7 official NASA Public Domain `.glb` models), **Distances & Planet A/B comparison** (km, AU, light travel time), **Compare Sizes** (true shared linear mean-diameter comparison for any two bodies plus an **All Planets Lineup** with Sun/Jupiter reference modes and small-body visibility markers), **Hidden Facts**, a **13-stop Guided Tour**, live search, and **India's Journey Beyond Earth — ISRO Space Achievements** timeline.
- **Interactive 2D Water Cycle Lab** — Clicking the **Water Cycle** card launches `topics/water-cycle.html`, a pure **2D animated** daytime science-museum experience with three cohesive 2D views (**Animated Landscape** with native SVG geometry + live Canvas 2D particle hydrology, **USGS Natural Diagram** with animated overlays, and **Wikimedia CC BY-SA 4.0 Vector Cross-Section**), **7 interactive clickable stages**, a **10-step Guided Tour**, **Climate sliders** (Sun's Heat, Humidity, Wind), **USGS Water Distribution & Hidden Facts**, **Process Comparisons**, searchable **Glossary + Groundwater overview**, and a **Knowledge Check Quiz**.
- **Interactive 3D Photosynthesis Lab** — Clicking the **Photosynthesis** card launches `topics/photosynthesis.html`, a bright botanical Three.js conservatory featuring a **Poly Haven CC0** potted plant model (`potted_plant_02`), interactive **Whole Plant / Leaf Cutaway / Chloroplast Inside / 3D Molecules** views (with exact **NCBI PubChem Public Domain** coordinates for H₂O, CO₂, O₂, and Glucose plus **Wikimedia Commons CC BY-SA 3.0** leaf & chloroplast diagrams), 6 animated stages, an interactive balanced equation (`6CO₂ + 6H₂O + light energy → C₆H₁₂O₆ + 6O₂`), a **Limiting-Factor Experiment Lab** with live saturation curve, Guided Tour, Hidden Facts, Respiration comparison, Glossary, and Quiz.
- **Interactive 3D Gravity & Motion Physics Lab** — Clicking the **Gravity & Motion** card launches `topics/gravity-motion.html`, a dark precision Three.js laboratory with **10 SI-unit physics simulations** (Universal Gravitation `F = Gm₁m₂/r²`, Planet Gravity across 7 worlds, Newton's 1st/2nd/3rd Laws, Free Fall vacuum vs RK4 air drag, Projectile Motion ideal vs RK4 drag, Velocity Verlet Orbital Motion with the NASA `iss.glb` model, Friction, Inclined Plane, and RK4 Pendulum), **Poly Haven CC0** props (`food_apple_01`, `baseball_01`, `cardboard_box_01`), live Canvas 2D Position/Velocity/Acceleration plots, Hidden Facts, Glossary, and Quiz.
- **Interactive Knowledge Checks** — Each module (including all four interactive labs via integrated Quiz modals) includes a 3-question quiz with instant explanations, score tracking, retry support, and browser-local (`localStorage`) completion badges reflected back on the main catalog.
- **Accessibility & Security** — Skip link, WCAG-conscious contrast, visible keyboard focus rings, modal Tab focus traps, responsive mobile navigation drawer, strict Content Security Policy headers (`script-src 'self'`), and safe DOM rendering (`textContent`).

## Modules Included

| # | Module | Discipline | Key Formula / Theme |
|---|--------|------------|---------------------|
| 01 | Solar System | Space & Physics | Interactive 3D Planetarium (8 Planets, Compare Sizes, 19 Moons, 8 Probes, ISRO) |
| 02 | Water Cycle | Earth & Life | Interactive 2D Animated Lab (7 Stages, Guided Tour, USGS & Vector Diagrams) |
| 03 | Photosynthesis | Earth & Life | Interactive 3D Botanical Lab (Plant, Leaf, Chloroplast, PubChem Molecules, Limiting Factors) |
| 04 | Human Body | Earth & Life | Cardiac Output Equation |
| 05 | Atoms & Elements | Space & Physics | Atomic Mass Number |
| 06 | Electricity & Circuits | Space & Physics | Ohm's Law & Power |
| 07 | Gravity & Motion | Space & Physics | Interactive 3D Physics Lab (10 SI Experiments, RK4/Verlet Solvers, Live Graphs) |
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
│   ├── water-cycle/                  # Pure 2D Water Cycle engine, USGS/Wikimedia diagrams & MIT SVGs
│   ├── photosynthesis/               # 3D Photosynthesis lab, CC0 plant glTF, PubChem SDFs & Wikimedia SVGs
│   └── gravity-motion/               # 3D Physics Lab, SI solvers, CC0 props & live Canvas 2D plotter
├── topics/
│   ├── solar-system.html             # Dedicated interactive 3D Solar System experience
│   ├── water-cycle.html              # Dedicated interactive 2D Water Cycle Lab
│   ├── photosynthesis.html           # Dedicated interactive 3D Photosynthesis Lab
│   ├── gravity-motion.html           # Dedicated interactive 3D Gravity & Motion Physics Lab
│   └── *.html                        # 6 semantic HTML module pages with quizzes
└── tests/
    ├── smoke_test.mjs                # Zero-dependency asset, link & content verification
    ├── e2e_playwright.py             # Headless Chromium desktop/tablet/mobile E2E checks
    ├── e2e_solar_3d.py               # 3D Solar System, Compare Sizes, GLB, ISRO & mobile E2E
    ├── e2e_water_cycle.py            # Pure 2D Water Cycle, 3 views, Tour, Quiz & mobile E2E
    ├── e2e_photosynthesis.py         # 3D Photosynthesis, views, equation, limiting-factor lab & mobile E2E
    └── e2e_gravity_motion.py         # 3D Gravity & Motion, 10 experiments, graphs, table & mobile E2E
```

## Technologies Used

- **HTML5** — Semantic markup, Open Graph metadata, strict CSP headers, ARIA landmarks
- **CSS3** — Custom properties, solid tactile button design system, responsive CSS Grid/Flexbox, `aspect-ratio`, reduced-motion media queries
- **Vanilla JavaScript (ES Modules)** — WebGL1 starfield with Canvas 2D fallback, Three.js `0.172.0` (Solar System, Photosynthesis & Gravity & Motion), Canvas 2D particle hydrology & live physics graphing, `localStorage` persistence
- **Typography** — Space Grotesk, Inter, and JetBrains Mono (via Google Fonts)

## Assets & Attribution

No AI-generated planetary images, water cycle illustrations, botanical/physics models, or diagrams are used inside the four interactive labs. See each lab's `CREDITS.md` for full licensing and transparent schematic/proxy fallback disclosures:

- **Solar System Models & Textures** — NASA 3D Resources (Public Domain), Solar System Scope (**CC BY 4.0**), ISRO via Wikimedia Commons (**GODL-India**)
- **Water Cycle Diagrams & Stage Illustrations** — USGS Natural Water Cycle (**Public Domain**), Wikimedia Commons vector diagram (**CC BY-SA 4.0**), `Maninae/follow-the-drop` handcrafted SVG set (**MIT**), plus disclosed native SVG/CSS/Canvas fallback
- **Photosynthesis Models, Molecules & Diagrams** — Poly Haven `potted_plant_02` (**CC0 1.0**), NCBI PubChem 3D SDF structures (**Public Domain**), Wikimedia Commons leaf & chloroplast diagrams (**CC BY-SA 3.0**), plus disclosed schematic 3D cutaways
- **Gravity & Motion Props & Spacecraft** — Poly Haven `food_apple_01`, `baseball_01`, `cardboard_box_01` (**CC0 1.0**), NASA `iss.glb` (**Public Domain**), Solar System Scope planet textures (**CC BY 4.0**), plus disclosed mathematical physics proxies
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

Then open `http://localhost:8000` in your browser (note: ES modules and GLB/glTF loading require HTTP rather than `file://`).

## Verification

Run the static integrity checks and (if Playwright and Chromium are installed) the headless browser E2E suites sequentially:

```bash
npm test
npm run test:e2e
npm run test:solar
npm run test:water
npm run test:photo
npm run test:physics
```

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feature/your-module`).
2. Follow the existing strict CSP (`script-src 'self'`) and safe DOM rendering patterns (`textContent`).
3. Add or update attribution entries in each lab's `CREDITS.md` for any third-party media assets.
4. Run `npm test` (and the relevant Playwright suite if applicable) before opening a pull request.

## License

`package.json` declares `"license": "MIT"`, though no standalone `LICENSE` file is currently present in the repository root. Third-party models, textures, diagrams, and Three.js (`0.172.0`, MIT) remain governed by their respective licenses listed in each interactive lab's `CREDITS.md`.

## Author

**Lalit Kumar** — [@ariomen9670-create](https://github.com/ariomen9670-create)

