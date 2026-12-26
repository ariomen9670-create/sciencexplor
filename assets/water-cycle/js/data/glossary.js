/* ScienceXplor — Water Cycle Glossary & Scientific References */

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.keys(value).forEach((key) => deepFreeze(value[key]));
  }
  return value;
}

export const GLOSSARY_TERMS = deepFreeze([
  { term: 'Aquifer', def: 'An underground layer of permeable sand, gravel, or fractured rock that holds and transmits usable groundwater.' },
  { term: 'Bergeron Process', def: 'Growth of ice crystals inside cold clouds as vapor deposits directly onto ice at the expense of supercooled liquid droplets, forming snow.' },
  { term: 'Cloud Condensation Nuclei (CCN)', def: 'Microscopic dust, sea salt, smoke, or pollen particles that water vapor condenses onto to create cloud droplets.' },
  { term: 'Condensation', def: 'The phase change from gaseous water vapor to liquid water when moist air cools below its dew point.' },
  { term: 'Dew Point', def: 'The temperature at which air becomes 100% saturated with water vapor so condensation begins.' },
  { term: 'Evapotranspiration (ET)', def: 'The combined loss of water from land to the atmosphere via direct evaporation plus plant transpiration.' },
  { term: 'Hydrogen Bond', def: 'A weak electrical attraction between the slightly positive hydrogen end of one H₂O molecule and the negative oxygen end of another.' },
  { term: 'Infiltration', def: 'Water soaking downward from the land surface into soil pores.' },
  { term: 'Latent Heat', def: 'Thermal energy absorbed during evaporation or melting, and released again during condensation or freezing, without changing temperature.' },
  { term: 'Orographic Lifting', def: 'Forced upward rise of moist air as wind climbs over mountains, triggering cooling, clouds, and heavy windward rain or snow.' },
  { term: 'Percolation', def: 'The slower downward movement of infiltrated water through deeper soil and rock layers toward the water table.' },
  { term: 'Stomata', def: 'Microscopic adjustable pores on plant leaves through which CO₂ enters and transpired water vapor exits.' },
  { term: 'Sublimation', def: 'Water shifting directly from solid ice or snow into water vapor without first melting into liquid water.' },
  { term: 'Water Table', def: 'The underground boundary separating the unsaturated soil-water zone above from the fully saturated groundwater zone below.' },
]);

export const WATER_MOLECULES = deepFreeze([
  {
    id: 'h2o',
    name: 'H₂O Molecule',
    formula: 'H₂O · 104.5° bond angle',
    model: '../assets/water-cycle/models/h2o.glb',
    credit: 'Mehdi Mirzaie (CC BY 4.0)',
    summary: 'Two hydrogen atoms covalently bonded to one oxygen atom form a bent, polar molecule. Polarity creates hydrogen bonds that make water cohesive, give it high heat capacity, and let ice float.',
  },
  {
    id: 'liquid-water',
    name: 'Liquid Water Cluster',
    formula: '(H₂O)ₙ · Hydrogen-bonded network',
    model: '../assets/water-cycle/models/lw.glb',
    credit: 'Justus Mutanen (CC BY 4.0)',
    summary: 'In liquid water, H₂O molecules constantly form and break flickering hydrogen bonds. Breaking these bonds during evaporation requires substantial solar heat energy.',
  },
  {
    id: 'raindrop',
    name: 'Falling Raindrop',
    formula: '~0.5–5 mm diameter',
    model: '../assets/water-cycle/models/drop.glb',
    credit: 'furret (CC BY 4.0)',
    summary: 'Small raindrops are nearly spherical because surface tension pulls them tightly. Larger falling drops flatten on the bottom under air resistance before breaking apart above ~5 mm.',
  },
]);
