# ScienceXplor

ScienceXplor is an interactive, responsive visual science exploration platform covering **10 foundational modules** across **Space & Physics** and **Earth & Life**. Built with pure HTML5, CSS3, and vanilla JavaScript, it requires no build step or runtime dependencies.

## Features

- **Curved Orbital Topic Carousel** — Prominent, full-bleed subject-matched cards with smooth inertia dragging, perspective `clip-path` geometry, hover pause, Prev/Next single-pointer controls, and keyboard Arrow-key navigation.
- **WebGL Orbital Starfield** — Lightweight GPU-accelerated WebGL1 particle backdrop with a Canvas 2D fallback, subtle pointer parallax, drag-velocity response, and full `prefers-reduced-motion` support.
- **Subject-Matched Scientific Imagery** — Ten custom high-resolution (`1152×864`, 4:3) WebP visuals tailored directly to each module title and optimized for fast delivery (1.39 MB total).
- **Synchronized Catalog, Filtering & Search** — Filter across *All*, *Space & Physics*, and *Earth & Life* from the navigation bar, toolbar tabs, or live search input with `aria-live` count updates and an empty-state reset.
- **10 Complete Module Pages** — Every carousel card and catalog tile opens a dedicated page (`topics/<slug>.html`) featuring key scientific measurements, core equations, four concise concept guides, a reading progress bar, and prev/next navigation.
- **Interactive Knowledge Checks** — Each module includes a 3-question quiz with instant explanations, score tracking, retry support, and browser-local (`localStorage`) completion badges reflected back on the main catalog.
- **Accessibility & Security** — Skip link, WCAG-conscious contrast, visible keyboard focus rings, responsive mobile navigation drawer, Content Security Policy headers, and safe DOM rendering (`textContent`).

## Modules Included

| # | Module | Discipline | Key Formula / Theme |
|---|--------|------------|---------------------|
| 01 | Solar System | Space & Physics | Kepler's Third Law |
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
├── index.html                  # Main showcase, carousel, catalog & about section
├── styles.css                  # Deep Observatory design system & responsive layout
├── app.js                      # Carousel physics, WebGL starfield, filters & search
├── package.json                # Convenience scripts for local serving & tests
├── assets/
│   ├── css/topic.css           # Shared topic page layout & quiz styles
│   ├── js/topics-data.js       # Canonical dataset for all 10 modules
│   ├── js/topic-page.js        # Interactive quiz, progress bar & module storage
│   └── images/
│       ├── favicon.svg         # Brand orbital icon
│       └── *.webp              # 10 optimized 1152×864 scientific visuals
├── topics/                     # 10 complete semantic HTML module pages
└── tests/
    ├── smoke_test.mjs          # Zero-dependency asset, link & content verification
    └── e2e_playwright.py       # Headless Chromium desktop/tablet/mobile E2E checks
```

## Technologies Used

- **HTML5** — Semantic markup, Open Graph metadata, CSP headers, ARIA landmarks
- **CSS3** — Custom properties, responsive CSS Grid/Flexbox, `aspect-ratio`, reduced-motion media queries
- **Vanilla JavaScript** — WebGL1 particle shaders with Canvas 2D fallback, Web Animations API, `localStorage` persistence
- **Typography** — Space Grotesk, Inter, and JetBrains Mono (via Google Fonts)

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

Then open `http://localhost:8000` in your browser.

## Verification

Run the static integrity checks and (if Playwright and Chromium are installed) the headless browser E2E suite:

```bash
npm test
npm run test:e2e
```
