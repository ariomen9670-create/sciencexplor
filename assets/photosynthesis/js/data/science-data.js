/* ScienceXplor — Verified Photosynthesis Educational Dataset
 * Sources: OpenStax Biology 2e (Ch. 8), NASA Earth Observatory, UC Berkeley / Britannica.
 */

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.keys(value).forEach((k) => deepFreeze(value[k]));
  }
  return value;
}

export const PLANT_PARTS = deepFreeze([
  {
    id: 'sun',
    name: 'Sunlight (Radiant Energy)',
    role: 'Primary energy source (~430 nm blue & ~660 nm red peak absorption)',
    summary: 'Solar photons strike leaf pigments to kick off the light-dependent reactions. Chlorophyll reflects green wavelengths (~550 nm), giving healthy foliage its color.',
    cameraPos: [-3.4, 3.8, 4.4],
    target: [-2.0, 2.5, 0],
    color: '#d97706',
  },
  {
    id: 'leaves',
    name: 'Leaves (Solar Collectors)',
    role: 'Broad, flat blades maximizing light capture and gas exchange',
    summary: 'Most photosynthesis occurs inside mesophyll cells packed with chloroplasts beneath a transparent waxy cuticle and upper epidermis.',
    cameraPos: [0.3, 2.5, 3.2],
    target: [0, 1.45, 0],
    color: '#16a34a',
  },
  {
    id: 'stomata',
    name: 'Stomata & Guard Cells',
    role: 'Microscopic pores regulating CO₂ intake and O₂/water vapor exit',
    summary: 'Pairs of bean-shaped guard cells swell with water to open pores in daylight for carbon dioxide entry, then close during drought to limit water loss.',
    cameraPos: [1.4, 1.8, 2.5],
    target: [0.55, 1.25, 0.3],
    color: '#0d9488',
  },
  {
    id: 'stem',
    name: 'Stem (Xylem & Phloem)',
    role: 'Vascular highway for water upward and sugars downward',
    summary: 'Xylem vessels pull water and dissolved minerals upward from the roots driven by transpiration, while phloem distributes synthesized sucrose to roots, buds, and fruits.',
    cameraPos: [0.4, 1.4, 3.1],
    target: [0, 0.85, 0],
    color: '#0284c7',
  },
  {
    id: 'roots',
    name: 'Roots & Soil',
    role: 'Anchorage and osmosis-driven water & mineral uptake',
    summary: 'Fine root hairs expand surface area dramatically to absorb soil water by osmosis, feeding the continuous transpiration-cohesion column up through the xylem.',
    cameraPos: [0.2, 0.4, 3.8],
    target: [0, -0.35, 0],
    color: '#854d0e',
  },
  {
    id: 'chloroplast',
    name: 'Chloroplast Organelles',
    role: 'Cellular powerhouses housing photosynthesis',
    summary: 'A single leaf mesophyll cell contains roughly 20 to 100 chloroplasts. Switch to the Chloroplast Inside view to inspect thylakoids, grana, and the stroma.',
    cameraPos: [-1.1, 2.1, 2.8],
    target: [-0.45, 1.35, 0.25],
    color: '#15803d',
  },
]);

export const LEAF_LAYERS = deepFreeze([
  { id: 'cuticle', name: 'Waxy Cuticle', y: 1.55, color: '#a3e635', desc: 'Thin waterproof lipid layer secreted by epidermis cells that reduces uncontrolled water evaporation while letting sunlight pass cleanly through.' },
  { id: 'upper-epidermis', name: 'Upper Epidermis', y: 1.28, color: '#d9f99d', desc: 'Single tightly packed layer of mostly transparent cells (few or no chloroplasts) shielding inner photosynthetic tissue.' },
  { id: 'palisade', name: 'Palisade Mesophyll', y: 0.72, color: '#15803d', desc: 'Tall column-shaped cells packed densely with chloroplasts directly below the upper surface — the primary light-harvesting engine of the leaf.' },
  { id: 'vein', name: 'Vascular Bundle (Vein)', y: 0.12, color: '#0284c7', desc: 'Contains thick-walled xylem tubes delivering water upward and phloem sieve tubes exporting dissolved sugars out of the leaf.' },
  { id: 'spongy', name: 'Spongy Mesophyll', y: -0.22, color: '#4ade80', desc: 'Loosely arranged cells surrounded by air pockets so CO₂ diffuses smoothly from stomata up toward palisade cells and O₂ exits outward.' },
  { id: 'lower-epidermis', name: 'Lower Epidermis', y: -0.82, color: '#bef264', desc: 'Protective bottom cell layer housing the majority of stomatal pores on most terrestrial broadleaf plants.' },
  { id: 'stomata-pore', name: 'Guard Cells & Stoma', y: -0.96, color: '#0f766e', desc: 'Specialized paired guard cells containing chloroplasts control pore aperture — opening for CO₂ intake and releasing O₂ and water vapor.' },
]);

export const CHLOROPLAST_PARTS = deepFreeze([
  { id: 'outer-mem', name: 'Outer Membrane', desc: 'Smooth permeable outer lipid bilayer allowing small ions and metabolites to pass through porin channels into the intermembrane space.' },
  { id: 'inner-mem', name: 'Inner Membrane', desc: 'Selectively permeable barrier hosting transport proteins that tightly regulate sugars (triose phosphates), ATP, and metabolites entering/leaving the stroma.' },
  { id: 'stroma', name: 'Stroma (Aqueous Fluid)', desc: 'Enzyme-rich fluid filling the chloroplast interior where RuBisCO and the Calvin cycle convert CO₂, ATP, and NADPH into three-carbon G3P sugars.' },
  { id: 'thylakoids', name: 'Thylakoids', desc: 'Flattened internal membrane sacs housing chlorophyll, Photosystems I & II, the electron transport chain, and ATP synthase — site of light-dependent reactions.' },
  { id: 'grana', name: 'Grana (Stacks)', desc: 'Coin-like vertical stacks of thylakoids dramatically expanding membrane surface area for capturing photons and pumping protons (H⁺) to drive ATP production.' },
  { id: 'lamellae', name: 'Stroma Lamellae', desc: 'Tubular membrane bridges linking separate grana stacks so electrons, energy carriers, and structural proteins stay coordinated across the organelle.' },
]);

export const PROCESS_STAGES = deepFreeze([
  {
    id: 'light',
    order: 1,
    name: 'Light Absorption',
    view: 'plant',
    short: 'Light',
    summary: 'Chlorophyll a & b and carotenoid pigments absorb blue (430 nm) and red (660 nm) sunlight while reflecting green wavelengths.',
    detail: 'Photons excite electrons inside pigment antennae embedded in thylakoid membranes. This captured electromagnetic energy launches the entire biochemical cascade.',
  },
  {
    id: 'water',
    order: 2,
    name: 'Water Absorption',
    view: 'plant',
    short: 'Water Uptake',
    summary: 'Root hairs absorb soil water via osmosis and pull it upward through xylem vessels toward the leaves.',
    detail: 'Evaporation through stomata (transpiration) generates negative tension pulling a continuous hydrogen-bonded column of liquid water straight from roots to mesophyll cells.',
  },
  {
    id: 'co2',
    order: 3,
    name: 'CO₂ Intake',
    view: 'leaf',
    short: 'CO₂ Intake',
    summary: 'Atmospheric CO₂ diffuses inward through open stomata into spongy mesophyll air spaces and dissolves into cell walls.',
    detail: 'Guard cells regulate pore width dynamically: opening in sunlight for carbon intake and narrowing under heat or drought to prevent excessive dehydration.',
  },
  {
    id: 'light-rxn',
    order: 4,
    name: 'Light-Dependent Reactions',
    view: 'chloroplast',
    short: 'Thylakoids',
    summary: 'Inside thylakoid membranes, light energy splits H₂O (photolysis), releasing O₂ and charging ATP and NADPH.',
    detail: 'Water supplies replacement electrons to Photosystem II; excited electrons move along the electron transport chain, pumping H⁺ into the thylakoid lumen to power ATP synthase and reduce NADP⁺ to NADPH.',
  },
  {
    id: 'calvin',
    order: 5,
    name: 'Calvin Cycle (Stroma)',
    view: 'chloroplast',
    short: 'Calvin Cycle',
    summary: 'Enzyme RuBisCO fixes CO₂ inside the stroma, using ATP and NADPH across three phases to generate G3P.',
    detail: 'The Calvin cycle does NOT jump directly to glucose in one step: it cycles through (1) Carbon Fixation, (2) Reduction (producing 3-carbon G3P), and (3) Regeneration of RuBP. Two G3P molecules leave the cycle to build one glucose (C₆H₁₂O₆) through downstream synthesis.',
  },
  {
    id: 'outputs',
    order: 6,
    name: 'Outputs & Growth',
    view: 'plant',
    short: 'Outputs',
    summary: 'O₂ exits leaves via stomata while sugars fuel cellular respiration, starch storage, and structural cellulose.',
    detail: 'Roughly half of Earth’s oxygen comes from terrestrial plants and roughly half from marine phytoplankton. Synthesized sugars sustain nearly every food web on Earth.',
  },
]);

export const EQUATION_TERMS = deepFreeze([
  { id: 'co2', label: '6 CO₂', role: 'Reactant (Input)', moleculeKey: 'co2', note: 'Six carbon dioxide molecules diffuse in through stomata and provide all six carbon atoms in glucose.' },
  { id: 'plus1', label: '+', role: 'sep' },
  { id: 'h2o', label: '6 H₂O', role: 'Reactant (Input)', moleculeKey: 'h2o', note: 'Net water input (12 H₂O enter light reactions and 6 regenerate overall). Photolysis splits H₂O to release O₂.' },
  { id: 'plus2', label: '+', role: 'sep' },
  { id: 'light', label: 'light energy', role: 'Energy Driver', stageId: 'light', note: 'Photons absorbed mainly at 430 nm (blue) and 660 nm (red) supply the energy stored in chemical bonds.' },
  { id: 'arrow', label: '→', role: 'sep' },
  { id: 'glucose', label: 'C₆H₁₂O₆', role: 'Product (Output)', moleculeKey: 'glucose', note: 'Simplified net sugar output assembled indirectly from Calvin cycle G3P molecules.' },
  { id: 'plus3', label: '+', role: 'sep' },
  { id: 'o2', label: '6 O₂', role: 'Product (Output)', moleculeKey: 'o2', note: 'Molecular oxygen released exclusively from the oxygen atoms of split water molecules — not from CO₂.' },
]);

export const RESPIRATION_COMPARE = deepFreeze([
  { aspect: 'Overall Function', photo: 'Stores solar energy in organic sugars (anabolic)', resp: 'Releases stored energy from sugars as ATP (catabolic)' },
  { aspect: 'Primary Organelle', photo: 'Chloroplasts (plants, algae)', resp: 'Mitochondria (all eukaryotes, including plants!)' },
  { aspect: 'Inputs', photo: 'CO₂ + H₂O + light energy', resp: 'C₆H₁₂O₆ + O₂' },
  { aspect: 'Outputs', photo: 'C₆H₁₂O₆ + O₂', resp: 'CO₂ + H₂O + ATP energy' },
  { aspect: 'When It Happens', photo: 'Requires light (Calvin cycle pauses rapidly in dark)', resp: 'Continuously, day and night' },
]);

export const HIDDEN_FACTS = deepFreeze([
  { title: 'O₂ Comes From Water, Not CO₂', body: 'Isotope-tracing experiments with ¹⁸O proved that the breathable oxygen released by leaves originates completely from splitting H₂O during photolysis.' },
  { title: 'RuBisCO Is Earth’s Most Abundant Protein', body: 'Because it reacts slowly (~3 CO₂ molecules per second per active site), leaves pack huge amounts of RuBisCO into the chloroplast stroma.' },
  { title: 'Oceans Match Forests', body: 'Microscopic marine phytoplankton and cyanobacteria generate roughly 50% of global photosynthetic oxygen each year (NASA Earth Observatory).' },
  { title: 'Plants Also Breathe Oxygen', body: 'At night — and in roots underground at all times — plants perform cellular respiration, consuming O₂ and sugars to build ATP.' },
  { title: 'Autumn Colors Were Always There', body: 'Golden carotenoids sit hidden beside chlorophyll all summer and only appear when green chlorophyll breaks down in shorter, cooler days.' },
  { title: 'C4 & CAM Adaptations', body: 'Corn, sugarcane, cacti, and pineapples evolved specialized carbon-concentrating pathways to curb water loss in hot or arid climates.' },
]);

export const GLOSSARY = deepFreeze([
  { term: 'ATP & NADPH', def: 'Short-term energy and electron-carrying molecules generated by the light-dependent reactions to power the Calvin cycle.' },
  { term: 'Calvin Cycle', def: 'Light-independent reactions inside the stroma that fix CO₂ into 3-carbon G3P sugars using ATP and NADPH.' },
  { term: 'Chlorophyll', def: 'Green magnesium-containing pigment inside thylakoids that strongly absorbs blue and red light and reflects green.' },
  { term: 'G3P (Glyceraldehyde-3-phosphate)', def: 'Three-carbon sugar phosphate exiting the Calvin cycle; two G3P equivalents are used to assemble one glucose.' },
  { term: 'Granum (pl. Grana)', def: 'Tight stack of disk-shaped thylakoid membranes maximizing light-harvesting surface area inside chloroplasts.' },
  { term: 'Guard Cells', def: 'Paired cells flanking each stoma that change turgor pressure to open or close the leaf pore.' },
  { term: 'Photolysis', def: 'Light-driven splitting of water molecules at Photosystem II, producing electrons, protons (H⁺), and O₂ gas.' },
  { term: 'RuBisCO', def: 'Ribulose-1,5-bisphosphate carboxylase/oxygenase — the enzyme catalyzing carbon fixation in the Calvin cycle.' },
  { term: 'Stoma (pl. Stomata)', def: 'Microscopic pore in a leaf epidermis allowing CO₂ inward and O₂/water vapor outward.' },
  { term: 'Stroma', def: 'Aqueous enzyme-filled fluid surrounding the thylakoids inside a chloroplast’s inner membrane.' },
  { term: 'Xylem & Phloem', def: 'Plant vascular tissues: xylem carries water and minerals up from roots; phloem transports sugars to growing sinks.' },
]);

export const REFERENCES = deepFreeze([
  { label: 'OpenStax Biology 2e — Chapter 8: Photosynthesis', url: 'https://openstax.org/books/biology-2e/pages/8-introduction' },
  { label: 'NASA Earth Observatory — The Carbon Cycle & Photosynthesis', url: 'https://earthobservatory.nasa.gov/features/CarbonCycle' },
  { label: 'NCBI PubChem — Water (CID 962), CO₂ (280), O₂ (977), D-Glucose (5793)', url: 'https://pubchem.ncbi.nlm.nih.gov/' },
  { label: 'UC Berkeley Understanding Evolution — Origin of Photosynthesis', url: 'https://evolution.berkeley.edu/' },
]);

export const PHOTO_QUIZ = deepFreeze([
  {
    question: 'Which molecule is split during the light-dependent reactions to release breathable O₂?',
    options: ['Carbon dioxide (CO₂)', 'Water (H₂O)', 'Glucose (C₆H₁₂O₆)', 'RuBisCO'],
    answerIndex: 1,
    explanation: 'Isotope labeling confirms that molecular oxygen (O₂) comes from splitting water (photolysis) at Photosystem II.',
  },
  {
    question: 'Where inside the chloroplast does the Calvin cycle (carbon fixation) occur?',
    options: ['Thylakoid lumen', 'Outer membrane', 'Stroma', 'Waxy cuticle'],
    answerIndex: 2,
    explanation: 'The Calvin cycle runs in the aqueous stroma fluid using ATP and NADPH produced on the thylakoid membranes.',
  },
  {
    question: 'If light and CO₂ are both abundant, what happens when soil water drops near zero?',
    options: ['Rate keeps rising forever', 'Water becomes the limiting factor and rate drops sharply', 'Only oxygen output rises', 'Leaves absorb green light instead'],
    answerIndex: 1,
    explanation: 'Water limits both photolysis and stomatal opening (guard cells close pores to conserve water), throttling net photosynthesis.',
  },
]);
