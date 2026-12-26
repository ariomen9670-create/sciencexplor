/* ScienceXplor — Canonical Water Cycle Stages, Guided Tour & Comparisons */

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.keys(value).forEach((key) => deepFreeze(value[key]));
  }
  return value;
}

export const WATER_STAGES = deepFreeze([
  {
    id: 'evaporation',
    order: 1,
    name: 'Evaporation',
    shortLabel: 'Evaporation',
    phaseChange: 'Liquid → Gas (Vapor)',
    driver: 'Solar Heat Energy',
    energyTag: 'Absorbs heat (endothermic)',
    color: '#b45309',
    svg: '../assets/water-cycle/svg/evaporation.svg',
    svgAlt: 'Handcrafted vector illustration of golden sunlight warming ocean water and lifting vapor upward',
    summary:
      'Solar radiation warms the surface of oceans, seas, lakes, and damp soil, giving individual water molecules enough kinetic energy to break hydrogen bonds and escape into the air as invisible water vapor.',
    mechanism:
      'About 86% of global evaporation originates from the oceans because they cover roughly 71% of Earth’s surface. Evaporation cools the remaining liquid — the same effect that cools your skin when sweat dries — because the fastest, highest-energy molecules leave first.',
    sunRole:
      'The Sun is the primary thermal engine of the hydrologic cycle. Without solar radiation supplying latent heat of vaporization (~2,260 kJ/kg at 100 °C, slightly higher at ocean temperatures), water would remain locked in liquid and solid reservoirs.',
    examples: [
      'A puddle disappearing from warm pavement after a morning shower.',
      'Laundry drying faster on a sunny, breezy afternoon because wind sweeps humid air away.',
      'Sea surface evaporation feeding tropical moisture into the Indian Ocean monsoon.',
    ],
    fact: 'Roughly 1,170–1,400 km³ of water evaporates or transpires into Earth’s atmosphere every single day (~1,170 km³ from oceans alone).',
    source: { label: 'USGS — Evaporation & Water Cycle', url: 'https://www.usgs.gov/water-science-school/science/evaporation-and-water-cycle' },
    anchor3D: { pos: [-5.1, 1.85, 0.2], cam: [-11.2, 5.2, 13.8], target: [-4.4, 1.6, 0.0] },
  },
  {
    id: 'transpiration',
    order: 2,
    name: 'Transpiration',
    shortLabel: 'Transpiration',
    phaseChange: 'Liquid → Gas (via Plants)',
    driver: 'Solar Heat & Leaf Stomata',
    energyTag: 'Solar-driven capillary pull',
    color: '#15803d',
    svg: '../assets/water-cycle/svg/trees.svg',
    svgAlt: 'Handcrafted vector illustration of forest trees pulling soil moisture upward and releasing water vapor from leaves',
    summary:
      'Plants absorb liquid soil water through their roots, transport it upward through vascular xylem tubes against gravity, and release water vapor into the atmosphere through microscopic leaf pores called stomata.',
    mechanism:
      'As water evaporates from leaf surfaces, cohesive hydrogen bonds pull a continuous column of water upward from the roots — known as the cohesion-tension mechanism. Combined with direct soil and surface evaporation, scientists call this total flux evapotranspiration (ET).',
    sunRole:
      'Sunlight warms leaf surfaces and prompts stomata to open for carbon dioxide uptake during photosynthesis, creating the moisture gradient that drives transpiration.',
    examples: [
      'A single large oak tree can transpire roughly 151,000 liters (40,000 gallons) of water in a year.',
      'An acre of growing corn releases about 11,400–15,100 liters (3,000–4,000 gallons) of vapor daily.',
      'Tropical rainforests recycle moisture so strongly they generate part of their own afternoon rain.',
    ],
    fact: 'Though transpiration is usually invisible, sealing a clear plastic bag around a sunlit leafy branch traps condensed droplets within an hour.',
    source: { label: 'USGS — Evapotranspiration', url: 'https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle' },
    anchor3D: { pos: [-0.65, 1.05, 0.85], cam: [-1.8, 3.8, 10.6], target: [-0.4, 0.75, 0.6] },
  },
  {
    id: 'condensation',
    order: 3,
    name: 'Condensation',
    shortLabel: 'Condensation',
    phaseChange: 'Gas → Liquid / Ice Crystals',
    driver: 'Cooling Moist Air',
    energyTag: 'Releases latent heat',
    color: '#0369a1',
    svg: '../assets/water-cycle/svg/cloud.svg',
    svgAlt: 'Handcrafted vector illustration of rising moist air cooling into layered cumulus clouds',
    summary:
      'Warm moist air rises, expands in lower atmospheric pressure, and cools below its dew point. Invisible water vapor condenses onto microscopic airborne particles — dust, sea salt, pollen, or smoke — forming clouds of tiny suspended droplets and ice crystals.',
    mechanism:
      'Pure vapor resists turning into liquid without a surface to cling to; these surfaces are called cloud condensation nuclei (CCN). When vapor condenses back to liquid, it releases the same latent heat absorbed during evaporation, fueling rising updrafts and storm systems.',
    sunRole:
      'Uneven solar heating creates buoyant warm air columns (convection) that lift vapor to colder altitudes where clouds form.',
    examples: [
      'Morning dew beading on cool grass blades before sunrise.',
      'Fog drifting across mountain valleys — literally a cloud touching the ground.',
      'Water droplets forming on the outside of a cold glass of water on a humid day.',
    ],
    fact: 'A typical puffy cumulus cloud weighs hundreds of metric tons, yet stays aloft because its droplets are tiny (~10–20 micrometers wide) and carried by gentle updrafts.',
    source: { label: 'USGS — Condensation & Clouds', url: 'https://www.usgs.gov/water-science-school/science/condensation-and-water-cycle' },
    anchor3D: { pos: [1.35, 4.35, 0.0], cam: [0.2, 5.4, 12.6], target: [1.35, 4.0, 0.0] },
  },
  {
    id: 'precipitation',
    order: 4,
    name: 'Precipitation',
    shortLabel: 'Precipitation',
    phaseChange: 'Liquid / Solid Falling to Earth',
    driver: 'Gravity & Droplet Growth',
    energyTag: 'Gravity-driven return',
    color: '#2563eb',
    svg: '../assets/water-cycle/svg/rain.svg',
    svgAlt: 'Handcrafted vector illustration of dark clouds releasing rain and snow toward hills below',
    summary:
      'Inside clouds, water droplets collide and merge (coalescence) or ice crystals grow by collecting vapor (Bergeron process). Once particles become too heavy for upward air currents to suspend, gravity pulls them back to Earth as rain, snow, sleet, or hail.',
    mechanism:
      'Whether precipitation lands as rain or snow depends on the temperature profile from cloud base to ground. Moist air forced upward along mountain slopes cools rapidly (orographic lifting), producing heavy rainfall on windward valleys and snowfall on high alpine peaks.',
    sunRole:
      'While gravity pulls precipitation downward, solar-heated winds continually transport ocean moisture inland to feed rain clouds and mountain snowpack.',
    examples: [
      'Warm-cloud monsoon rain showers drenching coastal plains and hills.',
      'Winter snowflakes building seasonal snowpack on high mountain peaks.',
      'Hailstones formed inside towering thunderclouds when updrafts cycle ice through freezing layers.',
    ],
    fact: 'If every drop of water vapor in Earth’s atmosphere condensed and fell at once, it would cover the globe evenly in only about 2.5 cm (1 inch) of rain.',
    source: { label: 'USGS — Precipitation & Water Cycle', url: 'https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle' },
    anchor3D: { pos: [3.3, 2.85, 0.3], cam: [6.2, 4.8, 12.8], target: [2.8, 2.1, 0.0] },
  },
  {
    id: 'runoff',
    order: 5,
    name: 'Runoff',
    shortLabel: 'Runoff',
    phaseChange: 'Liquid Flowing Over Land',
    driver: 'Gravity & Terrain Slope',
    energyTag: 'Surface gravity flow',
    color: '#0e7490',
    svg: '../assets/water-cycle/svg/river.svg',
    svgAlt: 'Handcrafted vector illustration of mountain snowmelt and rainwater winding through streams into a river',
    summary:
      'Rainwater and melting mountain snow that cannot immediately soak into the soil flow downhill under gravity as surface runoff, gathering into rills, mountain streams, tributaries, and major rivers that carve valleys and carry freshwater toward lakes and oceans.',
    mechanism:
      'Runoff increases on steep mountain slopes, saturated or clay-rich soils, and paved urban surfaces where water cannot penetrate easily. Conversely, dense forests slow runoff down, reducing flash flooding and boosting groundwater recharge.',
    sunRole:
      'Solar warmth melts high-elevation winter snowpack each spring and summer, providing a steady surge of snowmelt runoff that keeps rivers flowing long after storms pass.',
    examples: [
      'Spring snowmelt feeding Himalayan and Rocky Mountain headwater streams.',
      'Stormwater racing off paved streets and roofs into drainage channels.',
      'Braided river deltas fanning out where freshwater meets the ocean.',
    ],
    fact: 'Rivers hold only about 0.00015% of Earth’s total water at any instant (~2,120 km³), yet they transport vast volumes of freshwater and nutrients to people and ecosystems.',
    source: { label: 'USGS — Surface Runoff', url: 'https://www.usgs.gov/water-science-school/science/surface-runoff-and-water-cycle' },
    anchor3D: { pos: [1.85, 0.95, -0.35], cam: [2.8, 4.4, 11.4], target: [1.6, 0.5, -0.15] },
  },
  {
    id: 'infiltration',
    order: 6,
    name: 'Infiltration & Groundwater',
    shortLabel: 'Infiltration',
    phaseChange: 'Liquid Percolating Underground',
    driver: 'Gravity & Soil Permeability',
    energyTag: 'Slow subsurface recharge',
    color: '#0f766e',
    svg: '../assets/water-cycle/svg/groundwater.svg',
    svgAlt: 'Handcrafted vector illustration of rainwater soaking through soil layers into a porous underground aquifer',
    summary:
      'A large share of rainwater and snowmelt soaks downward into soil pores and rock fractures (infiltration and percolation). Below the water table, water saturates permeable rock layers called aquifers, moving slowly sideways toward springs, rivers, wetlands, and the sea.',
    mechanism:
      'Contrary to popular myth, groundwater rarely flows as underground rivers in giant caves; it moves slowly through microscopic gaps in sand, gravel, and fractured rock — much like water drifting through a dense sponge. Shallow roots draw from the upper unsaturated soil-water zone.',
    sunRole:
      'Although gravity pulls water downward through soil, solar energy indirectly keeps aquifers cycling by renewing the precipitation that recharges them.',
    examples: [
      'Coastal aquifers discharging cool freshwater springs directly beneath ocean beaches.',
      'Sandy soils soaking up rain rapidly while compacted clay forces more surface runoff.',
      'Agricultural and municipal wells drawing drinking water from deep porous sandstone aquifers.',
    ],
    fact: 'Roughly 30% of all freshwater on Earth is stored underground as groundwater — far more liquid freshwater than exists in every lake and river combined.',
    source: { label: 'USGS — Infiltration & Groundwater', url: 'https://www.usgs.gov/water-science-school/science/infiltration-and-water-cycle' },
    anchor3D: { pos: [0.8, -1.65, 2.75], cam: [0.4, 0.4, 12.2], target: [0.5, -1.0, 1.4] },
  },
  {
    id: 'collection',
    order: 7,
    name: 'Collection & Storage',
    shortLabel: 'Collection',
    phaseChange: 'Liquid / Ice Reservoir Storage',
    driver: 'Gravity & Basin Topography',
    energyTag: 'Closed global reservoir',
    color: '#1d4ed8',
    svg: '../assets/water-cycle/svg/ocean.svg',
    svgAlt: 'Handcrafted vector illustration of deep blue ocean waves gathering water from rivers and groundwater',
    summary:
      'Surface runoff, snowmelt, and slow groundwater discharge eventually gather in Earth’s reservoirs: oceans, inland lakes, wetlands, glaciers, and aquifers. Far more water rests in long-term storage than is actively moving through the air at any moment.',
    mechanism:
      'Oceans hold 96.5% of Earth’s water and act as a massive heat bank regulating global climate. Because Earth’s hydrologic system is nearly closed, virtually the same water has been recycled for billions of years — cycling rapidly through clouds (~9 days) or lingering for millennia in deep ice sheets and aquifers.',
    sunRole:
      'Stored ocean water continuously absorbs sunlight, storing thermal energy and restarting evaporation so the entire hydrologic cycle never stops.',
    examples: [
      'Mountain lakes temporarily storing snowmelt before feeding downstream valleys.',
      'Polar ice caps and high alpine glaciers holding ~68.7% of all freshwater as solid ice.',
      'The global ocean receiving river discharge and groundwater seepage every second.',
    ],
    fact: 'If all water on Earth were gathered into one sphere, its diameter would be about 1,385 km (860 miles) — tiny compared to Earth’s 12,742 km diameter.',
    source: { label: 'USGS — Where is Earth’s Water?', url: 'https://www.usgs.gov/water-science-school/science/where-earths-water' },
    anchor3D: { pos: [-4.85, 0.2, 1.2], cam: [-11.5, 3.8, 12.8], target: [-4.6, -0.1, 0.3] },
  },
]);

export const GUIDED_TOUR = deepFreeze([
  { stageId: 'evaporation', title: '1. Sun Heats Ocean Water', caption: 'Golden sunlight warms the upper ocean surface, energizing H₂O molecules so they begin breaking away from liquid water.' },
  { stageId: 'evaporation', title: '2. Evaporation Begins', caption: 'Warm vapor lifts off the sunlit sea surface — cooling the ocean behind it while carrying stored latent heat skyward.' },
  { stageId: 'transpiration', title: '3. Plants Add Moisture', caption: 'Inland trees pull soil water through their roots and breathe vapor out through leaf stomata (transpiration).' },
  { stageId: 'condensation', title: '4. Rising Air Cools & Condenses', caption: 'High in the cooler troposphere, vapor condenses on tiny salt and dust particles to build fluffy clouds.' },
  { stageId: 'condensation', title: '5. Winds Carry Clouds Inland', caption: 'Solar-driven air currents push moisture-heavy clouds from the ocean toward valleys and towering mountain peaks.' },
  { stageId: 'precipitation', title: '6. Rain & Snow Fall', caption: 'Droplets collide and grow heavy inside clouds. Gravity drops rain over warm plains and snow over cold alpine peaks.' },
  { stageId: 'runoff', title: '7. Snowmelt & Surface Runoff', caption: 'Gravity drives rainwater and melting snow downhill through streams, lakes, and winding rivers toward the sea.' },
  { stageId: 'infiltration', title: '8. Water Soaks Underground', caption: 'Some rainwater infiltrates porous soil and fractured bedrock, recharging hidden freshwater aquifers below the water table.' },
  { stageId: 'infiltration', title: '9. Slow Groundwater Return', caption: 'Aquifer water drifts gently sideways underground for months, years, or centuries — eventually feeding springs and the ocean.' },
  { stageId: 'collection', title: '10. Collection & Endless Cycle', caption: 'Rivers and groundwater return water to oceans and lakes, where sunlight warms the surface and begins the journey again.' },
]);

export const COMPARISONS = deepFreeze([
  {
    id: 'evap-vs-transp',
    title: 'Evaporation vs. Transpiration',
    subtitle: 'Both lift invisible water vapor into the atmosphere — together measured as Evapotranspiration (ET).',
    columns: ['Evaporation', 'Transpiration'],
    rows: [
      { aspect: 'Where it happens', a: 'Open water (oceans, lakes, rivers) and wet bare soil.', b: 'Inside living plants — leaving through leaf stomata.' },
      { aspect: 'Main pathway', a: 'Direct phase change at the water–air surface.', b: 'Roots → xylem tubes → leaves → atmospheric vapor.' },
      { aspect: 'Biological control', a: 'None — driven purely by heat, humidity, and wind.', b: 'Yes — plants open/close stomata to save water.' },
      { aspect: 'Role in ecosystems', a: 'Cools water bodies; supplies ~86% of global vapor.', b: 'Carries nutrients upward, cools leaves, recycles forest rain.' },
    ],
  },
  {
    id: 'infil-vs-runoff',
    title: 'Infiltration vs. Surface Runoff',
    subtitle: 'When precipitation hits land, soil permeability, slope, and ground cover decide whether it sinks or flows.',
    columns: ['Infiltration', 'Surface Runoff'],
    rows: [
      { aspect: 'Direction of flow', a: 'Downward into soil pores, then slowly sideways underground.', b: 'Overland downhill into rills, streams, rivers, and lakes.' },
      { aspect: 'Speed', a: 'Slow (centimeters per day to meters per year in aquifers).', b: 'Fast (minutes to days to reach a river or coast).' },
      { aspect: 'Favored by', a: 'Sandy soil, gentle slopes, dense roots, and leaf litter.', b: 'Steep slopes, clay soil, frozen ground, concrete & roads.' },
      { aspect: 'Water supply role', a: 'Recharges aquifers and feeds plant roots during dry seasons.', b: 'Refills reservoirs and rivers; excessive runoff causes floods.' },
    ],
  },
]);

export const STAGE_QUIZ = deepFreeze([
  {
    question: 'What primary energy source lifts water vapor during evaporation and powers global weather?',
    options: ['Earth’s molten core', 'Solar radiation from the Sun', 'Ocean tides from the Moon', 'Magnetic pole drift'],
    answerIndex: 1,
    explanation: 'Solar energy supplies the heat needed to break hydrogen bonds at water surfaces and drives wind circulation.',
  },
  {
    question: 'What do scientists call the release of water vapor through microscopic leaf pores (stomata)?',
    options: ['Sublimation', 'Infiltration', 'Transpiration', 'Percolation'],
    answerIndex: 2,
    explanation: 'Transpiration moves soil water through roots and xylem up to leaves, adding moisture to the sky.',
  },
  {
    question: 'Roughly what percentage of all water on Earth is stored as saline ocean water?',
    options: ['45%', '71%', '86%', '96.5%'],
    answerIndex: 3,
    explanation: 'According to the USGS, oceans hold about 96.5% of Earth’s total water (and cover ~71% of the surface).',
  },
]);

export function getStageById(id) {
  return WATER_STAGES.find((stage) => stage.id === id) || null;
}
