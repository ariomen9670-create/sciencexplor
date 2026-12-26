/* ScienceXplor — Gravity & Motion 3D Lab Educational Dataset
 * Sources: OpenStax University Physics Vol. 1, NASA/JPL Planetary Fact Sheets, NIST CODATA 2022.
 */

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.keys(value).forEach((k) => deepFreeze(value[k]));
  }
  return value;
}

export const EXPERIMENTS = deepFreeze([
  {
    id: 'universal-gravity',
    short: 'Universal Gravity',
    title: 'Newton’s Law of Universal Gravitation',
    formula: 'F = G · (m₁ · m₂) / r²',
    summary: 'Every pair of masses attracts with a force proportional to the product of their masses and inversely proportional to the square of center-to-center distance.',
    note: 'The translucent grid rings visualize the direction of attraction illustratively; real gravitational fields extend continuously in 3D space.',
  },
  {
    id: 'planet-gravity',
    short: 'Planet Gravity',
    title: 'Gravity on Different Planets (Mass vs Weight)',
    formula: 'W = m · g',
    summary: 'Your mass (in kg) stays identical everywhere in the universe. Your weight (in newtons) scales directly with the local gravitational acceleration g.',
    note: 'Uses NASA/JPL surface/cloud-top gravity values across Earth, Moon, Mars, Jupiter, Saturn, Venus, and Mercury.',
  },
  {
    id: 'newton-1',
    short: '1st Law (Inertia)',
    title: 'Newton’s First Law — Inertia',
    formula: 'ΣF = 0  ⇒  v = constant',
    summary: 'An object at rest stays at rest, and an object in motion keeps moving at constant velocity, unless a net external force acts on it.',
    note: 'Toggle friction off to watch constant-velocity coasting, then apply an impulse force to change velocity.',
  },
  {
    id: 'newton-2',
    short: '2nd Law (F=ma)',
    title: 'Newton’s Second Law — Force & Acceleration',
    formula: 'a = F_net / m',
    summary: 'Net force produces acceleration proportional to the force and inversely proportional to the object’s mass.',
    note: 'Doubling force doubles acceleration; doubling mass halves acceleration.',
  },
  {
    id: 'newton-3',
    short: '3rd Law (Action)',
    title: 'Newton’s Third Law — Action & Reaction',
    formula: 'F₁₂ = −F₂₁',
    summary: 'Forces always come in equal and opposite pairs acting on DIFFERENT bodies — which is why they never cancel each other on a single object.',
    note: 'Notice each colored vector starts on the distinct body experiencing that force.',
  },
  {
    id: 'free-fall',
    short: 'Free Fall',
    title: 'Free Fall: Vacuum vs Air Resistance',
    formula: 'y = y₀ − ½gt²  (ideal vacuum)',
    summary: 'In a vacuum, an apple and a heavy ball fall with identical gravitational acceleration g. Air drag slows lighter or wider objects based on shape and density.',
    note: 'Ideal vacuum uses exact kinematics; air resistance uses RK4 numerical integration with quadratic drag.',
  },
  {
    id: 'projectile',
    short: 'Projectile',
    title: 'Projectile Motion',
    formula: 'R = (v₀² sin 2θ) / g  (vacuum, h₀ = 0)',
    summary: 'Horizontal and vertical motions act independently under gravity, creating a parabola in vacuum. With air drag, range shortens and symmetry breaks.',
    note: 'When air resistance is enabled, ideal projectile equations are approximate; the live path integrates quadratic drag with RK4.',
  },
  {
    id: 'orbit',
    short: 'Orbital Motion',
    title: 'Orbital Motion — Continuous Free Fall',
    formula: 'v_c = √(GM / r)',
    summary: 'Orbiting spacecraft like the ISS experience ~89% of Earth’s surface gravity! They stay aloft because sideways speed curves their fall around Earth’s horizon.',
    note: 'Uses a symplectic Velocity Verlet integrator around Earth (NASA Public Domain ISS .glb model + CC BY 4.0 Earth texture).',
  },
  {
    id: 'friction',
    short: 'Friction & Ramp',
    title: 'Friction & Inclined Plane',
    formula: 'f_s ≤ μ_s N  ·  f_k = μ_k N',
    summary: 'Static friction resists motion until the parallel gravity component (mg sin θ) exceeds μ_s N. Once moving, kinetic friction opposes the velocity.',
    note: 'Switch surface materials (Ice, Wood, Steel, Rubber) and adjust ramp angle to see vector balances live.',
  },
  {
    id: 'pendulum',
    short: 'Pendulum',
    title: 'Pendulum Motion',
    formula: 'T ≈ 2π √(L / g)  (small angles)',
    summary: 'Period depends on length L and gravity g — not mass! Large initial release angles slightly lengthen the true period compared to the small-angle formula.',
    note: 'Uses RK4 integration of the nonlinear equation θ″ = −(g/L) sin θ − bθ′. Pendulum apparatus uses disclosed schematic geometry.',
  },
]);

export const HIDDEN_FACTS = deepFreeze([
  { title: 'Astronauts Are NOT in “Zero Gravity”', body: 'At ISS altitude (~408 km), Earth’s gravity is still ~8.7 m/s² (~89% of ground level). Astronauts float because the station and crew fall around Earth together.' },
  { title: 'Hammer & Feather on the Moon', body: 'In 1971, Apollo 15 Commander Dave Scott dropped a geological hammer and a falcon feather on the airless Moon — both hit the regolith at the exact same instant.' },
  { title: 'Gravity Is the Weakest Fundamental Force', body: 'A tiny fridge magnet can lift a paperclip against the gravitational pull of the entire planet Earth.' },
  { title: 'Clocks Tick Faster on Mountaintops', body: 'General relativity predicts — and atomic clocks confirm — time flows measurably faster farther from Earth’s mass, requiring GPS satellite clock corrections every day.' },
  { title: 'Double the Distance, Quarter the Pull', body: 'Because of the inverse-square law (1/r²), moving twice as far from a planet’s center reduces its gravitational force to one-fourth.' },
]);

export const GLOSSARY = deepFreeze([
  { term: 'Acceleration (a)', def: 'Rate of change of velocity with time, measured in m/s².' },
  { term: 'Air Resistance (Drag)', def: 'Opposing force exerted by air molecules on a moving body, growing roughly with v² at everyday speeds.' },
  { term: 'Escape Velocity', def: 'Minimum launch speed needed to escape a body’s gravity well without further propulsion (~11.2 km/s from Earth’s surface).' },
  { term: 'Inertia', def: 'Tendency of matter to maintain its current velocity unless acted upon by a net external force.' },
  { term: 'Kinetic vs Static Friction', def: 'Static friction prevents sliding up to μ_s N; kinetic friction opposes active sliding at μ_k N (typically smaller).' },
  { term: 'Mass vs Weight', def: 'Mass (kg) measures inertia and matter content; weight (N) is the gravitational force W = mg.' },
  { term: 'Normal Force (N)', def: 'Contact force perpendicular to a supporting surface balancing the perpendicular component of weight.' },
  { term: 'Orbital Period', def: 'Time taken to complete one closed revolution around a central mass.' },
  { term: 'Velocity Verlet', def: 'A symplectic numerical integrator that preserves orbital energy far better than simple Euler stepping.' },
]);

export const REFERENCES = deepFreeze([
  { label: 'OpenStax University Physics Volume 1 (Mechanics)', url: 'https://openstax.org/books/university-physics-volume-1/pages/1-introduction' },
  { label: 'NASA / JPL Planetary Fact Sheets', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' },
  { label: 'NIST CODATA Fundamental Physical Constants (G)', url: 'https://physics.nist.gov/cgi-bin/cuu/Value?bg' },
  { label: 'NASA ISS Sighting & Orbit Facts', url: 'https://www.nasa.gov/international-space-station/' },
]);

export const PHYSICS_QUIZ = deepFreeze([
  {
    question: 'If the distance between two masses doubles, how does their gravitational attraction change?',
    options: ['Becomes twice as strong', 'Becomes half as strong', 'Becomes one quarter as strong', 'Stays identical'],
    answerIndex: 2,
    explanation: 'Newton’s inverse-square law (1/r²) means doubling r multiplies force by 1/2² = 1/4.',
  },
  {
    question: 'Why don’t action and reaction forces (Newton’s 3rd law) cancel each other out?',
    options: ['One is always stronger', 'They act on different objects', 'They point the same direction', 'Only gravity follows it'],
    answerIndex: 1,
    explanation: 'Equal and opposite pairs act on two distinct interacting bodies, so each body can still accelerate.',
  },
  {
    question: 'How does doubling a pendulum’s bob mass (with same length & gravity) affect its small-angle period?',
    options: ['Doubles the period', 'Halves the period', 'Has no effect on the period', 'Stops the swing'],
    answerIndex: 2,
    explanation: 'Under T ≈ 2π√(L/g), mass cancels out completely from the equation of motion.',
  },
]);
