/* ScienceXplor — Canonical module dataset (single source of truth) */
(function (root) {
  'use strict';

  function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      Object.keys(value).forEach(function (key) {
        deepFreeze(value[key]);
      });
    }
    return value;
  }

  var TOPICS = deepFreeze([
    {
      id: 'solar-system',
      index: '01',
      title: 'Solar System',
      category: 'Space & Physics',
      shortDesc: 'Orbits, planetary atmospheres, moons, and cosmic scale',
      summary:
        'A gravitationally bound system anchored by the Sun — a G-type main-sequence star holding 99.86% of the system’s total mass — surrounded by eight diverse planets, dwarf planets, moons, asteroids, and icy comets.',
      image: 'assets/images/solar-system.webp',
      imageAlt: 'Photorealistic deep-space view of the Solar System with the Sun illuminating Earth, Mars, Jupiter, and ringed Saturn',
      objectPosition: 'center center',
      metric: '8 Planets · 4.6B yrs',
      readTime: '6 min read',
      formula: {
        label: 'Kepler’s Third Law',
        expression: 'T² = (4π² / GM) · a³',
        note: 'The square of a planet’s orbital period (T) is proportional to the cube of its semi-major axis (a).',
      },
      stats: [
        { label: 'Central Star Mass', value: '99.86%', detail: 'of total system mass' },
        { label: 'Earth–Sun Distance', value: '1 AU', detail: '149.6 million km' },
        { label: 'Estimated Age', value: '4.6 Gyr', detail: 'formed from solar nebula' },
      ],
      concepts: [
        {
          title: 'Terrestrial vs. Giant Worlds',
          body: 'Four dense rocky inner planets (Mercury, Venus, Earth, Mars) orbit close to the Sun where heat boiled away volatile gases. Beyond the frost line, gas giants (Jupiter, Saturn) and ice giants (Uranus, Neptune) accreted massive hydrogen, helium, and icy envelopes.',
        },
        {
          title: 'Elliptical Orbits & Angular Momentum',
          body: 'Planets trace elliptical paths with the Sun at one focus. As a planet swings closer to perihelion, conservation of angular momentum speeds it up so it sweeps equal orbital areas in equal time intervals.',
        },
        {
          title: 'Goldilocks Habitable Zone',
          body: 'Liquid water remains stable where stellar irradiance balances planetary thermal emission. Earth’s magnetic field, atmosphere, and orbital distance together preserve oceans that sustain complex life.',
        },
        {
          title: 'Small Bodies & Cosmic History',
          body: 'The Asteroid Belt, Kuiper Belt, and Oort Cloud preserve pristine building blocks from planetary formation. Studying their composition reveals how water and organic molecules arrived on early Earth.',
        },
      ],
      quiz: [
        {
          question: 'Roughly what share of the Solar System’s total mass is contained in the Sun?',
          options: ['52.4%', '84.2%', '99.86%', '90.1%'],
          answerIndex: 2,
          explanation: 'The Sun contains about 99.86% of the entire Solar System’s mass, dominating planetary orbits via gravity.',
        },
        {
          question: 'According to Kepler’s Third Law, if a planet orbits farther from the Sun, its orbital period:',
          options: ['Decreases linearly', 'Increases faster than its distance', 'Stays constant', 'Becomes zero'],
          answerIndex: 1,
          explanation: 'Because T² is proportional to a³, doubling orbital radius increases the orbital period by about 2.83 times.',
        },
        {
          question: 'Which two planets are classified as ice giants?',
          options: ['Jupiter & Saturn', 'Mars & Venus', 'Uranus & Neptune', 'Mercury & Earth'],
          answerIndex: 2,
          explanation: 'Uranus and Neptune contain large mantles of water, ammonia, and methane ices beneath hydrogen-helium atmospheres.',
        },
      ],
    },
    {
      id: 'water-cycle',
      index: '02',
      title: 'Water Cycle',
      category: 'Earth & Life',
      shortDesc: 'Evaporation, cloud formation, precipitation, and runoff',
      summary:
        'Earth’s continuous closed hydrologic engine powered by solar energy and gravity. Water shifts seamlessly between liquid, vapor, and ice across oceans, skies, glaciers, rivers, and underground aquifers.',
      image: 'assets/images/water-cycle.webp',
      imageAlt: 'Sunlit ocean evaporation mist rising toward cumulus storm clouds, rain falling on emerald mountains, and a river returning to the sea',
      objectPosition: 'center center',
      metric: '96.5% Oceans · Continuous',
      readTime: '5 min read',
      formula: {
        label: 'Watershed Water Balance',
        expression: 'P = ET + R + ΔS',
        note: 'Precipitation (P) equals evapotranspiration (ET), surface and subsurface runoff (R), and change in storage (ΔS).',
      },
      stats: [
        { label: 'Ocean Reservoir', value: '96.5%', detail: 'of all water on Earth' },
        { label: 'Accessible Freshwater', value: '< 1%', detail: 'in rivers, lakes & soil' },
        { label: 'Atmospheric Residence', value: '~9 days', detail: 'average vapor turnover' },
      ],
      concepts: [
        {
          title: 'Evaporation & Transpiration',
          body: 'Solar radiation breaks hydrogen bonds at ocean, lake, and soil surfaces, lifting water vapor upward. Plants release additional vapor through microscopic leaf pores called stomata in a process known as transpiration.',
        },
        {
          title: 'Condensation & Cloud Formation',
          body: 'As moist air rises, atmospheric pressure drops and the air cools below its dew point. Vapor condenses around tiny aerosols—dust, sea salt, or pollen—forming clouds of suspended droplets and ice crystals.',
        },
        {
          title: 'Precipitation & Phase Energy',
          body: 'When droplets collide and grow heavy enough to overcome updrafts, gravity returns them as rain, snow, sleet, or hail. Latent heat released during condensation helps drive weather systems and tropical storms.',
        },
        {
          title: 'Infiltration, Aquifers & Runoff',
          body: 'Fallen water either flows downhill through rivers back to the ocean or infiltrates porous rock layers to recharge groundwater aquifers that slowly sustain springs, wetlands, and dry-season streams.',
        },
      ],
      quiz: [
        {
          question: 'What primary energy source lifts water vapor from oceans into the atmosphere?',
          options: ['Tidal pull from the Moon', 'Solar radiation', 'Geothermal core convection', 'Wind friction alone'],
          answerIndex: 1,
          explanation: 'Sunlight supplies the thermal energy required for evaporation and drives global atmospheric circulation.',
        },
        {
          question: 'Approximately what percentage of Earth’s water is stored in oceans?',
          options: ['42%', '71%', '85%', '96.5%'],
          answerIndex: 3,
          explanation: 'About 96.5% of Earth’s water resides in saline oceans; most freshwater is locked in glaciers and groundwater.',
        },
        {
          question: 'The release of water vapor through plant leaf stomata is called:',
          options: ['Sublimation', 'Transpiration', 'Percolation', 'Advection'],
          answerIndex: 1,
          explanation: 'Transpiration returns soil moisture to the sky via plants and accounts for a major share of terrestrial humidity.',
        },
      ],
    },
    {
      id: 'photosynthesis',
      index: '03',
      title: 'Photosynthesis',
      category: 'Earth & Life',
      shortDesc: 'Light capture, carbon fixation, and cellular oxygen release',
      summary:
        'The biochemical cornerstone of life on Earth: plants, algae, and cyanobacteria harness sunlight inside chloroplasts to convert carbon dioxide and water into energy-rich glucose while releasing breathable oxygen.',
      image: 'assets/images/photosynthesis.webp',
      imageAlt: 'Macro photograph of a vibrant green leaf backlit by golden sunlight revealing translucent veins and fresh water droplets',
      objectPosition: 'center center',
      metric: 'CO₂ + H₂O → Sugar + O₂',
      readTime: '6 min read',
      formula: {
        label: 'Overall Balanced Equation',
        expression: '6CO₂ + 6H₂O + hν → C₆H₁₂O₆ + 6O₂',
        note: 'Photon energy (hν) drives the synthesis of glucose and molecular oxygen inside chloroplasts.',
      },
      stats: [
        { label: 'Peak Absorption', value: '430 / 660 nm', detail: 'blue & red wavelengths' },
        { label: 'Annual Carbon Capture', value: '~120 Gt', detail: 'terrestrial gross fixation' },
        { label: 'Primary Pigment', value: 'Chlorophyll a', detail: 'reflects green light' },
      ],
      concepts: [
        {
          title: 'Light-Dependent Reactions',
          body: 'Inside thylakoid membranes, chlorophyll absorbs blue and red photons, exciting electrons to higher energy states. Water molecules split to replace those electrons, releasing O₂ gas while generating ATP and NADPH energy carriers.',
        },
        {
          title: 'The Calvin Cycle (Carbon Fixation)',
          body: 'In the fluid stroma of the chloroplast, the enzyme RuBisCO attaches atmospheric CO₂ to a five-carbon sugar. Using ATP and NADPH, the cycle assembles three-carbon sugars that plants convert into glucose, starch, and cellulose.',
        },
        {
          title: 'Why Leaves Appear Green',
          body: 'Chlorophyll strongly absorbs red and violet-blue light but reflects wavelengths near 550 nm in the green spectrum. In autumn, chlorophyll breaks down, revealing golden carotenoids and crimson anthocyanins beneath.',
        },
        {
          title: 'Global Atmospheric Engine',
          body: 'Roughly half of Earth’s oxygen production originates from marine phytoplankton, not land forests alone. Together, photosynthetic organisms anchor food webs and regulate planetary carbon balance.',
        },
      ],
      quiz: [
        {
          question: 'Where inside a plant cell does the Calvin Cycle take place?',
          options: ['Mitochondrial matrix', 'Chloroplast stroma', 'Cell wall', 'Nucleolus'],
          answerIndex: 1,
          explanation: 'Light reactions happen in thylakoid membranes, whereas the Calvin Cycle fixes carbon in the surrounding stroma.',
        },
        {
          question: 'What is the direct source of the oxygen gas (O₂) released during photosynthesis?',
          options: ['Carbon dioxide molecules', 'Glucose breakdown', 'Splitting of water (H₂O)', 'Chlorophyll decay'],
          answerIndex: 2,
          explanation: 'Photolysis splits H₂O inside Photosystem II to supply electrons, freeing oxygen atoms that combine into O₂.',
        },
        {
          question: 'Which wavelengths of visible light does chlorophyll reflect most strongly?',
          options: ['Red (~660 nm)', 'Blue (~430 nm)', 'Green (~550 nm)', 'Ultraviolet (~350 nm)'],
          answerIndex: 2,
          explanation: 'Chlorophyll absorbs red and blue photons efficiently while reflecting green light, giving foliage its color.',
        },
      ],
    },
    {
      id: 'human-body',
      index: '04',
      title: 'Human Body',
      category: 'Earth & Life',
      shortDesc: 'Circulatory networks, respiration, organs, and neural signals',
      summary:
        'An integrated biological architecture comprising roughly 37 trillion cooperating cells organized into tissues and 11 major organ systems that regulate oxygen, immunity, motion, metabolism, and thought.',
      image: 'assets/images/human-body.webp',
      imageAlt: 'Translucent anatomical visualization of the human upper body showing the amber heart, arterial network, ice-blue lungs, and brain pathways',
      objectPosition: 'center 18%',
      metric: '~37 Trillion Cells · 11 Systems',
      readTime: '6 min read',
      formula: {
        label: 'Cardiac Output Equation',
        expression: 'CO = HR × SV',
        note: 'Cardiac output (CO, L/min) equals heart rate (beats/min) multiplied by stroke volume (L/beat).',
      },
      stats: [
        { label: 'Daily Heartbeats', value: '~100,000', detail: 'pumping ~7,200 L of blood' },
        { label: 'Brain Neurons', value: '~86B', detail: 'linked by ~100T synapses' },
        { label: 'Estimated Cells', value: '~37.2T', detail: 'renewing continuously' },
      ],
      concepts: [
        {
          title: 'Cardiovascular Transport Loop',
          body: 'The four-chambered heart drives two synchronized circuits: pulmonary circulation refreshes blood with oxygen across the lungs, while systemic circulation delivers nutrients and hormones through nearly 100,000 km of vessels.',
        },
        {
          title: 'Respiratory Gas Exchange',
          body: 'Each breath draws air into roughly 300 million microscopic alveoli surrounded by thin capillaries. Oxygen diffuses passively into hemoglobin while carbon dioxide exits, maintaining vital blood pH balance.',
        },
        {
          title: 'Nervous System & Electrical Signaling',
          body: 'Neurons transmit rapid electrochemical impulses called action potentials at speeds exceeding 100 meters per second along myelinated axons, coordinating reflexes, perception, memory, and voluntary movement.',
        },
        {
          title: 'Homeostasis & Feedback Control',
          body: 'Negative feedback loops constantly stabilize body temperature (~37 °C), blood glucose, hydration, and ion concentrations—ensuring enzymes operate smoothly despite shifting external environments.',
        },
      ],
      quiz: [
        {
          question: 'What protein inside red blood cells binds and transports oxygen?',
          options: ['Collagen', 'Insulin', 'Hemoglobin', 'Keratin'],
          answerIndex: 2,
          explanation: 'Iron-containing hemoglobin binds oxygen in the lungs and releases it inside metabolically active tissues.',
        },
        {
          question: 'If a resting heart beats 70 times/min with a stroke volume of 70 mL, what is cardiac output?',
          options: ['1.4 L/min', '4.9 L/min', '7.0 L/min', '14.0 L/min'],
          answerIndex: 1,
          explanation: 'CO = HR × SV = 70 × 0.07 L = 4.9 liters of blood pumped every minute at rest.',
        },
        {
          question: 'Gas exchange between inhaled air and blood takes place primarily in the:',
          options: ['Trachea rings', 'Alveoli', 'Sinus cavities', 'Bronchial cartilage'],
          answerIndex: 1,
          explanation: 'Thin-walled alveoli create enormous surface area for rapid diffusion of O₂ and CO₂.',
        },
      ],
    },
    {
      id: 'atoms-elements',
      index: '05',
      title: 'Atoms & Elements',
      category: 'Space & Physics',
      shortDesc: 'Nuclei, quantum electron shells, isotopes, and bonding',
      summary:
        'Everything tangible in the cosmos—stars, oceans, microprocessors, and DNA—is assembled from just 118 known chemical elements defined by the number of protons housed inside an atom’s tiny nucleus.',
      image: 'assets/images/atoms-elements.webp',
      imageAlt: '3D physics visualization of an atom with a glowing gold and steel-blue nucleus surrounded by concentric electron shells',
      objectPosition: 'center center',
      metric: '118 Elements · Subatomic Scale',
      readTime: '6 min read',
      formula: {
        label: 'Atomic Mass Number',
        expression: 'A = Z + N',
        note: 'Mass number (A) is the sum of protons (Z, atomic number) and neutrons (N) in the nucleus.',
      },
      stats: [
        { label: 'Known Elements', value: '118', detail: '94 occur naturally on Earth' },
        { label: 'Typical Atomic Width', value: '~0.1 nm', detail: '100,000× wider than nucleus' },
        { label: 'Mass in Nucleus', value: '99.94%', detail: 'concentrated in protons & neutrons' },
      ],
      concepts: [
        {
          title: 'Protons, Neutrons & Isotopes',
          body: 'An element’s chemical identity depends strictly on its proton count (Z). Varying neutron counts produce isotopes—like Carbon-12 and radioactive Carbon-14—that share chemical behavior yet differ in mass and nuclear stability.',
        },
        {
          title: 'Quantum Orbitals & Energy Levels',
          body: 'Electrons occupy discrete quantized orbitals described by probability clouds rather than rigid planetary tracks. Jumping between levels emits or absorbs photons whose exact color creates each element’s spectral barcode.',
        },
        {
          title: 'Chemical Bonding Mechanisms',
          body: 'Atoms bond to reach lower-energy valence configurations: ionic bonds transfer electrons between metals and nonmetals, covalent bonds share electron pairs inside molecules, and metallic bonds pool delocalized electrons.',
        },
        {
          title: 'Periodic Table Patterns',
          body: 'Elements arranged by increasing atomic number exhibit repeating trends in electronegativity, atomic radius, and reactivity—allowing chemists to predict properties of materials before synthesizing them.',
        },
      ],
      quiz: [
        {
          question: 'Which subatomic particle uniquely determines which chemical element an atom belongs to?',
          options: ['Neutron', 'Electron', 'Proton', 'Photon'],
          answerIndex: 2,
          explanation: 'The atomic number Z—the count of protons in the nucleus—uniquely defines each element on the periodic table.',
        },
        {
          question: 'Two atoms of the same element with different numbers of neutrons are called:',
          options: ['Ions', 'Isotopes', 'Allotropes', 'Molecules'],
          answerIndex: 1,
          explanation: 'Isotopes have identical proton counts (same element) but different neutron counts and mass numbers.',
        },
        {
          question: 'What kind of bond is formed when two atoms share electron pairs?',
          options: ['Covalent bond', 'Ionic bond', 'Hydrogen bridge', 'Gravity bond'],
          answerIndex: 0,
          explanation: 'Covalent bonds share valence electrons between atoms, as seen in water (H₂O) and carbon dioxide (CO₂).',
        },
      ],
    },
    {
      id: 'electricity-circuits',
      index: '06',
      title: 'Electricity & Circuits',
      category: 'Space & Physics',
      shortDesc: 'Current flow, voltage, resistance, and semiconductor logic',
      summary:
        'Controlled motion of electric charge transforms energy into light, heat, magnetism, and modern computation. From simple resistor loops to billions of nanoscale silicon transistors, circuits govern contemporary technology.',
      image: 'assets/images/electricity-circuits.webp',
      imageAlt: 'Macro photograph of a gold-plated silicon microprocessor with copper circuit traces illuminated by amber and cyan electrical pulses',
      objectPosition: 'center center',
      metric: 'V = I × R · Semiconductor Logic',
      readTime: '6 min read',
      formula: {
        label: 'Ohm’s Law & Power',
        expression: 'V = I · R    |    P = V · I',
        note: 'Voltage (V) drives electric current (I) against resistance (R); power dissipated (P) is measured in watts.',
      },
      stats: [
        { label: 'Unit of Charge', value: '1 C', detail: '≈ 6.24 × 10¹⁸ electrons' },
        { label: 'AC Grid Frequency', value: '50 / 60 Hz', detail: 'alternating worldwide' },
        { label: 'Modern Chip Scale', value: '2–5 nm', detail: 'transistor process nodes' },
      ],
      concepts: [
        {
          title: 'Voltage, Current & Resistance',
          body: 'Voltage measures electric potential difference per unit charge—the “push” driving electrons through a closed loop. Current measures charge flow rate in amperes, while resistance limits flow in ohms.',
        },
        {
          title: 'Series vs. Parallel Paths',
          body: 'Components in series share one current and divide voltage, so one open break stops the entire loop. Parallel branches share equal voltage independently, allowing home appliances to operate simultaneously.',
        },
        {
          title: 'Electromagnetism & Power Grids',
          body: 'Changing magnetic fields induce electric current (Faraday’s Law), enabling generators and transformers. High-voltage AC transmission lowers current along power lines, minimizing resistive heat losses (I²R) across continents.',
        },
        {
          title: 'Silicon Transistors & Digital Logic',
          body: 'Doped silicon switches current on and off billions of times per second inside microprocessors. Combined into logic gates (AND, OR, NOT), transistors encode every image, simulation, and web page in binary.',
        },
      ],
      quiz: [
        {
          question: 'According to Ohm’s Law, how much current flows through a 6 Ω resistor connected to a 12 V battery?',
          options: ['0.5 A', '2 A', '6 A', '72 A'],
          answerIndex: 1,
          explanation: 'Using I = V / R gives 12 V / 6 Ω = 2 amperes.',
        },
        {
          question: 'Why are household outlets wired in parallel rather than series?',
          options: ['To halve voltage', 'To stop all devices if one unplugs', 'So each branch receives full voltage independently', 'To avoid using insulators'],
          answerIndex: 2,
          explanation: 'Parallel wiring ensures each appliance gets the full supply voltage and stays on if another device turns off.',
        },
        {
          question: 'High-voltage transmission lines are used across power grids mainly to:',
          options: ['Reduce resistive I²R heat loss', 'Slow down electrons', 'Increase wire weight', 'Block alternating current'],
          answerIndex: 0,
          explanation: 'Raising voltage reduces current for the same power delivery, drastically lowering I²R energy lost as heat.',
        },
      ],
    },
    {
      id: 'gravity-motion',
      index: '07',
      title: 'Gravity & Motion',
      category: 'Space & Physics',
      shortDesc: 'Inertia, acceleration, orbits, and curved spacetime',
      summary:
        'From apples falling on Earth to galaxies spiraling across billions of light-years, classical mechanics and general relativity explain how forces shape trajectories and how mass bends the very fabric of spacetime.',
      image: 'assets/images/gravity-motion.webp',
      imageAlt: 'Rocky golden-lit planet curving translucent blue spacetime contours with a silver moon following a golden orbital trajectory',
      objectPosition: 'center center',
      metric: 'g = 9.81 m/s² · F = ma',
      readTime: '6 min read',
      formula: {
        label: 'Newton’s Universal Gravitation',
        expression: 'F = G · (m₁ · m₂) / r²',
        note: 'Gravitational attraction rises with both masses and weakens with the square of center-to-center distance (r).',
      },
      stats: [
        { label: 'Surface Gravity (Earth)', value: '9.81 m/s²', detail: 'standard free-fall accel.' },
        { label: 'Escape Velocity', value: '11.2 km/s', detail: 'to leave Earth’s gravity well' },
        { label: 'LEO Orbital Speed', value: '7.66 km/s', detail: '~27,600 km/h (ISS altitude)' },
      ],
      concepts: [
        {
          title: 'Newton’s Three Laws of Motion',
          body: 'Objects resist velocity changes through inertia unless acted on by a net force; acceleration scales with F = ma; and every action generates an equal, opposite reaction—the principle powering rocket propulsion.',
        },
        {
          title: 'Orbits as Continuous Free Fall',
          body: 'A satellite in orbit falls continuously toward Earth under gravity, yet moves sideways so fast that Earth’s spherical horizon curves away beneath it at the exact same rate—creating a perpetual curved path.',
        },
        {
          title: 'Inverse-Square Law',
          body: 'Gravity weakens quadratically with distance: moving twice as far from a planet’s center reduces gravitational pull to one quarter. Still, gravity has infinite reach, sculpting galaxy clusters.',
        },
        {
          title: 'Einstein’s Curved Spacetime',
          body: 'General relativity reveals that mass and energy warp the geometry of space and time. Light bends around massive stars (gravitational lensing) and clocks tick slightly slower deeper inside strong gravity wells.',
        },
      ],
      quiz: [
        {
          question: 'If the distance between two masses doubles, the gravitational force between them becomes:',
          options: ['Twice as strong', 'Half as strong', 'One-fourth as strong', 'Unchanged'],
          answerIndex: 2,
          explanation: 'Because gravity follows an inverse-square law (1/r²), doubling r reduces force by a factor of 2² = 4.',
        },
        {
          question: 'Why do astronauts aboard the International Space Station float in microgravity?',
          options: ['Earth has zero gravity at 400 km', 'Both station and astronauts are in continuous free fall', 'The cabin removes air pressure', 'Magnetic levitation'],
          answerIndex: 1,
          explanation: 'Gravity at ISS altitude is still ~90% as strong as at the surface; astronauts float because they fall continuously around Earth.',
        },
        {
          question: 'Which velocity is needed at Earth’s surface (ignoring air drag) to escape its gravity entirely?',
          options: ['1.6 km/s', '7.7 km/s', '11.2 km/s', '30.0 km/s'],
          answerIndex: 2,
          explanation: 'Earth’s escape velocity is approximately 11.2 km/s (~40,300 km/h).',
        },
      ],
    },
    {
      id: 'volcanoes-earth',
      index: '08',
      title: 'Volcanoes & Earth',
      category: 'Earth & Life',
      shortDesc: 'Tectonic plates, magma chambers, eruptions, and strata',
      summary:
        'Our planet’s crust behaves like a dynamic jigsaw of shifting lithospheric plates driven by deep mantle heat. Along plate boundaries and hotspots, volcanoes recycle rock, build continents, and enrich soils.',
      image: 'assets/images/volcanoes-earth.webp',
      imageAlt: 'Active volcanic crater at twilight with glowing molten golden-orange lava rivers cascading over dark basalt cliffs',
      objectPosition: 'center 38%',
      metric: '1,350+ Active Volcanoes',
      readTime: '6 min read',
      formula: {
        label: 'Magma Viscosity Drivers',
        expression: '↑ SiO₂ & ↓ T  ⇒  ↑ Viscosity',
        note: 'Silica-rich, cooler magmas trap dissolved gases and tend to erupt explosively compared to fluid basalt.',
      },
      stats: [
        { label: 'Core Temperature', value: '~5,500 °C', detail: 'comparable to Sun’s surface' },
        { label: 'Plate Drift Speed', value: '2–10 cm/yr', detail: 'similar to fingernail growth' },
        { label: 'Ring of Fire Share', value: '~75%', detail: 'of Earth’s active volcanoes' },
      ],
      concepts: [
        {
          title: 'Plate Tectonic Boundaries',
          body: 'Divergent ridges pull crust apart to produce basaltic seafloor magma. Subduction zones plunge dense oceanic plates into the mantle, releasing water that lowers rock melting points and fuels explosive volcanic arcs.',
        },
        {
          title: 'Shield vs. Stratovolcanoes',
          body: 'Fluid, low-silica basalt creates broad gentle shield volcanoes like Hawaii’s Mauna Loa. Thick, gas-trapping andesite and rhyolite stack into steep stratovolcanoes such as Mount Fuji capable of dramatic ash plumes.',
        },
        {
          title: 'Earth’s Internal Layers',
          body: 'Seismic waves map Earth’s interior: a solid iron-nickel inner core, liquid outer core generating our magnetic shield, convecting silicate mantle, and thin brittle crust where life resides.',
        },
        {
          title: 'Geological Renewal & Soils',
          body: 'While eruptions pose acute hazards, weathered volcanic ash supplies potassium, phosphorus, and trace minerals that create some of the most fertile agricultural lands on the planet.',
        },
      ],
      quiz: [
        {
          question: 'Which property makes a magma more viscous and more likely to erupt explosively?',
          options: ['Very low silica content', 'High silica content and trapped gas', 'High iron fluidity', 'Ocean water cooling on top'],
          answerIndex: 1,
          explanation: 'High-silica magmas polymerize into thick chains that resist flow and trap pressurized gases until explosive release.',
        },
        {
          question: 'Roughly what fraction of Earth’s active volcanoes lie around the Pacific Ring of Fire?',
          options: ['25%', '50%', '75%', '98%'],
          answerIndex: 2,
          explanation: 'Subduction trenches encircling the Pacific Ocean host about three-quarters of Earth’s active volcanoes.',
        },
        {
          question: 'Earth’s protective magnetic field is primarily generated by convection in the:',
          options: ['Brittle crust', 'Solid upper mantle', 'Liquid iron-nickel outer core', 'Stratosphere'],
          answerIndex: 2,
          explanation: 'Convecting molten metal in the outer core acts as a geodynamo, shielding Earth’s atmosphere from solar wind.',
        },
      ],
    },
    {
      id: 'dna-genetics',
      index: '09',
      title: 'DNA & Genetics',
      category: 'Earth & Life',
      shortDesc: 'Double helix structure, base pairing, genes, and heredity',
      summary:
        'Deoxyribonucleic acid stores the coded instructions for building and operating living organisms inside a remarkably compact double helix written with just four chemical letters: A, T, C, and G.',
      image: 'assets/images/dna-genetics.webp',
      imageAlt: 'Sculptural translucent glass DNA double helix with warm golden and ice-blue base pairs floating against a deep midnight background',
      objectPosition: 'center center',
      metric: '3.2B Base Pairs · 4 Bases',
      readTime: '6 min read',
      formula: {
        label: 'Chargaff Base-Pairing Rule',
        expression: 'A ≡ T (2 H-bonds)   |   G ≡ C (3 H-bonds)',
        note: 'Complementary strands mirror one another so cells can accurately duplicate DNA during division.',
      },
      stats: [
        { label: 'Human Genome Length', value: '~3.2 Gbp', detail: 'across 23 chromosome pairs' },
        { label: 'Protein-Coding Genes', value: '~20,000', detail: 'less than 2% of total DNA' },
        { label: 'Shared Human DNA', value: '99.9%', detail: 'identical across individuals' },
      ],
      concepts: [
        {
          title: 'The Double Helix Architecture',
          body: 'Two antiparallel sugar-phosphate backbones spiral around a central stack of nitrogenous bases. Because Adenine always pairs with Thymine and Cytosine with Guanine, each strand acts as an exact template for replication.',
        },
        {
          title: 'From Genes to Proteins',
          body: 'During transcription, RNA polymerase copies a gene into messenger RNA (mRNA). Ribosomes then read mRNA three letters (a codon) at a time during translation, assembling amino acids into folded functional proteins.',
        },
        {
          title: 'Mutations & Evolutionary Variation',
          body: 'Proofreading enzymes catch nearly all copying errors, yet rare mutations introduce new alleles. Natural selection preserves beneficial variants, gradually driving adaptation and biodiversity over generations.',
        },
        {
          title: 'Epigenetics & Gene Regulation',
          body: 'Every cell holds virtually the same genome, yet chemical tags turn genes on or off differently in neurons, skin cells, and liver tissue—letting identity emerge without altering the base sequence itself.',
        },
      ],
      quiz: [
        {
          question: 'Which nitrogenous base always pairs with Cytosine (C) in double-stranded DNA?',
          options: ['Adenine (A)', 'Thymine (T)', 'Guanine (G)', 'Uracil (U)'],
          answerIndex: 2,
          explanation: 'In DNA, Cytosine forms three hydrogen bonds strictly with Guanine (G), preserving helix width.',
        },
        {
          question: 'How many nucleotide bases make up a single mRNA codon specifying one amino acid?',
          options: ['2 bases', '3 bases', '4 bases', '6 bases'],
          answerIndex: 1,
          explanation: 'Three-letter codons produce 64 combinations—enough to code all 20 standard amino acids plus stop signals.',
        },
        {
          question: 'Approximately how much of the human genome directly encodes proteins?',
          options: ['Less than 2%', '25%', '60%', '95%'],
          answerIndex: 0,
          explanation: 'Only ~1.5–2% encodes proteins directly; non-coding regions help regulate gene timing and chromosome structure.',
        },
      ],
    },
    {
      id: 'sound-waves',
      index: '10',
      title: 'Sound & Waves',
      category: 'Space & Physics',
      shortDesc: 'Frequency, amplitude, standing waves, and acoustic resonance',
      summary:
        'Mechanical vibrations traveling as alternating zones of compression and rarefaction carry acoustic energy through air, water, and solids—turning physical motion into music, speech, sonar, and seismic maps.',
      image: 'assets/images/sound-waves.webp',
      imageAlt: 'High-resolution Cymatics photograph showing crisp hexagonal standing-wave ripples rim-lit in amber and ice-blue across dark water',
      objectPosition: 'center center',
      metric: '343 m/s · 20 Hz – 20 kHz',
      readTime: '5 min read',
      formula: {
        label: 'Fundamental Wave Equation',
        expression: 'v = f · λ',
        note: 'Wave speed (v) equals frequency in hertz (f) multiplied by wavelength in meters (λ).',
      },
      stats: [
        { label: 'Speed in Dry Air (20 °C)', value: '343 m/s', detail: '~1,235 km/h' },
        { label: 'Human Hearing Range', value: '20–20k Hz', detail: 'infrasound to ultrasound' },
        { label: 'Speed in Seawater', value: '~1,500 m/s', detail: '4.4× faster than air' },
      ],
      concepts: [
        {
          title: 'Longitudinal Waves & Media',
          body: 'Unlike light, sound cannot travel across a vacuum. It requires elastic particles that push and pull neighbors back and forth parallel to wave propagation, traveling fastest through rigid solids and liquids.',
        },
        {
          title: 'Pitch, Loudness & Decibels',
          body: 'Frequency controls perceived pitch—higher Hz means sharper notes—while amplitude governs intensity. The decibel scale is logarithmic: each +10 dB increase represents ten times more acoustic energy.',
        },
        {
          title: 'Interference & Standing Waves',
          body: 'Overlapping waves add constructively when crests align and cancel destructively when out of phase. Confined in a guitar string, organ pipe, or Cymatics water plate, reflections lock into symmetric standing-wave nodes.',
        },
        {
          title: 'Doppler Shift & Resonance',
          body: 'A moving source compresses waves ahead and stretches them behind, shifting pitch as an ambulance speeds past. Resonance amplifies vibration strongly when driving frequency matches an object’s natural frequency.',
        },
      ],
      quiz: [
        {
          question: 'Why does sound travel roughly four times faster in water than in air?',
          options: ['Water is colder', 'Water particles are packed closer with stronger restoring forces', 'Light speeds up sound', 'Air blocks frequency'],
          answerIndex: 1,
          explanation: 'Tightly coupled liquid molecules transmit compression pulses much faster than sparse gas molecules.',
        },
        {
          question: 'At 343 m/s, what is the wavelength of a 343 Hz sound wave in air?',
          options: ['0.1 m', '1.0 m', '10 m', '343 m'],
          answerIndex: 1,
          explanation: 'From v = f · λ, wavelength λ = 343 / 343 = 1.0 meter.',
        },
        {
          question: 'What happens to a sound wave’s perceived pitch as an ambulance approaches you rapidly?',
          options: ['It sounds higher pitched', 'It sounds lower pitched', 'It becomes silent', 'Its speed halves'],
          answerIndex: 0,
          explanation: 'The Doppler effect compresses wavefronts ahead of a moving source, increasing observed frequency (pitch).',
        },
      ],
    },
  ]);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TOPICS: TOPICS };
  }
  if (root) {
    root.SCIENCEXPLOR_TOPICS = TOPICS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
