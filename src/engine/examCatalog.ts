import type { SubjectId } from '../types/game';
import { distinctExamPromptKey, type ExamBankId } from './examBanks';
import {
  BIOLOGY_FACTS,
  CHEMISTRY_CONCEPTS,
  COMPOUND_FACTS,
  ELEMENT_FACTS,
  MATH_EXTRA,
  NOUNS,
  PHYSICS_CONCEPTS,
  VERBS,
} from './examFacts';

export interface ExamCatalogItem {
  subject: SubjectId;
  prompt: string;
  formula?: string;
  correct: string;
  distractors: string[];
  hint: string;
  explanation: string;
}

interface ExamVoice {
  label: string;
  scene: string;
  learner: string;
}

const VOICE: Record<ExamBankId, ExamVoice> = {
  eamcet: { label: 'TS EAMCET', scene: 'Telangana engineering sheet', learner: 'an EAMCET aspirant' },
  jee: { label: 'JEE', scene: 'mixed JEE revision card', learner: 'a JEE candidate' },
  'jee-main': { label: 'JEE Main', scene: 'NTA JEE Main booklet', learner: 'a JEE Main candidate' },
  'jee-advanced': { label: 'JEE Advanced', scene: 'JEE Advanced paper', learner: 'a JEE Advanced candidate' },
  iit: { label: 'IIT', scene: 'IIT institute tutorial', learner: 'an IIT foundation student' },
  neet: { label: 'NEET', scene: 'NEET clinic workbook', learner: 'a NEET aspirant' },
  sat: { label: 'SAT', scene: 'SAT practice module', learner: 'an SAT tester' },
  act: { label: 'ACT', scene: 'ACT reasoning booklet', learner: 'an ACT tester' },
  ap: { label: 'AP', scene: 'AP course packet', learner: 'an AP student' },
  gcse: { label: 'GCSE', scene: 'GCSE classroom sheet', learner: 'a GCSE pupil' },
  'a-level': { label: 'A-level', scene: 'A-level seminar sheet', learner: 'an A-level student' },
  psle: { label: 'PSLE', scene: 'PSLE revision card', learner: 'a PSLE pupil' },
  'o-level': { label: 'O-level', scene: 'Singapore-Cambridge O-level sheet', learner: 'an O-level student' },
  gaokao: { label: 'Gaokao', scene: 'Gaokao practice paper', learner: 'a Gaokao candidate' },
  'japan-common-test': { label: 'Common Test', scene: 'Common Test drill book', learner: 'a Common Test candidate' },
};

const ELEMENTS: Array<[string, string]> = [
  ['hydrogen', 'H'], ['helium', 'He'], ['lithium', 'Li'], ['beryllium', 'Be'], ['boron', 'B'],
  ['carbon', 'C'], ['nitrogen', 'N'], ['oxygen', 'O'], ['fluorine', 'F'], ['neon', 'Ne'],
  ['sodium', 'Na'], ['magnesium', 'Mg'], ['aluminium', 'Al'], ['silicon', 'Si'], ['phosphorus', 'P'],
  ['sulfur', 'S'], ['chlorine', 'Cl'], ['argon', 'Ar'], ['potassium', 'K'], ['calcium', 'Ca'],
  ['scandium', 'Sc'], ['titanium', 'Ti'], ['vanadium', 'V'], ['chromium', 'Cr'], ['manganese', 'Mn'],
  ['iron', 'Fe'], ['cobalt', 'Co'], ['nickel', 'Ni'], ['copper', 'Cu'], ['zinc', 'Zn'],
  ['gallium', 'Ga'], ['germanium', 'Ge'], ['arsenic', 'As'], ['selenium', 'Se'], ['bromine', 'Br'],
  ['krypton', 'Kr'], ['rubidium', 'Rb'], ['strontium', 'Sr'], ['yttrium', 'Y'], ['zirconium', 'Zr'],
  ['niobium', 'Nb'], ['molybdenum', 'Mo'], ['silver', 'Ag'], ['cadmium', 'Cd'], ['tin', 'Sn'],
  ['iodine', 'I'], ['barium', 'Ba'], ['tungsten', 'W'], ['platinum', 'Pt'], ['gold', 'Au'],
  ['mercury', 'Hg'], ['lead', 'Pb'], ['bismuth', 'Bi'], ['uranium', 'U'],
];

const COMPOUNDS: Array<[string, string]> = [
  ['water', 'H2O'], ['sodium chloride', 'NaCl'], ['carbon dioxide', 'CO2'], ['carbon monoxide', 'CO'],
  ['methane', 'CH4'], ['ammonia', 'NH3'], ['sulfuric acid', 'H2SO4'], ['hydrochloric acid', 'HCl'],
  ['nitric acid', 'HNO3'], ['calcium carbonate', 'CaCO3'], ['sodium hydroxide', 'NaOH'],
  ['glucose', 'C6H12O6'], ['ethanol', 'C2H5OH'], ['sulfur dioxide', 'SO2'], ['nitrogen dioxide', 'NO2'],
  ['calcium oxide', 'CaO'], ['magnesium oxide', 'MgO'], ['copper sulfate', 'CuSO4'],
  ['sodium carbonate', 'Na2CO3'], ['potassium nitrate', 'KNO3'], ['hydrogen peroxide', 'H2O2'],
  ['ozone', 'O3'], ['silicon dioxide', 'SiO2'], ['aluminium oxide', 'Al2O3'], ['iron oxide', 'Fe2O3'],
  ['calcium hydroxide', 'Ca(OH)2'], ['ammonium chloride', 'NH4Cl'], ['acetic acid', 'CH3COOH'],
  ['propane', 'C3H8'], ['butane', 'C4H10'], ['ethene', 'C2H4'], ['ethyne', 'C2H2'],
  ['urea', 'CO(NH2)2'], ['baking soda', 'NaHCO3'], ['washing soda', 'Na2CO3·10H2O'],
  ['plaster of Paris', 'CaSO4·½H2O'], ['gypsum', 'CaSO4·2H2O'], ['bleaching powder', 'CaOCl2'],
];

const QUANTITIES: Array<[string, string]> = [
  ['electric current', 'ampere'], ['potential difference', 'volt'], ['resistance', 'ohm'],
  ['electric charge', 'coulomb'], ['force', 'newton'], ['energy', 'joule'], ['power', 'watt'],
  ['frequency', 'hertz'], ['pressure', 'pascal'], ['capacitance', 'farad'], ['magnetic flux', 'weber'],
  ['magnetic field', 'tesla'], ['inductance', 'henry'], ['luminous intensity', 'candela'],
  ['amount of substance', 'mole'], ['temperature on the SI scale', 'kelvin'], ['length', 'metre'],
  ['mass', 'kilogram'], ['time', 'second'], ['plane angle', 'radian'], ['solid angle', 'steradian'],
  ['radioactivity', 'becquerel'], ['absorbed dose', 'gray'], ['catalytic activity', 'katal'],
  ['conductance', 'siemens'], ['illuminance', 'lux'], ['electric flux', 'volt metre'],
];

const BIOLOGY: Array<[string, string, string]> = [
  ['the functional unit of the kidney', 'nephron', 'The nephron filters blood.'],
  ['the site of photosynthesis', 'chloroplast', 'Chloroplasts hold chlorophyll.'],
  ['the powerhouse of the cell', 'mitochondrion', 'Mitochondria release energy as ATP.'],
  ['the control centre of the cell', 'nucleus', 'The nucleus stores DNA.'],
  ['the protein factory of the cell', 'ribosome', 'Ribosomes assemble proteins.'],
  ['the organ that pumps blood', 'heart', 'The heart drives circulation.'],
  ['the organ that exchanges gases', 'lung', 'Lungs swap oxygen and carbon dioxide.'],
  ['the organ that filters blood toxins with the kidney', 'liver', 'The liver processes many toxins.'],
  ['the pigment that traps sunlight in leaves', 'chlorophyll', 'Chlorophyll is green.'],
  ['the metal ion in haemoglobin', 'iron', 'Haemoglobin binds oxygen with iron.'],
  ['the vessel that carries blood away from the heart', 'artery', 'Arteries leave the heart.'],
  ['the vessel that returns blood to the heart', 'vein', 'Veins return blood.'],
  ['the tiny vessel between artery and vein', 'capillary', 'Capillaries exchange materials.'],
  ['the voice box', 'larynx', 'The larynx holds the vocal cords.'],
  ['the windpipe', 'trachea', 'The trachea carries air to the bronchi.'],
  ['the muscular sheet under the lungs', 'diaphragm', 'The diaphragm helps breathing.'],
  ['the part of the eye that focuses light', 'lens', 'The lens focuses images on the retina.'],
  ['the light-sensitive layer of the eye', 'retina', 'The retina holds rods and cones.'],
  ['the coloured part of the eye', 'iris', 'The iris controls pupil size.'],
  ['the nerve that carries sight signals', 'optic nerve', 'The optic nerve leaves the eye.'],
  ['the largest part of the human brain', 'cerebrum', 'The cerebrum handles thought and senses.'],
  ['the brain part that balances the body', 'cerebellum', 'The cerebellum coordinates movement.'],
  ['the stalk joining brain and spinal cord', 'medulla', 'The medulla controls vital reflexes.'],
  ['the hormone that lowers blood glucose', 'insulin', 'The pancreas secretes insulin.'],
  ['the gland often called the master gland', 'pituitary', 'The pituitary controls other glands.'],
  ['the gland in the neck that sets metabolic rate', 'thyroid', 'The thyroid uses iodine.'],
  ['the process plants use to make food', 'photosynthesis', 'Light, water, and carbon dioxide make glucose.'],
  ['the process that releases energy from glucose', 'respiration', 'Cells respire to free energy.'],
  ['the division that makes gametes', 'meiosis', 'Meiosis halves the chromosome number.'],
  ['the division that makes body cells', 'mitosis', 'Mitosis keeps the chromosome number.'],
  ['the molecule that stores genetic instructions', 'DNA', 'DNA is the hereditary material.'],
  ['the sugar in RNA', 'ribose', 'RNA uses ribose, DNA uses deoxyribose.'],
  ['the base found in RNA but not DNA', 'uracil', 'Uracil replaces thymine in RNA.'],
  ['the father of genetics', 'Mendel', 'Mendel studied pea plants.'],
  ['the scientist linked with natural selection', 'Darwin', 'Darwin proposed natural selection.'],
  ['the scientist who found penicillin', 'Fleming', 'Fleming discovered penicillin.'],
  ['the blood cells that fight infection', 'white blood cells', 'Leukocytes defend the body.'],
  ['the blood cells that carry oxygen', 'red blood cells', 'Erythrocytes carry haemoglobin.'],
  ['the cell fragments that help clotting', 'platelets', 'Platelets plug wounds.'],
  ['the liquid part of blood', 'plasma', 'Plasma carries cells and nutrients.'],
  ['the tissue that contracts to move bones', 'muscle', 'Muscles pull on bones.'],
  ['the tissue that supports the body', 'bone', 'Bone is a connective tissue.'],
  ['the outer layer of the skin', 'epidermis', 'The epidermis is the outer skin.'],
  ['the gas plants take in for photosynthesis', 'carbon dioxide', 'Leaves take in CO2.'],
  ['the gas plants release in photosynthesis', 'oxygen', 'Photosynthesis releases oxygen.'],
  ['the opening on a leaf for gas exchange', 'stoma', 'Stomata open and close.'],
  ['the tube that carries water up a plant', 'xylem', 'Xylem transports water.'],
  ['the tube that carries food in a plant', 'phloem', 'Phloem transports sugars.'],
  ['the male part of a flower', 'stamen', 'The stamen makes pollen.'],
  ['the female part of a flower', 'carpel', 'The carpel holds ovules.'],
  ['the green leaf stalk', 'petiole', 'The petiole joins leaf to stem.'],
  ['the young plant inside a seed', 'embryo', 'The embryo grows into a seedling.'],
];

const ENGLISH: Array<[string, string, string]> = [
  ['rapid', 'quick', 'slow'], ['brief', 'short', 'lengthy'], ['scarce', 'rare', 'plentiful'],
  ['ancient', 'old', 'modern'], ['brave', 'courageous', 'afraid'], ['calm', 'peaceful', 'agitated'],
  ['eager', 'keen', 'uninterested'], ['fragile', 'delicate', 'sturdy'], ['giant', 'huge', 'tiny'],
  ['honest', 'truthful', 'dishonest'], ['idle', 'inactive', 'busy'], ['jolly', 'cheerful', 'gloomy'],
  ['keen', 'sharp', 'dull'], ['loyal', 'faithful', 'disloyal'], ['modest', 'humble', 'arrogant'],
  ['narrow', 'thin', 'wide'], ['odd', 'strange', 'ordinary'], ['proud', 'pleased', 'ashamed'],
  ['quiet', 'silent', 'noisy'], ['rough', 'uneven', 'smooth'], ['solid', 'firm', 'liquid'],
  ['timid', 'shy', 'bold'], ['unique', 'one of a kind', 'common'], ['vivid', 'bright', 'dull'],
  ['weary', 'tired', 'fresh'], ['young', 'youthful', 'elderly'], ['zealous', 'enthusiastic', 'apathetic'],
  ['abundant', 'plentiful', 'scarce'], ['benevolent', 'kind', 'cruel'], ['conceal', 'hide', 'reveal'],
  ['dawn', 'daybreak', 'dusk'], ['expand', 'grow', 'shrink'], ['famous', 'well known', 'unknown'],
  ['generous', 'giving', 'stingy'], ['harsh', 'severe', 'gentle'], ['illegal', 'unlawful', 'lawful'],
  ['junior', 'younger', 'senior'], ['kindle', 'ignite', 'extinguish'], ['liberty', 'freedom', 'captivity'],
  ['mature', 'grown', 'immature'], ['nimble', 'agile', 'clumsy'], ['occupy', 'fill', 'vacate'],
  ['permit', 'allow', 'forbid'], ['quench', 'satisfy thirst', 'dry out'], ['rescue', 'save', 'abandon'],
  ['secure', 'safe', 'unsafe'], ['transparent', 'see-through', 'opaque'], ['unite', 'join', 'split'],
  ['vacant', 'empty', 'occupied'], ['wisdom', 'good sense', 'folly'], ['yearn', 'long for', 'reject'],
  ['accurate', 'correct', 'wrong'], ['bold', 'fearless', 'timid'], ['complex', 'complicated', 'simple'],
  ['distant', 'far', 'near'], ['entire', 'whole', 'partial'], ['furious', 'angry', 'calm'],
  ['graceful', 'elegant', 'clumsy'], ['humid', 'damp', 'dry'], ['immense', 'enormous', 'tiny'],
  ['jovial', 'merry', 'sad'], ['knowledge', 'learning', 'ignorance'], ['loyalist', 'supporter', 'traitor'],
  ['mercy', 'compassion', 'cruelty'], ['neglect', 'ignore', 'attend'], ['optimistic', 'hopeful', 'pessimistic'],
  ['precious', 'valuable', 'worthless'], ['rigid', 'stiff', 'flexible'], ['sincere', 'genuine', 'false'],
  ['triumph', 'victory', 'defeat'], ['urgent', 'pressing', 'unimportant'], ['visible', 'seen', 'hidden'],
  ['wealthy', 'rich', 'poor'], ['annual', 'yearly', 'daily'], ['brilliant', 'clever', 'dull'],
  ['cautious', 'careful', 'reckless'], ['decrease', 'reduce', 'increase'], ['enough', 'sufficient', 'lacking'],
  ['forbid', 'ban', 'allow'], ['gather', 'collect', 'scatter'], ['halt', 'stop', 'continue'],
  ['improve', 'better', 'worsen'], ['justice', 'fairness', 'injustice'], ['keep', 'retain', 'discard'],
  ['locate', 'find', 'lose'], ['mimic', 'imitate', 'invent'], ['notice', 'observe', 'ignore'],
  ['obtain', 'get', 'lose'], ['praise', 'commend', 'blame'], ['repair', 'mend', 'break'],
  ['select', 'choose', 'reject'], ['travel', 'journey', 'stay'], ['use', 'employ', 'ignore'],
  ['vanish', 'disappear', 'appear'], ['warn', 'alert', 'reassure'], ['yell', 'shout', 'whisper'],
];

const LAWS: Array<[string, string]> = [
  ['every action has an equal and opposite reaction', "Newton's third law"],
  ['force equals mass times acceleration', "Newton's second law"],
  ['an object stays at rest or in uniform motion unless a net force acts', "Newton's first law"],
  ['pressure and volume of a fixed gas are inversely related at constant temperature', "Boyle's law"],
  ['volume of a fixed gas is proportional to kelvin temperature at constant pressure', "Charles's law"],
  ['energy cannot be created or destroyed', 'conservation of energy'],
  ['mass is conserved in a closed chemical change', 'conservation of mass'],
  ['like charges repel and unlike charges attract', 'electrostatic force rule'],
  ['the induced current opposes the change that produces it', "Lenz's law"],
  ['voltage equals current times resistance', "Ohm's law"],
  ['planets sweep equal areas in equal times', "Kepler's second law"],
  ['the buoyant force equals the weight of displaced fluid', "Archimedes' principle"],
  ['the pressure in a moving fluid falls as speed rises', "Bernoulli's principle"],
  ['heat flows from a hotter body to a colder body', 'the second law direction of heat'],
  ['for every closed orbit, gravity supplies the centripetal force', 'orbital gravity balance'],
];

const PSLE_SCIENCE: Array<[string, string, string]> = [
  ['Which organ pumps blood around the body?', 'Heart', 'The heart pumps blood.'],
  ['Which sense organ detects light?', 'Eye', 'Eyes detect light.'],
  ['Which sense organ detects sound?', 'Ear', 'Ears detect sound.'],
  ['Which force pulls objects towards Earth?', 'Gravity', 'Gravity pulls objects down.'],
  ['What process do plants use to make food?', 'Photosynthesis', 'Plants make food by photosynthesis.'],
  ['What is ice melting into water an example of?', 'A change of state', 'Melting is a change of state.'],
  ['Which part of a plant takes in water from the soil?', 'Roots', 'Roots absorb water.'],
  ['Which part of a plant makes most of the food?', 'Leaf', 'Leaves photosynthesise.'],
  ['What do we call animals that eat only plants?', 'Herbivores', 'Herbivores eat plants.'],
  ['What do we call animals that eat only other animals?', 'Carnivores', 'Carnivores eat animals.'],
  ['What do we call animals that eat plants and animals?', 'Omnivores', 'Omnivores eat both.'],
  ['Which gas do humans need for respiration?', 'Oxygen', 'We breathe in oxygen.'],
  ['Which gas do humans breathe out in larger amounts?', 'Carbon dioxide', 'We breathe out more carbon dioxide.'],
  ['What is the boiling point of water at sea level in Celsius?', '100', 'Water boils at 100 °C at sea level.'],
  ['What is the freezing point of water in Celsius?', '0', 'Water freezes at 0 °C.'],
  ['Which material is attracted by a magnet?', 'Iron', 'Iron is magnetic.'],
  ['Which source gives Earth most of its light?', 'Sun', 'The Sun lights Earth.'],
  ['What do bees collect from flowers?', 'Nectar', 'Bees collect nectar.'],
  ['Which body part is used for breathing?', 'Lungs', 'Lungs take in air.'],
  ['What covers a fish and helps protect it?', 'Scales', 'Fish have scales.'],
  ['Which planet do we live on?', 'Earth', 'We live on Earth.'],
  ['What is a baby frog called?', 'Tadpole', 'A tadpole becomes a frog.'],
  ['Which tool measures temperature?', 'Thermometer', 'A thermometer measures temperature.'],
  ['What do plants need besides sunlight to stay alive?', 'Water', 'Plants need water.'],
  ['Which simple machine is a seesaw an example of?', 'Lever', 'A seesaw is a lever.'],
  ['What shadow is formed when light is blocked?', 'A dark patch', 'Blocked light makes a shadow.'],
  ['Which state of matter has a fixed shape?', 'Solid', 'Solids keep their shape.'],
  ['Which state of matter takes the shape of its container?', 'Liquid', 'Liquids flow.'],
  ['Which state of matter spreads to fill a room?', 'Gas', 'Gases spread out.'],
  ['What is the natural satellite of Earth?', 'Moon', 'The Moon orbits Earth.'],
];

const MATH_KINDS: Array<{
  ask: string;
  formula: (a: number, b: number, c: number) => string;
  answer: (a: number, b: number, c: number) => number;
  hint: string;
}> = [
  { ask: 'the perimeter of a rectangle', formula: (a, b) => `2(${a}+${b})`, answer: (a, b) => 2 * (a + b), hint: 'Add length and width, then double.' },
  { ask: 'the area of a rectangle', formula: (a, b) => `${a}\\times${b}`, answer: (a, b) => a * b, hint: 'Multiply length by width.' },
  { ask: 'the area of a triangle', formula: (a, b) => `(${a}\\times${b})/2`, answer: (a, b) => (a * b) / 2, hint: 'Half of base times height.' },
  { ask: 'the perimeter of a square', formula: (a) => `4\\times${a}`, answer: (a) => 4 * a, hint: 'A square has four equal sides.' },
  { ask: 'the area of a square', formula: (a) => `${a}^{2}`, answer: (a) => a * a, hint: 'Square the side.' },
  { ask: 'the circumference of a circle, using 22/7', formula: (a) => `2\\times22/7\\times${a}`, answer: (a) => (44 * a) / 7, hint: 'C = 2πr with π = 22/7.' },
  { ask: 'the area of a circle, using 22/7', formula: (a) => `22/7\\times${a}^{2}`, answer: (a) => (22 * a * a) / 7, hint: 'A = πr² with π = 22/7.' },
  { ask: 'the volume of a cube', formula: (a) => `${a}^{3}`, answer: (a) => a * a * a, hint: 'Cube the edge.' },
  { ask: 'the volume of a cuboid', formula: (a, b, c) => `${a}\\times${b}\\times${c}`, answer: (a, b, c) => a * b * c, hint: 'Multiply the three edges.' },
  { ask: 'the sum of the interior angles of a triangle', formula: () => '180', answer: () => 180, hint: 'A triangle sums to 180°.' },
  { ask: 'the missing angle in a triangle', formula: (a, b) => `180-${a}-${b}`, answer: (a, b) => 180 - a - b, hint: 'Subtract the two known angles from 180.' },
  { ask: 'the next term of an arithmetic sequence', formula: (a, b) => `${a}+${b}`, answer: (a, b) => a + b, hint: 'Add the common difference.' },
  { ask: 'the tenth term of an arithmetic sequence', formula: (a, b) => `${a}+9\\times${b}`, answer: (a, b) => a + 9 * b, hint: 'nth term = a + (n−1)d.' },
  { ask: 'the sum of the first n natural numbers', formula: (a) => `${a}(${a}+1)/2`, answer: (a) => (a * (a + 1)) / 2, hint: 'Use n(n+1)/2.' },
  { ask: 'the value of a square number', formula: (a) => `${a}^{2}`, answer: (a) => a * a, hint: 'Multiply the number by itself.' },
  { ask: 'the positive square root', formula: (a) => `\\sqrt{${a * a}}`, answer: (a) => a, hint: 'Find the number that squares to the given value.' },
  { ask: 'the highest common factor', formula: (a, b) => `HCF(${a * 2},${b * 2})`, answer: (a, b) => gcd(a * 2, b * 2), hint: 'Find the greatest shared factor.' },
  { ask: 'the least common multiple', formula: (a, b) => `LCM(${a},${b})`, answer: (a, b) => lcm(a, b), hint: 'Find the smallest shared multiple.' },
  { ask: 'the mean of three values', formula: (a, b, c) => `(${a}+${b}+${c})/3`, answer: (a, b, c) => (a + b + c) / 3, hint: 'Add and divide by 3.' },
  { ask: 'the range of three values', formula: (a, b, c) => `max(${a},${b},${c})-min(${a},${b},${c})`, answer: (a, b, c) => Math.max(a, b, c) - Math.min(a, b, c), hint: 'Subtract the smallest from the largest.' },
  { ask: 'the median of three ordered values', formula: (_a, b) => `${b}`, answer: (_a, b) => b, hint: 'The median is the middle value.' },
  { ask: 'the simple interest', formula: (a, b, c) => `(${a}\\times${b}\\times${c})/100`, answer: (a, b, c) => (a * b * c) / 100, hint: 'I = PRT/100.' },
  { ask: 'the percentage of a quantity', formula: (a, b) => `(${a}/100)\\times${b}`, answer: (a, b) => (a * b) / 100, hint: 'Convert the percent, then multiply.' },
  { ask: 'the selling price after a profit', formula: (a, b) => `${a}+${b}`, answer: (a, b) => a + b, hint: 'Add profit to cost.' },
  { ask: 'the discount amount', formula: (a, b) => `(${a}/100)\\times${b}`, answer: (a, b) => (a * b) / 100, hint: 'Discount is the percent of the marked price.' },
  { ask: 'the speed', formula: (a, b) => `${a}/${b}`, answer: (a, b) => a / b, hint: 'Speed is distance divided by time.' },
  { ask: 'the distance', formula: (a, b) => `${a}\\times${b}`, answer: (a, b) => a * b, hint: 'Distance is speed times time.' },
  { ask: 'the time taken', formula: (a, b) => `${a}/${b}`, answer: (a, b) => a / b, hint: 'Time is distance divided by speed.' },
  { ask: 'the slope of a line', formula: (a, b) => `${b}/${a}`, answer: (a, b) => b / a, hint: 'Slope is rise over run.' },
  { ask: 'the value of a linear expression', formula: (a, b, c) => `${a}\\times${b}+${c}`, answer: (a, b, c) => a * b + c, hint: 'Multiply, then add.' },
  { ask: 'the solution of a linear equation', formula: (a, b) => `x=${b}/${a}`, answer: (a, b) => b / a, hint: 'Divide both sides by the coefficient.' },
  { ask: 'the expanded product', formula: (a, b) => `(x+${a})(x+${b})`, answer: (a, b) => a + b, hint: 'The middle coefficient is the sum of the constants.' },
  { ask: 'the difference of squares', formula: (a, b) => `${a}^{2}-${b}^{2}`, answer: (a, b) => a * a - b * b, hint: 'Square each number, then subtract.' },
  { ask: 'the value of a power', formula: (a, b) => `${a}^{${Math.min(b, 4)}}`, answer: (a, b) => a ** Math.min(b, 4), hint: 'Multiply the base by itself.' },
  { ask: 'the remainder', formula: (a, b) => `${a}\\bmod${b}`, answer: (a, b) => a % Math.max(b, 1), hint: 'Divide and keep the remainder.' },
  { ask: 'the number of combinations', formula: (a) => `C(${a},2)`, answer: (a) => (a * (a - 1)) / 2, hint: 'n(n−1)/2 pairs.' },
  { ask: 'the number of permutations', formula: (a) => `P(${a},2)`, answer: (a) => a * (a - 1), hint: 'n(n−1) ordered pairs.' },
  { ask: 'the probability of one favourable face', formula: (a) => `1/${a}`, answer: (a) => 1 / a, hint: 'One favourable outcome over equally likely outcomes.' },
  { ask: 'the complementary probability', formula: (a) => `1-1/${a}`, answer: (a) => 1 - 1 / a, hint: 'Subtract the event probability from 1.' },
  { ask: 'the value of a derivative of x squared', formula: (a) => `2\\times${a}`, answer: (a) => 2 * a, hint: 'The derivative of x² is 2x.' },
  { ask: 'the definite integral of x', formula: (a) => `${a}^{2}/2`, answer: (a) => (a * a) / 2, hint: 'The antiderivative of x is x²/2.' },
  { ask: 'the determinant of a 2 by 2 matrix', formula: (a, b, c) => `${a}\\times${c}-${b}\\times${b}`, answer: (a, b, c) => a * c - b * b, hint: 'ad − bc.' },
  { ask: 'the dot product of two short vectors', formula: (a, b, c) => `${a}\\times${b}+${c}\\times${c}`, answer: (a, b, c) => a * b + c * c, hint: 'Multiply matching parts and add.' },
  { ask: 'the magnitude of a 2D vector', formula: (a, b) => `\\sqrt{${a}^{2}+${b}^{2}}`, answer: (a, b) => Math.hypot(a, b), hint: 'Use Pythagoras on the components.' },
  { ask: 'the work done by a constant force', formula: (a, b) => `${a}\\times${b}`, answer: (a, b) => a * b, hint: 'Work is force times distance when they line up.' },
  { ask: 'the kinetic energy', formula: (a, b) => `(1/2)\\times${a}\\times${b}^{2}`, answer: (a, b) => 0.5 * a * b * b, hint: 'KE = ½mv².' },
  { ask: 'the density', formula: (a, b) => `${a}/${b}`, answer: (a, b) => a / b, hint: 'Density is mass divided by volume.' },
  { ask: 'the pressure', formula: (a, b) => `${a}/${b}`, answer: (a, b) => a / b, hint: 'Pressure is force divided by area.' },
  { ask: 'the number of moles', formula: (a, b) => `${a}/${b}`, answer: (a, b) => a / b, hint: 'Moles = mass / molar mass.' },
  { ask: 'the pH from a power of ten', formula: (a) => `-\\log(10^{-${a}})`, answer: (a) => a, hint: 'pH is the negative log of hydrogen ion concentration.' },
];

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function pickDistractors(correct: string, pool: string[], salt: number): string[] {
  const unique = pool.filter((item) => item !== correct);
  const start = salt % Math.max(unique.length, 1);
  const rotated = [...unique.slice(start), ...unique.slice(0, start)];
  return rotated.slice(0, 3);
}

function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
}

function subjectsFor(bank: ExamBankId): SubjectId[] {
  if (bank === 'psle') return ['math', 'science', 'english'];
  if (bank === 'sat' || bank === 'act') return ['math', 'english', 'science'];
  if (bank === 'neet') return ['biology', 'chemistry', 'physics'];
  if (bank === 'eamcet' || bank === 'jee' || bank === 'jee-main' || bank === 'jee-advanced' || bank === 'iit') {
    return ['math', 'physics', 'chemistry'];
  }
  return ['math', 'physics', 'chemistry', 'biology', 'english'];
}

function catalogFor(bank: ExamBankId): ExamCatalogItem[] {
  const voice = VOICE[bank];
  const subjects = new Set(subjectsFor(bank));
  const items: ExamCatalogItem[] = [];
  const seen = new Set<string>();

  const add = (item: ExamCatalogItem) => {
    if (!subjects.has(item.subject) && !(item.subject === 'science' && (subjects.has('physics') || subjects.has('biology')))) {
      return;
    }
    const key = distinctExamPromptKey(item.prompt);
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push(item);
  };

  if (subjects.has('chemistry') || subjects.has('science')) {
    const subject: SubjectId = subjects.has('chemistry') ? 'chemistry' : 'science';
    ELEMENTS.forEach(([name, symbol], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, ${voice.learner} is asked for the chemical symbol of ${name}. Which symbol is correct?`,
        correct: symbol,
        distractors: pickDistractors(symbol, ELEMENTS.map((row) => row[1]), index),
        hint: `Recall the periodic symbol for ${name}.`,
        explanation: `${name} is ${symbol}.`,
      });
      add({
        subject,
        prompt: `On a ${voice.scene}, the symbol ${symbol} is shown. Which element does ${symbol} name?`,
        correct: name,
        distractors: pickDistractors(name, ELEMENTS.map((row) => row[0]), index + 3),
        hint: `Match ${symbol} to its element name.`,
        explanation: `${symbol} is ${name}.`,
      });
    });
    COMPOUNDS.forEach(([name, formula], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, what is the chemical formula of ${name}?`,
        correct: formula,
        distractors: pickDistractors(formula, COMPOUNDS.map((row) => row[1]), index),
        hint: `Recall the formula used for ${name}.`,
        explanation: `${name} is ${formula}.`,
      });
      add({
        subject,
        prompt: `On a ${voice.scene}, the formula ${formula} is written. Which substance is ${formula}?`,
        correct: name,
        distractors: pickDistractors(name, COMPOUNDS.map((row) => row[0]), index + 5),
        hint: `Match ${formula} to its common name.`,
        explanation: `${formula} is ${name}.`,
      });
    });
    ELEMENT_FACTS.forEach(([name, symbol, atomic, kind], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, what is the atomic number of ${name}?`,
        correct: atomic,
        distractors: pickDistractors(atomic, ELEMENT_FACTS.map((row) => row[2]), index),
        hint: `Atomic number counts the protons in ${name}.`,
        explanation: `${name} has atomic number ${atomic}.`,
      });
      add({
        subject,
        prompt: `On a ${voice.scene}, is ${name} classified as a metal, metalloid, non-metal, or noble gas?`,
        correct: kind,
        distractors: pickDistractors(kind, ['metal', 'metalloid', 'non-metal', 'noble gas'], index),
        hint: `${name} is a ${kind}.`,
        explanation: `${name} is a ${kind}.`,
      });
      add({
        subject,
        prompt: `On a ${voice.scene}, which atomic number belongs to the element with symbol ${symbol}?`,
        correct: atomic,
        distractors: pickDistractors(atomic, ELEMENT_FACTS.map((row) => row[2]), index + 7),
        hint: `Match ${symbol} to its proton count.`,
        explanation: `${symbol} has atomic number ${atomic}.`,
      });
    });
    COMPOUND_FACTS.forEach(([name, formula, family], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, which family does ${name} belong to?`,
        correct: family,
        distractors: pickDistractors(family, COMPOUND_FACTS.map((row) => row[2]), index),
        hint: `${name} is classed as a ${family}.`,
        explanation: `${name} is a ${family}.`,
      });
      add({
        subject,
        prompt: `On a ${voice.scene}, ${formula} is an example of which family of substance?`,
        correct: family,
        distractors: pickDistractors(family, ['acid', 'base', 'salt', 'oxide', 'hydrocarbon', 'alcohol'], index + 1),
        hint: `Classify ${formula}.`,
        explanation: `${formula} is a ${family}.`,
      });
    });
    CHEMISTRY_CONCEPTS.forEach(([prompt, answer, explanation], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, ${prompt}`,
        correct: answer,
        distractors: pickDistractors(answer, CHEMISTRY_CONCEPTS.map((row) => row[1]), index),
        hint: explanation,
        explanation,
      });
    });
  }

  if (subjects.has('physics') || subjects.has('science')) {
    const subject: SubjectId = subjects.has('physics') ? 'physics' : 'science';
    QUANTITIES.forEach(([quantity, unit], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, which SI unit measures ${quantity}?`,
        correct: unit,
        distractors: pickDistractors(unit, QUANTITIES.map((row) => row[1]), index),
        hint: `Match ${quantity} to its SI unit.`,
        explanation: `${quantity} is measured in ${unit}.`,
      });
      add({
        subject,
        prompt: `On a ${voice.scene}, a meter reads in ${unit}. Which quantity is that meter measuring?`,
        correct: quantity,
        distractors: pickDistractors(quantity, QUANTITIES.map((row) => row[0]), index + 2),
        hint: `The unit ${unit} belongs to one SI quantity.`,
        explanation: `${unit} measures ${quantity}.`,
      });
    });
    LAWS.forEach(([statement, name], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, which named law or principle says that ${statement}?`,
        correct: name,
        distractors: pickDistractors(name, LAWS.map((row) => row[1]), index),
        hint: 'Match the statement to its usual name.',
        explanation: `${name}.`,
      });
    });
    PHYSICS_CONCEPTS.forEach(([prompt, answer, explanation], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, ${prompt}`,
        correct: answer,
        distractors: pickDistractors(answer, PHYSICS_CONCEPTS.map((row) => row[1]), index),
        hint: explanation,
        explanation,
      });
    });
  }

  if (subjects.has('biology') || subjects.has('science')) {
    const subject: SubjectId = subjects.has('biology') ? 'biology' : 'science';
    BIOLOGY.forEach(([clue, answer, explanation], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, what is ${clue}?`,
        correct: answer,
        distractors: pickDistractors(answer, BIOLOGY.map((row) => row[1]), index),
        hint: explanation,
        explanation,
      });
    });
    BIOLOGY_FACTS.forEach(([clue, answer, explanation], index) => {
      add({
        subject,
        prompt: `On a ${voice.scene}, name ${clue}.`,
        correct: answer,
        distractors: pickDistractors(answer, BIOLOGY_FACTS.map((row) => row[1]), index),
        hint: explanation,
        explanation,
      });
      add({
        subject,
        prompt: `On a ${voice.scene}, which clue matches ${answer}?`,
        correct: clue,
        distractors: pickDistractors(clue, BIOLOGY_FACTS.map((row) => row[0]), index + 3),
        hint: explanation,
        explanation,
      });
    });
    if (bank === 'psle') {
      PSLE_SCIENCE.forEach(([prompt, answer, explanation], index) => {
        add({
          subject: 'science',
          prompt: `On a ${voice.scene}, ${prompt}`,
          correct: answer,
          distractors: pickDistractors(answer, PSLE_SCIENCE.map((row) => row[1]), index),
          hint: explanation,
          explanation,
        });
      });
    }
  }

  if (subjects.has('english')) {
    ENGLISH.forEach(([word, synonym, antonym], index) => {
      add({
        subject: 'english',
        prompt: `On a ${voice.scene}, choose the closest synonym of ${word}.`,
        correct: synonym,
        distractors: pickDistractors(synonym, ENGLISH.map((row) => row[1]), index),
        hint: `${synonym} is close in meaning to ${word}.`,
        explanation: `${word} means ${synonym}.`,
      });
      add({
        subject: 'english',
        prompt: `On a ${voice.scene}, choose the antonym of ${word}.`,
        correct: antonym,
        distractors: pickDistractors(antonym, ENGLISH.map((row) => row[2]), index + 4),
        hint: `${antonym} is opposite in meaning to ${word}.`,
        explanation: `The opposite of ${word} is ${antonym}.`,
      });
      add({
        subject: 'english',
        prompt: `On a ${voice.scene}, which sentence uses ${word} correctly?`,
        correct: `The ${voice.learner} gave a ${word} reply.`,
        distractors: [
          `The ${voice.learner} ${word} the reply into a triangle.`,
          `${word} is a unit of electric current.`,
          `A ${word} is a bone in the inner ear.`,
        ],
        hint: `${word} is a describing or content word in ordinary English.`,
        explanation: `The sentence uses ${word} as ordinary vocabulary.`,
      });
    });
    VERBS.forEach(([verb, past], index) => {
      add({
        subject: 'english',
        prompt: `On a ${voice.scene}, what is the past tense of ${verb}?`,
        correct: past,
        distractors: pickDistractors(past, VERBS.map((row) => row[1]), index),
        hint: `${verb} becomes ${past}.`,
        explanation: `The past tense of ${verb} is ${past}.`,
      });
    });
    NOUNS.forEach(([noun, plural], index) => {
      add({
        subject: 'english',
        prompt: `On a ${voice.scene}, what is the plural of ${noun}?`,
        correct: plural,
        distractors: pickDistractors(plural, NOUNS.map((row) => row[1]), index),
        hint: `${noun} becomes ${plural}.`,
        explanation: `The plural of ${noun} is ${plural}.`,
      });
    });
  }

  if (subjects.has('math')) {
    MATH_KINDS.forEach((kind, kindIndex) => {
      const a = 3 + (kindIndex % 9);
      const b = 2 + (kindIndex % 7);
      const c = 4 + (kindIndex % 6);
      const prompt = `On a ${voice.scene}, find ${kind.ask} when the listed measures are ${a}, ${b}, and ${c}.`;
      const value = kind.answer(a, b, c);
      add({
        subject: 'math',
        prompt,
        formula: kind.formula(a, b, c),
        correct: formatNumber(value),
        distractors: [formatNumber(value + 1), formatNumber(value + 2), formatNumber(Math.max(0, value - 1))],
        hint: kind.hint,
        explanation: `${kind.hint} The value is ${formatNumber(value)}.`,
      });
    });
    MATH_EXTRA.forEach(([ask, answer], index) => {
      add({
        subject: 'math',
        prompt: `On a ${voice.scene}, what is ${ask}?`,
        correct: answer,
        distractors: pickDistractors(answer, MATH_EXTRA.map((row) => row[1]), index),
        hint: `${ask} is ${answer}.`,
        explanation: `${ask} is ${answer}.`,
      });
    });
  }

  return items;
}

const CATALOG_CACHE = new Map<ExamBankId, ExamCatalogItem[]>();

export function examCatalogFor(bank: ExamBankId): ExamCatalogItem[] {
  const cached = CATALOG_CACHE.get(bank);
  if (cached) return cached;
  const items = catalogFor(bank);
  CATALOG_CACHE.set(bank, items);
  return items;
}

export function examCatalogItem(bank: ExamBankId, index: number): ExamCatalogItem | null {
  const items = examCatalogFor(bank);
  if (items.length === 0) return null;
  return items[((index % items.length) + items.length) % items.length] ?? null;
}
