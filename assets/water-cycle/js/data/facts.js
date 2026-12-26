/* ScienceXplor — Verified USGS / NASA / NOAA Water Cycle Facts & Distribution */

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.keys(value).forEach((key) => deepFreeze(value[key]));
  }
  return value;
}

export const WATER_DISTRIBUTION = deepFreeze([
  { label: 'Oceans & Saline Seas', pct: 96.5, color: '#0369a1', detail: '1,338 million km³ (saltwater)' },
  { label: 'Glaciers & Ice Caps', pct: 1.74, color: '#0284c7', detail: '68.7% of all freshwater' },
  { label: 'Groundwater (Fresh 0.76% + Saline 0.93%)', pct: 1.69, color: '#0f766e', detail: 'Fresh portion ≈ 30.1% of all freshwater' },
  { label: 'Permafrost, Soil, Swamps & Other', pct: 0.06, color: '#475569', detail: 'Ground ice, soil moisture & biological water' },
  { label: 'Lakes, Rivers & Atmosphere', pct: 0.014, color: '#15803d', detail: 'Lakes 0.013% · Atmosphere 0.001% · Rivers 0.0002%' },
]);

export const RESIDENCE_TIMES = deepFreeze([
  { store: 'Atmosphere', time: '~9 days', note: 'Complete turnover roughly 40 times per year.' },
  { store: 'Rivers', time: '~2 weeks', note: 'Fast-moving surface highways back to the sea.' },
  { store: 'Soil Moisture', time: '~1–12 months', note: 'Feeds plant uptake and shallow evaporation.' },
  { store: 'Lakes', time: 'Months – decades', note: 'Varies widely with lake depth and outflow.' },
  { store: 'Shallow Groundwater', time: 'Years – centuries', note: 'Recharged gradually by rainfall infiltration.' },
  { store: 'Oceans', time: '~2,500–3,000 years', note: 'Huge thermal reservoir mixing worldwide.' },
  { store: 'Deep Ice Sheets & Aquifers', time: '10,000+ years', note: 'Ancient freshwater locked in Antarctica & rock.' },
]);

export const HIDDEN_FACTS = deepFreeze([
  {
    id: 'sphere',
    category: 'Distribution',
    title: 'All of Earth’s water fits in a surprisingly small ball',
    body: 'If every ocean, glacier, lake, river, cloud, and drop of groundwater were rolled into one sphere, it would measure roughly 1,385 km (860 miles) across — smaller than the distance from Delhi to Bengaluru.',
    source: 'USGS Water Science School',
  },
  {
    id: 'ocean-dominance',
    category: 'Oceans',
    title: '96.5% of Earth’s water is salty ocean water',
    body: 'About 71% of the planet’s surface is water-covered, and only ~2.5% of total water is freshwater. Nearly two-thirds of that freshwater is locked in ice caps and glaciers.',
    source: 'USGS / Shiklomanov (1993)',
  },
  {
    id: 'evap-cooling',
    category: 'Evaporation',
    title: 'Evaporation works like a natural air conditioner',
    body: 'When water molecules escape from the ocean, they carry away heat energy as latent heat. Later, when that vapor condenses into storm clouds miles high, it releases the heat back into the air.',
    source: 'NASA Earth Observatory',
  },
  {
    id: 'one-inch-rain',
    category: 'Atmosphere',
    title: 'The entire sky holds just ~2.5 cm of rain',
    body: 'At any moment, Earth’s atmosphere contains about 12,900 km³ of water — mostly vapor. If it all rained down at once, it would cover the globe only about 1 inch (2.5 cm) deep.',
    source: 'USGS Water Science School',
  },
  {
    id: 'cloud-weight',
    category: 'Clouds',
    title: 'Fluffy clouds weigh hundreds of metric tons',
    body: 'Even a fair-weather cumulus cloud carries immense mass in microscopic liquid droplets. It floats because those tiny drops fall far more slowly than gentle warm updrafts lift them.',
    source: 'USGS / NOAA',
  },
  {
    id: 'forest-pumps',
    category: 'Forests',
    title: 'One large oak can pump 151,000 liters per year',
    body: 'Forests act as biological water pumps, pulling soil moisture through roots and transpiring vapor from stomata. This feeds downwind clouds and keeps inland regions wetter.',
    source: 'USGS — Evapotranspiration',
  },
  {
    id: 'groundwater-myth',
    category: 'Groundwater',
    title: 'Aquifers are more like wet sponges than cave rivers',
    body: 'Most groundwater occupies tiny cracks and pore spaces between grains of sand, gravel, and sandstone rather than open underground tunnels. It moves silently sideways by gravity.',
    source: 'USGS — Groundwater Flow',
  },
  {
    id: 'deep-recharge',
    category: 'Groundwater',
    title: 'Some aquifers take centuries to refill',
    body: 'While shallow coastal aquifers bounce back quickly after storms, dry-region deep aquifers (such as the U.S. High Plains aquifer) recharge so slowly that emptying them takes centuries to reverse.',
    source: 'USGS — Infiltration',
  },
  {
    id: 'rivers-tiny',
    category: 'Distribution',
    title: 'Rivers carry life despite holding almost zero volume',
    body: 'All rivers on Earth hold only about 2,120 km³ of water — roughly 1/10,000th of 1% of total water — yet supply a huge share of daily freshwater for cities, crops, and wildlife.',
    source: 'USGS Water Science School',
  },
  {
    id: 'glacier-bank',
    category: 'Glaciers',
    title: 'Glaciers store ~68.7% of Earth’s freshwater',
    body: 'Nearly 10% of Earth’s land mass is covered by glaciers and ice sheets, mostly in Antarctica and Greenland. High-mountain snowpack acts like a seasonal water tower for rivers.',
    source: 'USGS — Glaciers & Icecaps',
  },
  {
    id: 'three-phases',
    category: 'Global Cycle',
    title: 'Water naturally exists in all three states at once',
    body: 'Earth’s surface temperature and pressure uniquely let H₂O shift continuously between solid ice, liquid water, and gaseous vapor — even skipping straight from ice to gas (sublimation).',
    source: 'NASA Science',
  },
  {
    id: 'ancient-drops',
    category: 'Global Cycle',
    title: 'Today’s drinking water has cycled for billions of years',
    body: 'Because gravity traps Earth’s atmosphere, very little water escapes to space. Water molecules in a glass today may once have fallen on ancient forests, flowed through glaciers, or drifted in Jurassic seas.',
    source: 'USGS / NOAA',
  },
]);

export const FACT_CATEGORIES = deepFreeze([
  'All', 'Distribution', 'Oceans', 'Evaporation', 'Atmosphere', 'Clouds', 'Forests', 'Groundwater', 'Glaciers', 'Global Cycle',
]);
