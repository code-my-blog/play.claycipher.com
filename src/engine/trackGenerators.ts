import type { CurriculumTrackId, QuizQuestion } from '../types/game';
import { isIndianTrack } from './curriculumSelection';
import { chapterIdForConcept, poolKeyFor, rngFor, shuffleWithRng, type PoolQuery } from './questionPools';

function optionsFrom(rng: () => number, correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors.filter((item) => item !== correct)]));
  while (unique.length < 4) unique.push(`${correct} (${unique.length})`);
  const mixed = shuffleWithRng(rng, unique.slice(0, 4));
  return { options: mixed, correctIndex: mixed.indexOf(correct) };
}

function trackQuestion(
  query: PoolQuery,
  index: number,
  fields: Omit<QuizQuestion, 'id' | 'subject' | 'grades' | 'boards' | 'difficulty' | 'chapterId'> & { chapterId?: string }
): QuizQuestion {
  return {
    id: `draft-${index}`,
    subject: query.subject,
    chapterId: fields.chapterId ?? query.chapterId ?? chapterIdForConcept(query.conceptId, query.grade, query.subject),
    grades: [query.grade, query.grade],
    boards: [query.track],
    prompt: fields.prompt,
    formula: fields.formula,
    options: fields.options,
    correctIndex: fields.correctIndex,
    hint: fields.hint,
    explanation: fields.explanation,
    difficulty: query.difficulty,
  };
}

function money(track: CurriculumTrackId, amount: number): string {
  if (track === 'japan') return `¥${amount}`;
  if (track === 'china') return `${amount} yuan`;
  if (track === 'singapore') return `$${amount}`;
  return `₹${amount}`;
}

function pickFact(
  query: PoolQuery,
  index: number,
  rng: () => number,
  facts: Array<[string, string, string[], string, string]>
): QuizQuestion {
  const [prompt, correct, distractors, hint, explanation] = facts[index % facts.length];
  const round = Math.floor(index / facts.length) + 1;
  const { options, correctIndex } = optionsFrom(rng, correct, distractors);
  return trackQuestion(query, index, {
    prompt: query.difficulty === 1 && round === 1 ? prompt : `${prompt} (Class ${query.grade}, set ${round})`,
    options,
    correctIndex,
    hint,
    explanation,
  });
}

const JAPAN_SCIENCE: Record<string, Array<[string, string, string[], string, string]>> = {
  seikatsu: [
    ['Which of these is a living thing?', 'A sprouting bean', ['A stone', 'A plastic cup', 'A metal spoon'], 'Living things grow and need water.', 'A sprouting bean is alive and grows.'],
    ['In which season do many trees in Japan lose their leaves?', 'Autumn', ['Midsummer only', 'Only during typhoons', 'Never'], 'Leaves change colour and fall.', 'Many trees shed leaves in autumn.'],
    ['What do plants need to grow?', 'Water and sunlight', ['Only darkness', 'Only plastic', 'Only metal'], 'Keep a plant near a window and water it.', 'Plants need water and sunlight to grow.'],
    ['Which animal lays eggs and has feathers?', 'A bird', ['A cat', 'A frog only', 'A fish only'], 'Look for feathers.', 'Birds have feathers and lay eggs.'],
  ],
  g3: [
    ['A magnet attracts which object?', 'An iron nail', ['A wooden stick', 'A plastic spoon', 'A paper sheet'], 'Magnets attract some metals.', 'Magnets attract iron and some other metals.'],
    ['A simple circuit needs a dry cell, wires, and:', 'A bulb', ['A magnet only', 'A plant only', 'A stone'], 'The bulb lights when the circuit is closed.', 'A closed circuit with a cell can light a bulb.'],
    ['An insect has how many legs?', '6', ['4', '8', '2'], 'Count the legs on a beetle or ant.', 'Insects have six legs.'],
    ['The Sun appears to move across the sky from:', 'East to west', ['West to east', 'North to south only', 'It stays fixed'], 'Shadows change during the day.', 'The Sun appears to rise in the east and set in the west.'],
  ],
  g4: [
    ['Air takes up:', 'Space', ['No space', 'Only colour', 'Only sound'], 'A balloon fills with air.', 'Air occupies space.'],
    ['When water is heated strongly it can turn into:', 'Water vapour', ['Ice', 'Stone', 'Metal'], 'Look at steam above hot water.', 'Heating can change liquid water into water vapour.'],
    ['Bones help the body to:', 'Support and protect', ['Make sunlight', 'Produce soil', 'Create wind'], 'The skeleton holds the body up.', 'Bones support the body and protect organs.'],
    ['The Moon is visible because it:', 'Reflects sunlight', ['Burns like the Sun', 'Makes its own fire', 'Is a star'], 'The Moon does not produce its own light.', 'We see the Moon by reflected sunlight.'],
  ],
  g5: [
    ['When salt dissolves in water, the salt:', 'Spreads through the water', ['Disappears from the universe', 'Turns into air only', 'Becomes a magnet'], 'The water still tastes salty.', 'Dissolved salt is still present in the water.'],
    ['A pendulum’s swing time depends mainly on:', 'The length of the string', ['The colour of the bob', 'The name of the bob', 'The room number'], 'Change the length and time several swings.', 'Pendulum period depends on length, not on bob mass in the elementary model.'],
    ['An electromagnet becomes stronger when:', 'More current flows or more turns are used', ['The wire is painted blue', 'The battery is removed', 'The coil is made of wood'], 'A coil around an iron core can attract iron.', 'An electromagnet is stronger with more current or more turns.'],
    ['Flowers that form fruits usually need:', 'Pollination', ['Only darkness', 'Only magnets', 'Only ice'], 'Pollen must reach the pistil.', 'Pollination is needed for many plants to form seeds and fruits.'],
  ],
  g6: [
    ['Burning needs a fuel, heat, and:', 'Oxygen', ['Helium', 'Neon', 'Argon only'], 'A candle goes out if air is blocked.', 'Combustion needs oxygen from the air.'],
    ['An acid turns blue litmus paper:', 'Red', ['Green', 'Black', 'It stays blue'], 'Use the litmus colour change.', 'Acids turn blue litmus red.'],
    ['An alkali turns red litmus paper:', 'Blue', ['Yellow', 'Black', 'It stays red'], 'Alkalis are the opposite of acids on litmus.', 'Alkalis turn red litmus blue.'],
    ['A lever can lift a load more easily when the effort is applied:', 'Farther from the fulcrum', ['Exactly on the fulcrum', 'Only with a magnet', 'Only in water'], 'Think of a seesaw.', 'A longer effort arm makes a lever easier to use.'],
  ],
  jh: [
    ['A plant cell, unlike an animal cell, usually has a:', 'Cell wall and chloroplasts', ['Only a nucleus with no membrane', 'No cytoplasm', 'No DNA'], 'Look for the rigid outer wall.', 'Plant cells have a cell wall and often chloroplasts.'],
    ['In a chemical change, a new:', 'Substance is formed', ['Name is written only', 'Colour of the notebook changes', 'Shadow appears'], 'Burning and rusting are examples.', 'A chemical change produces a new substance.'],
    ['The three states of matter taught in junior science are solid, liquid, and:', 'Gas', ['Light', 'Sound', 'Shadow'], 'Water can be ice, liquid, or vapour.', 'Matter is commonly studied as solid, liquid, and gas.'],
    ['An earthquake is related to movement of:', 'The ground / crust', ['Only clouds', 'Only ocean colour', 'Only plant leaves'], 'Seismic waves travel through the Earth.', 'Earthquakes come from sudden movement in the Earth’s crust.'],
  ],
  hsPhysics: [
    ['Speed is distance divided by:', 'Time', ['Mass', 'Force', 'Temperature'], 'v = distance / time.', 'Speed = distance ÷ time.'],
    ['A force can change an object’s:', 'Motion', ['Chemical symbol', 'Name only', 'Calendar date'], 'Pushes and pulls are forces.', 'A force can start, stop, or change motion.'],
    ['Kinetic energy depends on mass and:', 'Speed', ['Colour', 'Name', 'Volume only'], 'Faster objects have more kinetic energy.', 'Kinetic energy increases with mass and with speed.'],
    ['In the basic high-school model, work is force times:', 'Distance moved in the force direction', ['Temperature', 'Time of day', 'Colour'], 'W = F × d when they are parallel.', 'Work equals force times displacement in the force direction.'],
  ],
  hsChem: [
    ['The atomic number of an element equals the number of:', 'Protons', ['Neutrons only', 'Electron shells only', 'Isotopes'], 'Look at the periodic table.', 'Atomic number is the number of protons.'],
    ['Atoms of the same element with different neutron counts are:', 'Isotopes', ['Ions only', 'Molecules only', 'Mixtures'], 'Same proton number, different mass number.', 'Isotopes have the same atomic number and different mass numbers.'],
    ['A chemical bond that shares electron pairs is:', 'Covalent', ['Only metallic always', 'Only ionic always', 'Not a bond'], 'Many molecules share electrons.', 'Covalent bonds form when atoms share electrons.'],
    ['An ion with a positive charge has:', 'Lost electrons', ['Gained protons from another atom always', 'Lost neutrons only', 'Gained neutrons only'], 'Electrons are negative.', 'A positive ion has lost one or more electrons.'],
  ],
  hsBio: [
    ['The basic unit of living things is the:', 'Cell', ['Organ', 'Tissue only', 'Ecosystem only'], 'All organisms are made of cells.', 'The cell is the basic unit of life.'],
    ['DNA mainly stores:', 'Genetic information', ['Only water', 'Only starch', 'Only oxygen'], 'Genes are DNA sequences.', 'DNA stores genetic information.'],
    ['Photosynthesis in green plants produces glucose and:', 'Oxygen', ['Nitrogen gas only', 'Helium', 'Salt'], 'Plants take in carbon dioxide.', 'Photosynthesis releases oxygen.'],
    ['Homeostasis means keeping the body’s internal conditions:', 'Stable', ['Always changing without control', 'Equal to the outside temperature always', 'Free of all cells'], 'Temperature and water balance are examples.', 'Homeostasis keeps internal conditions within a stable range.'],
  ],
};

const CHINA_SCIENCE: Record<string, Array<[string, string, string[], string, string]>> = {
  g12: [
    ['To compare two objects, a first science step is to:', 'Observe them carefully', ['Guess without looking', 'Hide both objects', 'Change their names'], 'Use the senses safely.', 'Observation and comparison are the starting skills in Grades 1–2 science.'],
    ['Which object is living?', 'A growing seedling', ['A pebble', 'A glass marble', 'A metal key'], 'Living things grow.', 'A seedling is living; a pebble is not.'],
    ['Ice, liquid water, and steam are:', 'The same substance in different forms', ['Three unrelated metals', 'Three kinds of soil', 'Three animals'], 'Heat or cold can change water.', 'Water can appear as ice, liquid, or vapour.'],
    ['The Sun gives Earth:', 'Light and heat', ['Only soil', 'Only salt', 'Only plastic'], 'Daylight feels warm.', 'The Sun is a source of light and heat.'],
  ],
  g36: [
    ['A plant takes in water mainly through its:', 'Roots', ['Flowers only', 'Fruits only', 'Petals only'], 'Roots grow into the soil.', 'Roots absorb water and minerals.'],
    ['Air is a:', 'Mixture of gases', ['Single metal', 'Type of rock', 'Kind of soil'], 'Air contains oxygen and nitrogen.', 'Air is a mixture, mainly nitrogen and oxygen.'],
    ['A material that lets light pass through easily is:', 'Transparent', ['Opaque always', 'Magnetic always', 'Living always'], 'Clear glass is an example.', 'Transparent materials let light pass through.'],
    ['The Earth moves around the:', 'Sun', ['Moon only', 'Mars only', 'Pole Star only'], 'One year is one orbit.', 'Earth revolves around the Sun.'],
  ],
  g79: [
    ['A physical property used to identify a metal is often:', 'Conducting electricity', ['Having a flower', 'Growing leaves', 'Making honey'], 'Metals often conduct heat and electricity.', 'Many metals conduct electricity.'],
    ['Purifying muddy water can start with:', 'Settling and filtration', ['Adding soil', 'Boiling away all atoms', 'Freezing the mud into metal'], 'Let the mud settle, then filter.', 'Settling and filtration remove many undissolved solids.'],
    ['Oxygen in air is needed for:', 'Burning and respiration', ['Only magnetism', 'Only shadows', 'Only echoes'], 'A candle needs oxygen.', 'Oxygen supports combustion and respiration.'],
    ['An element is made of:', 'One kind of atom', ['Many unrelated mixtures only', 'Only living cells', 'Only weather'], 'Iron and oxygen are elements.', 'An element consists of one type of atom.'],
  ],
  hsPhysics: [
    ['Velocity includes speed and:', 'Direction', ['Colour', 'Mass only', 'Temperature only'], 'Velocity is a vector.', 'Velocity is speed with direction.'],
    ['Newton’s first law says an object keeps its motion unless a:', 'Net force acts', ['Name is changed', 'Colour is changed', 'Shadow appears'], 'Inertia.', 'An unbalanced force is needed to change motion.'],
    ['Mechanical energy includes kinetic energy and:', 'Potential energy', ['Only sound names', 'Only calendar time', 'Only colour'], 'A raised object has gravitational potential energy.', 'Mechanical energy is kinetic plus potential energy.'],
    ['In a series circuit, the current is:', 'The same through each component', ['Zero in every resistor', 'Different in every series part always', 'Unrelated to the cell'], 'One path for charge.', 'Series components carry the same current.'],
  ],
  hsChem: [
    ['The mole is a unit for:', 'Amount of substance', ['Temperature', 'Force', 'Time'], 'n = N / N_A.', 'The mole counts particles as an amount of substance.'],
    ['Acids in water produce:', 'Hydrogen ions (H⁺ / H₃O⁺)', ['Only neutrons', 'Only noble gases', 'Only metals'], 'pH is below 7 for many acids.', 'Acids increase the hydrogen-ion concentration in water.'],
    ['Oxidation–reduction reactions involve:', 'Electron transfer', ['Only a change of container', 'Only a change of label', 'Only melting ice'], 'One species loses electrons, another gains them.', 'Redox reactions transfer electrons.'],
    ['Organic compounds are based mainly on:', 'Carbon', ['Helium', 'Neon', 'Argon'], 'Hydrocarbons contain carbon and hydrogen.', 'Organic chemistry studies carbon compounds.'],
  ],
  hsBio: [
    ['The cell membrane controls:', 'What enters and leaves the cell', ['Only the cell’s name', 'Only outside weather', 'Only rock type'], 'It is selectively permeable.', 'The membrane regulates exchange with the surroundings.'],
    ['Enzymes are mostly:', 'Proteins that speed reactions', ['Metals that store sunlight', 'Gases that form rocks', 'Salts that make magnets'], 'They lower activation energy.', 'Most enzymes are protein catalysts.'],
    ['Mitosis produces daughter cells with:', 'The same chromosome number', ['Half the chromosomes always', 'No DNA', 'Only RNA and no nucleus'], 'Growth and repair use mitosis.', 'Mitosis keeps the chromosome number constant.'],
    ['An ecosystem includes living things and their:', 'Non-living environment', ['Only scientific names', 'Only laboratory glass', 'Only textbook pages'], 'Energy flows through food chains.', 'An ecosystem includes organisms and the abiotic environment.'],
  ],
};

const SINGAPORE_SCIENCE: Record<string, Array<[string, string, string[], string, string]>> = {
  g12: [
    ['Which of these is a living thing?', 'A cat', ['A chair', 'A spoon', 'A stone'], 'Living things grow and need food.', 'A cat is living; a chair is not.'],
    ['Which material is waterproof?', 'Plastic', ['Tissue paper', 'Cotton wool', 'A dry sponge only'], 'Water does not soak through it easily.', 'Plastic is waterproof compared with tissue paper.'],
    ['We use our eyes to:', 'See', ['Hear', 'Smell', 'Taste'], 'Sight is one of the senses.', 'Eyes are used for seeing.'],
    ['A plant needs water, air, and:', 'Light', ['Plastic bags', 'Metal coins', 'Glass marbles'], 'Keep a plant near a window.', 'Plants need light, water, and air.'],
  ],
  g3: [
    ['A magnet can attract:', 'A steel paper clip', ['A wooden block', 'A plastic straw', 'A rubber band'], 'Test with a magnet.', 'Magnets attract some metals such as steel.'],
    ['Living things can be grouped by:', 'Similar characteristics', ['Only their colour names', 'Only their prices', 'Only their shadows'], 'Look at body covering or how they move.', 'Classification uses shared characteristics.'],
    ['Plants make food in their:', 'Leaves', ['Roots only', 'Flowers only', 'Fruits only'], 'Leaves contain chlorophyll.', 'Leaves make food by photosynthesis.'],
    ['Push and pull are examples of:', 'Forces', ['Colours', 'Habits', 'Habitats only'], 'A force can change motion.', 'A force is a push or a pull.'],
  ],
  g4: [
    ['Matter is anything that has mass and:', 'Takes up space', ['Has a name only', 'Has a colour only', 'Has a price'], 'Solids, liquids, and gases are matter.', 'Matter has mass and occupies space.'],
    ['Heat can travel through a metal spoon because metal is a:', 'Good conductor', ['Good insulator always', 'Living thing', 'Magnet always'], 'The handle can get warm.', 'Metals are generally good conductors of heat.'],
    ['The human digestive system starts at the:', 'Mouth', ['Lungs', 'Heart', 'Kidney'], 'Food is chewed and mixed with saliva.', 'Digestion begins in the mouth.'],
    ['Light travels in:', 'Straight lines', ['Only circles', 'Only zigzags through empty space always', 'Only through metal'], 'Shadows form when light is blocked.', 'Light travels in straight lines.'],
  ],
  g5: [
    ['The water cycle includes evaporation, condensation, and:', 'Precipitation', ['Magnetism', 'Combustion only', 'Rusting only'], 'Rain is a form of precipitation.', 'Precipitation returns water from clouds to Earth.'],
    ['Plant transport of water from roots to leaves is mainly through:', 'Xylem', ['Petals', 'Fruits', 'Seeds only'], 'Xylem vessels carry water.', 'Xylem transports water and minerals.'],
    ['An electrical circuit must be:', 'Closed for current to flow', ['Open forever', 'Made only of wood', 'Filled with sand'], 'A switch can open or close the path.', 'Current flows in a closed circuit.'],
    ['Reproduction in flowering plants involves:', 'Flowers', ['Only roots', 'Only stems with no flowers ever', 'Only soil particles'], 'Pollen and ovules are involved.', 'Flowers are the reproductive parts of flowering plants.'],
  ],
  g6: [
    ['Photosynthesis needs light, water, and:', 'Carbon dioxide', ['Helium', 'Neon', 'Argon'], 'Oxygen is released.', 'Green plants use carbon dioxide, water, and light to make food.'],
    ['A force can change an object’s:', 'Shape or motion', ['Name only', 'Price only', 'Label only'], 'A spring can stretch.', 'Forces can change shape or motion.'],
    ['Energy from the Sun reaches plants and then:', 'Animals that eat plants', ['Only rocks', 'Only metals', 'Only plastic'], 'Food chains start with producers.', 'Animals get energy by eating plants or other animals.'],
    ['Friction is a force that:', 'Opposes motion', ['Always speeds objects up', 'Creates mass', 'Removes gravity'], 'Rough surfaces increase friction.', 'Friction opposes relative motion between surfaces.'],
  ],
  lowerSec: [
    ['The particle model says solids have particles that:', 'Vibrate in fixed positions', ['Move freely far apart always', 'Do not exist', 'Are only light rays'], 'Solids keep their shape.', 'Solid particles vibrate about fixed positions.'],
    ['A solution is a:', 'Mixture with a solute dissolved in a solvent', ['Pure element always', 'Single atom only', 'Type of force'], 'Salt water is a solution.', 'A solution is a solute dissolved in a solvent.'],
    ['Cells that work together form a:', 'Tissue', ['Planet', 'Force', 'Shadow'], 'Muscle tissue is an example.', 'A tissue is a group of similar cells.'],
    ['Energy cannot be created or destroyed; it is:', 'Converted from one form to another', ['Always lost as names', 'Only stored in labels', 'Unrelated to motion'], 'Conservation of energy.', 'Energy is converted, not created or destroyed.'],
  ],
  upperPhysics: [
    ['Acceleration is the rate of change of:', 'Velocity', ['Mass', 'Colour', 'Name'], 'a = Δv / Δt.', 'Acceleration is change in velocity per unit time.'],
    ['Ohm’s law relates voltage, current, and:', 'Resistance', ['Mass', 'Volume only', 'Temperature name'], 'V = IR.', 'V = I × R.'],
    ['The SI unit of energy is the:', 'Joule', ['Newton', 'Pascal', 'Watt only as energy'], 'Work and energy share this unit.', 'Energy is measured in joules.'],
    ['A wave transfers:', 'Energy without transferring matter overall', ['Mass of the whole medium away', 'Only the source object', 'Only a label'], 'Sound and light are waves.', 'Waves transfer energy, not bulk matter.'],
  ],
  upperChem: [
    ['The atomic number is the number of:', 'Protons', ['Neutrons only', 'Shells only', 'Isotopes'], 'It identifies the element.', 'Atomic number equals proton number.'],
    ['An acid reacts with a carbonate to produce a salt, water, and:', 'Carbon dioxide', ['Oxygen only', 'Hydrogen only', 'Nitrogen only'], 'Limewater turns milky with CO₂.', 'Acid + carbonate → salt + water + carbon dioxide.'],
    ['Electrolysis uses:', 'Electricity to drive a chemical change', ['Only sunlight names', 'Only magnetism labels', 'Only filtration paper'], 'Ions move to electrodes.', 'Electrolysis uses electric current to cause chemical change.'],
    ['A homologous series has members with the same:', 'Functional group', ['Always the same boiling point', 'Always the same colour', 'Always the same mass'], 'Alkanes are an example.', 'Members of a homologous series share a functional group.'],
  ],
  upperBio: [
    ['Enzymes work best at an:', 'Optimum temperature and pH', ['Any temperature with no limit', 'Only 0 °C always', 'Only in dry salt'], 'Too much heat denatures many enzymes.', 'Each enzyme has an optimum temperature and pH.'],
    ['Osmosis is the movement of water through a:', 'Partially permeable membrane', ['Thick metal wall', 'Vacuum with no membrane', 'Closed wooden box always'], 'Water moves from higher to lower water potential.', 'Osmosis is water movement across a partially permeable membrane.'],
    ['Aerobic respiration needs:', 'Oxygen', ['Helium', 'Neon', 'Argon'], 'Glucose is broken down to release energy.', 'Aerobic respiration uses oxygen to release energy from food.'],
    ['Genes are sections of:', 'DNA', ['Starch only', 'Cellulose only', 'Oxygen gas'], 'They code for proteins.', 'Genes are DNA sequences that code for inherited traits.'],
  ],
};

function japanScienceFacts(grade: number): Array<[string, string, string[], string, string]> {
  if (grade <= 2) return JAPAN_SCIENCE.seikatsu;
  if (grade === 3) return JAPAN_SCIENCE.g3;
  if (grade === 4) return JAPAN_SCIENCE.g4;
  if (grade === 5) return JAPAN_SCIENCE.g5;
  if (grade === 6) return JAPAN_SCIENCE.g6;
  if (grade <= 9) return JAPAN_SCIENCE.jh;
  return JAPAN_SCIENCE.hsPhysics;
}

function chinaScienceFacts(grade: number): Array<[string, string, string[], string, string]> {
  if (grade <= 2) return CHINA_SCIENCE.g12;
  if (grade <= 6) return CHINA_SCIENCE.g36;
  if (grade <= 9) return CHINA_SCIENCE.g79;
  return CHINA_SCIENCE.hsPhysics;
}

function singaporeScienceFacts(grade: number): Array<[string, string, string[], string, string]> {
  if (grade <= 2) return SINGAPORE_SCIENCE.g12;
  if (grade === 3) return SINGAPORE_SCIENCE.g3;
  if (grade === 4) return SINGAPORE_SCIENCE.g4;
  if (grade === 5) return SINGAPORE_SCIENCE.g5;
  if (grade === 6) return SINGAPORE_SCIENCE.g6;
  if (grade <= 8) return SINGAPORE_SCIENCE.lowerSec;
  return SINGAPORE_SCIENCE.upperPhysics;
}

function mathNumeric(
  query: PoolQuery,
  index: number,
  rng: () => number,
  prompt: string,
  answer: string,
  distractors: string[],
  hint: string,
  explanation: string,
  formula?: string
): QuizQuestion {
  const { options, correctIndex } = optionsFrom(rng, answer, distractors);
  return trackQuestion(query, index, { prompt, formula, options, correctIndex, hint, explanation });
}

function japanMath(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const g = query.grade;
  const d = query.difficulty;
  const bump = (d - 1) * 3;
  if (g <= 2) {
    const a = 4 + (index % 12) + bump;
    const b = 2 + (Math.floor(index / 12) % 8);
    const ans = a + b;
    return mathNumeric(query, index, rng, `A class has ${a} red cards and ${b} blue cards. How many cards are there?`, `${ans}`, [`${ans + 1}`, `${Math.max(0, ans - 2)}`, `${a}`], `Add ${a} and ${b}.`, `${a} + ${b} = ${ans}.`, `${a} + ${b} = ?`);
  }
  if (g === 3) {
    const groups = 3 + (index % 6);
    const each = 2 + (Math.floor(index / 6) % 7) + (d === 3 ? 1 : 0);
    const total = groups * each;
    if (index % 2 === 0) {
      return mathNumeric(query, index, rng, `${groups} bags each hold ${each} counters. How many counters in all?`, `${total}`, [`${total + each}`, `${groups + each}`, `${total - groups}`], 'Multiply bags by counters in each bag.', `${groups} × ${each} = ${total}.`, `${groups} \\times ${each} = ?`);
    }
    const km = 2 + (index % 8);
    return mathNumeric(query, index, rng, `How many metres are in ${km} km?`, `${km * 1000} m`, [`${km * 100} m`, `${km * 10} m`, `${km * 10000} m`], '1 km = 1000 m.', `${km} km = ${km * 1000} m.`);
  }
  if (g === 4) {
    const side = 4 + (index % 10) + bump;
    if (index % 2 === 0) {
      return mathNumeric(query, index, rng, `A square has side ${side} cm. What is its area?`, `${side * side} cm²`, [`${side * 4} cm²`, `${side * 2} cm²`, `${side * side + side} cm²`], 'Area = side × side.', `Area = ${side} × ${side} = ${side * side} cm².`);
    }
    const angle = [30, 45, 60, 90, 120][index % 5];
    return mathNumeric(query, index, rng, `An angle of ${angle}° is:`, angle < 90 ? 'acute' : angle === 90 ? 'right' : 'obtuse', ['straight only', 'full turn only', 'zero'], 'Compare with 90°.', `${angle}° is ${angle < 90 ? 'acute' : angle === 90 ? 'a right angle' : 'obtuse'}.`);
  }
  if (g === 5) {
    const whole = 20 + (index % 40) + bump * 2;
    const pct = [10, 20, 25, 50][index % 4];
    const part = (whole * pct) / 100;
    return mathNumeric(query, index, rng, `What is ${pct}% of ${whole}?`, `${part}`, [`${part + 2}`, `${whole - pct}`, `${pct}`], `Find ${pct}/100 of ${whole}.`, `${pct}% of ${whole} = ${part}.`);
  }
  if (g === 6) {
    const speed = 4 + (index % 8) + d;
    const time = 2 + (Math.floor(index / 8) % 5);
    const dist = speed * time;
    return mathNumeric(query, index, rng, `A bicycle travels at ${speed} km/h for ${time} hours. How far does it go?`, `${dist} km`, [`${speed + time} km`, `${dist + speed} km`, `${speed} km`], 'Distance = speed × time.', `${speed} × ${time} = ${dist} km.`);
  }
  if (g === 7) {
    const x = 3 + (index % 10);
    const a = 2 + (index % 5);
    const b = 4 + (index % 7) + d;
    const c = a * x + b;
    return mathNumeric(query, index, rng, 'Solve for x.', `x = ${x}`, [`x = ${x + 1}`, `x = ${x - 1}`, `x = ${c}`], `Subtract ${b}, then divide by ${a}.`, `${a}x + ${b} = ${c} ⇒ x = ${x}.`, `${a}x + ${b} = ${c}`);
  }
  if (g === 8) {
    const k = 2 + (index % 6);
    const x1 = 3 + (Math.floor(index / 6) % 4);
    const y1 = k * x1;
    const x2 = x1 + 2 + (index % 3);
    return mathNumeric(
      query,
      index,
      rng,
      `y is proportional to x. If y = ${y1} when x = ${x1}, find y when x = ${x2}.`,
      `${k * x2}`,
      [`${y1 + x2}`, `${k + x2}`, `${y1}`],
      `Find k = y/x = ${y1}/${x1} = ${k}.`,
      `k = ${k}, so y = ${k} × ${x2} = ${k * x2}.`,
      `y = kx`
    );
  }
  if (g === 9) {
    const triples: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [7, 24, 25]];
    const [p, q, r] = triples[index % triples.length];
    const scale = d;
    return mathNumeric(query, index, rng, `A right triangle has legs ${p * scale} and ${q * scale}. Find the hypotenuse.`, `${r * scale}`, [`${(p + q) * scale}`, `${r * scale + 1}`, `${Math.abs(q - p) * scale}`], 'Use Pythagoras: a² + b² = c².', `${p * scale}² + ${q * scale}² = ${r * scale}².`);
  }
  if (g <= 11) {
    const h = 1 + (index % 5);
    const k = index % 4;
    const x = h + 1 + (index % 3);
    const y = (x - h) * (x - h) + k;
    return mathNumeric(query, index, rng, `For y = (x − ${h})² + ${k}, find y when x = ${x}.`, `${y}`, [`${y + 1}`, `${(x - h) * (x - h)}`, `${k}`], 'Substitute the x-value into the quadratic.', `y = (${x} − ${h})² + ${k} = ${y}.`, `y = (x - ${h})^2 + ${k}`);
  }
  const deg = [0, 30, 45, 60, 90][index % 5];
  const values: Record<number, string> = { 0: '0', 30: '1/2', 45: '1/√2', 60: '√3/2', 90: '1' };
  return mathNumeric(query, index, rng, `What is sin ${deg}°?`, values[deg], ['1', '0', '√3/2'].filter((item) => item !== values[deg]).concat(['√2/2']), 'Use the standard unit-circle values taught with trigonometric ratios.', `sin ${deg}° = ${values[deg]}.`);
}

function chinaMath(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const g = query.grade;
  const d = query.difficulty;
  if (g <= 2) {
    const a = 5 + (index % 10) + (d - 1) * 2;
    const b = 3 + (Math.floor(index / 10) % 7);
    return mathNumeric(query, index, rng, `There are ${a} picture books and ${b} story books. How many books altogether?`, `${a + b}`, [`${a + b + 1}`, `${a}`, `${b}`], 'Add the two groups.', `${a} + ${b} = ${a + b}.`);
  }
  if (g <= 4) {
    const length = 5 + (index % 9) + d;
    const width = 3 + (Math.floor(index / 9) % 5);
    if (index % 2 === 0) {
      const area = length * width;
      return mathNumeric(query, index, rng, `A rectangle is ${length} cm long and ${width} cm wide. Find its area.`, `${area} cm²`, [`${2 * (length + width)} cm²`, `${length + width} cm²`, `${area + width} cm²`], 'Area = length × width.', `${length} × ${width} = ${area} cm².`);
    }
    const price = 3 + (index % 8);
    const qty = 2 + (index % 5);
    const total = price * qty;
    return mathNumeric(query, index, rng, `A notebook costs ${money('china', price)}. How much do ${qty} notebooks cost?`, money('china', total), [money('china', total + price), money('china', price + qty), money('china', total - price)], 'Total = unit price × quantity.', `${price} × ${qty} = ${total} yuan.`);
  }
  if (g <= 6) {
    const a = 2 + (index % 5);
    const b = 3 + (Math.floor(index / 5) % 6);
    if (index % 2 === 0) {
      return mathNumeric(query, index, rng, `Simplify the ratio ${a * 2}:${b * 2}.`, `${a}:${b}`, [`${b}:${a}`, `${a * 2}:${b}`, `${a}:${b * 2}`], 'Divide both parts by 2.', `${a * 2}:${b * 2} = ${a}:${b}.`);
    }
    const k = 2 + (index % 6);
    const x = 3 + (index % 5) + d;
    return mathNumeric(query, index, rng, `y is directly proportional to x, and y = ${k}x. Find y when x = ${x}.`, `${k * x}`, [`${k + x}`, `${k * x + k}`, `${x}`], 'Direct proportion: y = kx.', `y = ${k} × ${x} = ${k * x}.`, `y = ${k}x`);
  }
  if (g <= 9) {
    if (g === 7 || index % 2 === 0) {
      const x = -4 + (index % 9);
      const add = 5 + (index % 6) + d;
      return mathNumeric(query, index, rng, 'Solve for x.', `x = ${x}`, [`x = ${x + 2}`, `x = ${-x}`, `x = ${add}`], 'Use inverse operations, including negatives.', `x + ${add} = ${x + add} ⇒ x = ${x}.`, `x + ${add} = ${x + add}`);
    }
    const m = 2 + (index % 5);
    const c = 1 + (index % 4);
    const x = 2 + (index % 6);
    return mathNumeric(query, index, rng, `For the linear function y = ${m}x + ${c}, find y when x = ${x}.`, `${m * x + c}`, [`${m + x + c}`, `${m * x}`, `${c}`], 'Substitute x into y = mx + c.', `y = ${m} × ${x} + ${c} = ${m * x + c}.`, `y = ${m}x + ${c}`);
  }
  const a = 1 + (index % 4);
  const b = 2 + (index % 5);
  const x = 1 + (index % 4);
  const y = a * x * x + b;
  return mathNumeric(query, index, rng, `For f(x) = ${a}x² + ${b}, find f(${x}).`, `${y}`, [`${y + a}`, `${a * x + b}`, `${b}`], 'High-school functions: substitute into the quadratic.', `f(${x}) = ${a}×${x}² + ${b} = ${y}.`, `f(x) = ${a}x^2 + ${b}`);
}

function singaporeMath(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const g = query.grade;
  const d = query.difficulty;
  if (g === 1) {
    const a = 6 + (index % 20) + (d - 1) * 4;
    const b = 3 + (Math.floor(index / 20) % 10);
    const total = Math.min(100, a + b);
    const first = total - b;
    return mathNumeric(query, index, rng, `There are ${first} shells. ${b} more are found. How many shells now?`, `${total}`, [`${total + 1}`, `${first}`, `${b}`], 'Primary 1: add within 100.', `${first} + ${b} = ${total}.`);
  }
  if (g === 2) {
    const dollars = 2 + (index % 8);
    const cents = [0, 10, 20, 50][index % 4];
    const totalCents = dollars * 100 + cents;
    return mathNumeric(query, index, rng, `How many cents are in $${dollars}.${cents.toString().padStart(2, '0')}?`, `${totalCents} cents`, [`${dollars + cents} cents`, `${dollars * 10} cents`, `${totalCents + 10} cents`], '1 dollar = 100 cents.', `$${dollars}.${cents.toString().padStart(2, '0')} = ${totalCents} cents.`);
  }
  if (g === 3 || g === 4) {
    const length = 6 + (index % 10) + d;
    const width = 3 + (Math.floor(index / 10) % 5);
    const peri = 2 * (length + width);
    return mathNumeric(query, index, rng, `A rectangle is ${length} cm by ${width} cm. Find its perimeter.`, `${peri} cm`, [`${length * width} cm`, `${length + width} cm`, `${peri + 2} cm`], 'Perimeter = 2 × (length + width).', `2 × (${length} + ${width}) = ${peri} cm.`);
  }
  if (g === 5) {
    const whole = 40 + (index % 40);
    const pct = [10, 20, 25, 50][index % 4];
    const part = (whole * pct) / 100;
    return mathNumeric(query, index, rng, `Find ${pct}% of ${whole}.`, `${part}`, [`${part + 5}`, `${whole - pct}`, `${pct}`], 'Percentage means per hundred.', `${pct}% of ${whole} = ${part}.`);
  }
  if (g === 6) {
    const a = 2 + (index % 5);
    const b = 3 + (Math.floor(index / 5) % 5);
    const total = 5 * (a + b) + d;
    const shareA = (total * a) / (a + b);
    if (Number.isInteger(shareA)) {
      return mathNumeric(query, index, rng, `Share ${total} in the ratio ${a}:${b}. How much is the first share?`, `${shareA}`, [`${total - shareA}`, `${a + b}`, `${total}`], 'Add the ratio parts, then take the first fraction.', `First share = ${a}/${a + b} × ${total} = ${shareA}.`);
    }
    const speed = 30 + (index % 20);
    const time = 2 + (index % 3);
    return mathNumeric(query, index, rng, `A car travels at ${speed} km/h for ${time} hours. Find the distance.`, `${speed * time} km`, [`${speed + time} km`, `${speed * time + speed} km`, `${speed} km`], 'Distance = speed × time.', `${speed} × ${time} = ${speed * time} km.`);
  }
  if (g <= 8) {
    const x = -3 + (index % 8);
    const add = 4 + (index % 5) + d;
    return mathNumeric(query, index, rng, 'Solve for x.', `x = ${x}`, [`x = ${-x}`, `x = ${x + 1}`, `x = ${add}`], 'Secondary math includes negative numbers and simple equations.', `x + ${add} = ${x + add} ⇒ x = ${x}.`, `x + ${add} = ${x + add}`);
  }
  const triples: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
  const [p, q, r] = triples[index % triples.length];
  return mathNumeric(query, index, rng, `A right-angled triangle has legs ${p} cm and ${q} cm. Find the hypotenuse.`, `${r} cm`, [`${p + q} cm`, `${r + 1} cm`, `${q - p} cm`], 'Use Pythagoras’ theorem.', `${p}² + ${q}² = ${r}².`);
}

function japanQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (query.subject === 'math') return japanMath(query, index, rng);
  if (query.subject === 'english') {
    return pickFact(query, index, rng, [
      ['Choose the opposite of "hot":', 'cold', ['warm', 'heat', 'sunny'], 'Hot and cold are opposites.', 'The opposite of hot is cold.'],
      ['Choose the synonym of "big":', 'large', ['tiny', 'small', 'short'], 'A synonym has a similar meaning.', 'Large is a synonym of big.'],
    ]);
  }
  if (query.subject === 'physics' && query.grade >= 10) return pickFact(query, index, rng, JAPAN_SCIENCE.hsPhysics);
  if (query.subject === 'chemistry' && query.grade >= 10) return pickFact(query, index, rng, JAPAN_SCIENCE.hsChem);
  if (query.subject === 'biology' && query.grade >= 10) return pickFact(query, index, rng, JAPAN_SCIENCE.hsBio);
  if (query.subject === 'physics') {
    const f = 8 + (index % 12) + query.difficulty;
    return mathNumeric(query, index, rng, `A force of ${f} N and a force of 3 N act in the same direction. Find the combined force.`, `${f + 3} N`, [`${f - 3} N`, `${f} N`, '3 N'], 'Forces in the same direction add.', `${f} N + 3 N = ${f + 3} N.`);
  }
  if (query.subject === 'chemistry') {
    return pickFact(query, index, rng, [
      ['Water is made of hydrogen and:', 'Oxygen', ['Helium', 'Neon', 'Iron only'], 'The formula is H₂O.', 'Water contains hydrogen and oxygen.'],
      ['An acid and an alkali can:', 'Neutralise each other', ['Become magnets', 'Turn into light only', 'Stop being matter'], 'Salt and water can form.', 'Acids and alkalis can neutralise each other.'],
      ['Oxygen is needed for:', 'Combustion', ['Only magnetism', 'Only shadows', 'Only echoes'], 'A candle needs oxygen.', 'Combustion needs oxygen.'],
    ]);
  }
  if (query.subject === 'biology') {
    return pickFact(query, index, rng, [
      ['The basic unit of life is the:', 'Cell', ['Rock', 'Cloud', 'Force'], 'Organisms are made of cells.', 'The cell is the basic unit of life.'],
      ['Green plants make food by:', 'Photosynthesis', ['Only respiration', 'Only rusting', 'Only melting'], 'They use light, water, and carbon dioxide.', 'Photosynthesis makes food in green plants.'],
      ['Blood is pumped by the:', 'Heart', ['Lungs only', 'Stomach only', 'Skin only'], 'The heart beats.', 'The heart pumps blood.'],
    ]);
  }
  return pickFact(query, index, rng, japanScienceFacts(query.grade));
}

function chinaQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (query.subject === 'math') return chinaMath(query, index, rng);
  if (query.subject === 'english') {
    return pickFact(query, index, rng, [
      ['Choose the opposite of "early":', 'late', ['soon', 'first', 'quick'], 'Early and late are opposites.', 'The opposite of early is late.'],
      ['Choose the synonym of "begin":', 'start', ['end', 'finish', 'stop'], 'A synonym has a similar meaning.', 'Start is a synonym of begin.'],
    ]);
  }
  if (query.subject === 'physics' && query.grade >= 10) return pickFact(query, index, rng, CHINA_SCIENCE.hsPhysics);
  if (query.subject === 'chemistry' && query.grade >= 10) return pickFact(query, index, rng, CHINA_SCIENCE.hsChem);
  if (query.subject === 'biology' && query.grade >= 10) return pickFact(query, index, rng, CHINA_SCIENCE.hsBio);
  if (query.grade >= 6 && query.subject === 'physics') {
    return pickFact(query, index, rng, CHINA_SCIENCE.g79);
  }
  if (query.grade >= 6 && query.subject === 'chemistry') {
    return pickFact(query, index, rng, [
      ['Air is mainly nitrogen and:', 'Oxygen', ['Helium only', 'Hydrogen only', 'Neon only'], 'About one-fifth of air is oxygen.', 'Air is mainly nitrogen and oxygen.'],
      ['A metal that is attracted by a magnet is often:', 'Iron', ['Wood', 'Plastic', 'Glass'], 'Test with a magnet.', 'Iron is magnetic.'],
      ['Filtering muddy water removes:', 'Undissolved solids', ['All dissolved salt always', 'The water itself', 'Air pressure'], 'Filter paper traps mud.', 'Filtration removes undissolved solids.'],
    ]);
  }
  if (query.grade >= 6 && query.subject === 'biology') {
    return pickFact(query, index, rng, [
      ['Photosynthesis occurs in:', 'Chloroplasts', ['Only roots without light', 'Only soil grains', 'Only animal bones'], 'Chloroplasts contain chlorophyll.', 'Photosynthesis occurs in chloroplasts.'],
      ['The basic unit of life is the:', 'Cell', ['Rock', 'Cloud', 'Force'], 'All organisms are cellular.', 'The cell is the basic unit of life.'],
      ['Oxygen is taken in mainly by the:', 'Lungs / breathing system', ['Bones only', 'Hair only', 'Nails only'], 'Breathing exchanges gases.', 'The respiratory system takes in oxygen.'],
    ]);
  }
  return pickFact(query, index, rng, chinaScienceFacts(query.grade));
}

function singaporeQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (query.subject === 'math') return singaporeMath(query, index, rng);
  if (query.subject === 'english') {
    return pickFact(query, index, rng, [
      ['Choose the opposite of "open":', 'close', ['start', 'begin', 'enter'], 'Open and close are opposites.', 'The opposite of open is close.'],
      ['Choose the synonym of "rapid":', 'quick', ['slow', 'late', 'dull'], 'A synonym has a similar meaning.', 'Quick is a synonym of rapid.'],
    ]);
  }
  if (query.subject === 'physics' && query.grade >= 9) return pickFact(query, index, rng, SINGAPORE_SCIENCE.upperPhysics);
  if (query.subject === 'chemistry' && query.grade >= 9) return pickFact(query, index, rng, SINGAPORE_SCIENCE.upperChem);
  if (query.subject === 'biology' && query.grade >= 9) return pickFact(query, index, rng, SINGAPORE_SCIENCE.upperBio);
  if (query.grade >= 6 && (query.subject === 'physics' || query.subject === 'chemistry' || query.subject === 'biology')) {
    return pickFact(query, index, rng, query.grade <= 8 ? SINGAPORE_SCIENCE.lowerSec : SINGAPORE_SCIENCE.upperPhysics);
  }
  return pickFact(query, index, rng, singaporeScienceFacts(query.grade));
}

export function generateInternationalQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  if (isIndianTrack(query.track)) return null;
  const rng = rngFor(poolKeyFor(query), index);
  if (query.track === 'japan') return japanQuestion(query, index, rng);
  if (query.track === 'china') return chinaQuestion(query, index, rng);
  if (query.track === 'singapore') return singaporeQuestion(query, index, rng);
  return null;
}
