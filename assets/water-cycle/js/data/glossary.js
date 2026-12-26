/* ScienceXplor — Water Cycle Glossary & Groundwater Primer */

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.keys(value).forEach((key) => deepFreeze(value[key]));
  }
  return value;
}

export const GROUNDWATER_OVERVIEW = deepFreeze({
  title: 'How Groundwater Moves Underground',
  summary:
    'About 30% of Earth’s freshwater lies underground inside saturated sand, gravel, and fractured rock called aquifers (USGS). Unlike open underground rivers, groundwater creeps slowly through microscopic pore spaces — taking weeks to thousands of years before emerging at springs, wells, lakes, or the ocean.',
  sourceLabel: 'USGS — Groundwater and the Water Cycle',
  sourceUrl: 'https://www.usgs.gov/water-science-school/science/groundwater-flow-and-water-cycle',
});

export const GLOSSARY_TERMS = deepFreeze([
  { term: 'Aquifer', def: 'An underground layer of permeable sand, gravel, or fractured rock that holds and transmits usable groundwater.' },
  { term: 'Bergeron Process', def: 'Growth of ice crystals inside cold clouds as vapor deposits directly onto ice at the expense of supercooled liquid droplets, forming snow.' },
  { term: 'Cloud Condensation Nuclei (CCN)', def: 'Microscopic dust, sea salt, smoke, or pollen particles that water vapor condenses onto to create cloud droplets.' },
  { term: 'Condensation', def: 'The phase change from gaseous water vapor to liquid water when moist air cools below its dew point.' },
  { term: 'Dew Point', def: 'The temperature at which air becomes 100% saturated with water vapor so condensation begins.' },
  { term: 'Evapotranspiration (ET)', def: 'The combined loss of water from land to the atmosphere via direct evaporation plus plant transpiration.' },
  { term: 'Groundwater', def: 'Freshwater stored beneath the Earth’s surface inside pore spaces and rock fractures below the water table.' },
  { term: 'Infiltration', def: 'Water soaking downward from the land surface into soil pores.' },
  { term: 'Latent Heat', def: 'Thermal energy absorbed during evaporation or melting, and released again during condensation or freezing, without changing temperature.' },
  { term: 'Orographic Lifting', def: 'Forced upward rise of moist air as wind climbs over mountains, triggering cooling, clouds, and heavy windward rain or snow.' },
  { term: 'Percolation', def: 'The slower downward movement of infiltrated water through deeper soil and rock layers toward the water table.' },
  { term: 'Stomata', def: 'Microscopic adjustable pores on plant leaves through which CO₂ enters and transpired water vapor exits.' },
  { term: 'Sublimation', def: 'Water shifting directly from solid ice or snow into water vapor without first melting into liquid water.' },
  { term: 'Water Table', def: 'The underground boundary separating the unsaturated soil-water zone above from the fully saturated groundwater zone below.' },
]);
