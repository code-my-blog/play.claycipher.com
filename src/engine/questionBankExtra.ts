import type { Grade, QuizQuestion, SubjectId } from '../types/game';

const ALL_BOARDS: QuizQuestion['boards'] = ['cbse', 'icse', 'telangana'];

function q(
  id: string,
  subject: SubjectId,
  chapterId: string,
  grades: [Grade, Grade],
  prompt: string,
  options: [string, string, string, string],
  hint: string,
  explanation: string,
  difficulty: 1 | 2 | 3,
  formula?: string
): QuizQuestion {
  return {
    id,
    subject,
    chapterId,
    grades,
    boards: ALL_BOARDS,
    prompt,
    formula,
    options,
    correctIndex: 0,
    hint,
    explanation,
    difficulty,
  };
}

/** Extra curated items so a session can keep serving fresh questions. */
export const EXTRA_QUESTIONS: QuizQuestion[] = [
  // Junior math
  q('q-j-math-4', 'math', 'ch-j-numbers', [1, 3], 'What is 9 + 6?', ['15', '14', '16', '13'], 'Count on 6 from 9.', '9 + 6 = 15.', 1, '9 + 6 = ?'),
  q('q-j-math-5', 'math', 'ch-j-numbers', [1, 3], 'AstroBubby has 12 moon stamps and gives away 5. How many remain?', ['7', '8', '6', '17'], 'Take away 5 from 12.', '12 − 5 = 7.', 1, '12 - 5 = ?'),
  q('q-j-math-6', 'math', 'ch-j-numbers', [2, 4], 'Which number is the smallest?', ['18', '21', '19', '20'], 'Compare the tens first, then the ones.', '18 is smaller than 19, 20, and 21.', 1),
  q('q-j-math-7', 'math', 'ch-j-numbers', [3, 5], 'A packet has 8 space erasers. How many erasers are in 4 packets?', ['32', '24', '16', '12'], 'Multiply 8 by 4.', '8 × 4 = 32.', 1, '8 \\times 4 = ?'),
  q('q-j-math-8', 'math', 'ch-j-fractions', [3, 5], 'Which fraction is equal to one half?', ['2/4', '1/3', '3/5', '2/5'], 'Equal parts: 2 out of 4 is the same as 1 out of 2.', '2/4 simplifies to 1/2.', 1),
  q('q-j-math-9', 'math', 'ch-j-fractions', [4, 5], 'A square park has side 9 m. What is its perimeter?', ['36 m', '18 m', '81 m', '27 m'], 'Perimeter of a square = 4 × side.', '4 × 9 m = 36 m.', 2, '\\text{Perimeter} = 4 \\times 9\\text{ m}'),
  q('q-j-math-10', 'math', 'ch-j-numbers', [4, 5], 'Write 3,45,000 in words using the Indian system.', ['3 lakh 45 thousand', '345 thousand', '34 lakh 5 thousand', '3 crore 45 thousand'], 'Indian grouping: 3,45,000 is 3 lakh and 45 thousand.', '3,45,000 = 3 lakh 45 thousand.', 2),
  q('q-j-math-11', 'math', 'ch-j-fractions', [3, 5], 'Convert 2 km into metres.', ['2,000 m', '200 m', '20 m', '2,00,000 m'], '1 km = 1,000 m.', '2 × 1,000 m = 2,000 m.', 1),
  q('q-j-math-12', 'math', 'ch-j-numbers', [1, 2], 'How many tens are in 40?', ['4', '40', '10', '14'], '40 = 4 tens.', 'There are 4 tens in 40.', 1),
  q('q-j-math-13', 'math', 'ch-j-fractions', [4, 5], 'A ribbon is 1 m long. AstroBubby cuts off 35 cm. How much remains?', ['65 cm', '75 cm', '55 cm', '45 cm'], '1 m = 100 cm.', '100 cm − 35 cm = 65 cm.', 2),

  // Junior science / EVS
  q('q-j-sci-4', 'science', 'ch-j-evs', [1, 3], 'Which sense organ helps us see?', ['Eyes', 'Ears', 'Nose', 'Tongue'], 'We look with this organ.', 'Eyes help us see.', 1),
  q('q-j-sci-5', 'science', 'ch-j-evs', [1, 3], 'Which of these is a source of light?', ['Sun', 'Moon rock only', 'A wooden desk', 'A cotton cloth'], 'The Sun gives its own light.', 'The Sun is a natural source of light.', 1),
  q('q-j-sci-6', 'science', 'ch-j-evs', [2, 4], 'Animals that eat only plants are called:', ['Herbivores', 'Carnivores', 'Omnivores', 'Decomposers'], 'Herb means plant.', 'Herbivores eat plants.', 1),
  q('q-j-sci-7', 'science', 'ch-j-evs', [2, 5], 'What do we call rain, snow, and hail together?', ['Precipitation', 'Evaporation', 'Condensation', 'Filtration'], 'Water falling from clouds.', 'Precipitation is water falling from clouds as rain, snow, or hail.', 2),
  q('q-j-sci-8', 'science', 'ch-j-evs', [3, 5], 'Which planet is known as the Red Planet?', ['Mars', 'Jupiter', 'Saturn', 'Neptune'], 'Its soil looks rusty red.', 'Mars is called the Red Planet.', 1),
  q('q-j-sci-9', 'science', 'ch-j-evs', [3, 5], 'The gas we breathe in to stay alive is mainly:', ['Oxygen', 'Carbon dioxide', 'Nitrogen only', 'Hydrogen'], 'Plants release this gas in sunlight.', 'Humans need oxygen to breathe.', 1),
  q('q-j-sci-10', 'science', 'ch-j-evs', [1, 4], 'Which part of the plant makes food using sunlight?', ['Leaves', 'Roots', 'Flowers only', 'Bark'], 'Green leaves trap sunlight.', 'Leaves make food by photosynthesis.', 1),
  q('q-j-sci-11', 'science', 'ch-j-evs', [4, 5], 'Soil that is best for growing most crops is:', ['Loamy soil', 'Only sandy soil', 'Only clay packed hard', 'Rocky rubble'], 'A mix of sand, clay, and humus.', 'Loamy soil holds water and air well for crops.', 2),
  q('q-j-sci-12', 'science', 'ch-j-evs', [2, 5], 'A habitat is:', ['The natural home of a plant or animal', 'A type of cloud', 'A measuring tool', 'A kind of rock only'], 'Where a living thing lives.', 'A habitat is the natural home of an organism.', 1),
  q('q-j-sci-13', 'science', 'ch-j-evs', [3, 5], 'Which of these is a renewable resource?', ['Sunlight', 'Coal', 'Petroleum', 'Natural gas'], 'It keeps coming without running out soon.', 'Sunlight is renewable; coal and petroleum are not.', 2),

  // Junior english
  q('q-j-eng-3', 'english', 'ch-j-words', [1, 3], 'Choose the opposite of "hot":', ['cold', 'warm', 'heat', 'sunny'], 'Think of ice.', 'The opposite of hot is cold.', 1),
  q('q-j-eng-4', 'english', 'ch-j-words', [1, 3], 'Which word is a noun?', ['rocket', 'quickly', 'blue', 'run'], 'A noun names a person, place, or thing.', '"Rocket" is a thing, so it is a noun.', 1),
  q('q-j-eng-5', 'english', 'ch-j-words', [2, 4], 'Fill in: "The stars ___ bright tonight."', ['are', 'is', 'am', 'be'], '"Stars" is plural.', 'Plural subjects take "are".', 1),
  q('q-j-eng-6', 'english', 'ch-j-words', [3, 5], 'Choose the correct past tense of "play":', ['played', 'playd', 'playing', 'plays'], 'Add -ed for regular verbs.', 'The past tense of play is played.', 1),
  q('q-j-eng-7', 'english', 'ch-j-words', [3, 5], 'Which sentence uses a capital letter correctly?', ['Diya flew a kite.', 'diya flew a kite.', 'Diya Flew A Kite.', 'diya Flew a kite.'], 'Start a sentence with a capital letter. Names also take capitals.', 'The first word and the name Diya need capitals: Diya flew a kite.', 2),
  q('q-j-eng-8', 'english', 'ch-j-words', [2, 5], 'A word that describes a noun is called an:', ['adjective', 'verb', 'adverb only', 'preposition'], 'Brave, tiny, and bright are examples.', 'An adjective describes a noun.', 1),
  q('q-j-eng-9', 'english', 'ch-j-words', [4, 5], 'Choose the correctly spelled word:', ['beautiful', 'beatiful', 'beautifull', 'beutiful'], 'beau + ti + ful.', 'The correct spelling is beautiful.', 2),
  q('q-j-eng-10', 'english', 'ch-j-words', [1, 3], 'Which word rhymes with "star"?', ['car', 'sun', 'moon', 'sky'], 'Listen for the same ending sound.', 'Star and car rhyme.', 1),
  q('q-j-eng-11', 'english', 'ch-j-words', [3, 5], 'Pick the verb in: "The rocket zooms past Earth."', ['zooms', 'rocket', 'Earth', 'The'], 'A verb shows action.', '"Zooms" is the action word.', 1),
  q('q-j-eng-12', 'english', 'ch-j-words', [4, 5], 'Choose the plural of "child":', ['children', 'childs', 'childes', 'childrens'], 'This plural is irregular.', 'The plural of child is children.', 2),

  // Explorer math
  q('q-e-math-3', 'math', 'ch-e-algebra', [6, 8], 'Solve: 3x = 21. What is x?', ['7', '6', '8', '18'], 'Divide both sides by 3.', 'x = 21 ÷ 3 = 7.', 1, '3x = 21'),
  q('q-e-math-4', 'math', 'ch-e-algebra', [6, 8], 'What is 15% of 200?', ['30', '15', '20', '35'], '15% = 15/100.', '0.15 × 200 = 30.', 2, '\\frac{15}{100} \\times 200'),
  q('q-e-math-5', 'math', 'ch-e-algebra', [6, 7], 'The ratio of 8 to 12 in simplest form is:', ['2 : 3', '4 : 6', '8 : 12', '3 : 2'], 'Divide both parts by 4.', '8:12 = 2:3.', 1),
  q('q-e-math-6', 'math', 'ch-e-algebra', [7, 8], 'A shopkeeper buys a kit for ₹400 and sells it for ₹460. The profit is:', ['₹60', '₹40', '₹860', '₹20'], 'Profit = SP − CP.', '460 − 400 = ₹60.', 1),
  q('q-e-math-7', 'math', 'ch-e-algebra', [6, 8], 'What is the value of (−3) + 8?', ['5', '−5', '11', '−11'], 'Start at −3 and move 8 steps right.', '−3 + 8 = 5.', 1),
  q('q-e-math-8', 'math', 'ch-e-algebra', [7, 8], 'The supplementary angle of 110° is:', ['70°', '80°', '90°', '110°'], 'Supplementary angles add to 180°.', '180° − 110° = 70°.', 2),
  q('q-e-math-9', 'math', 'ch-e-algebra', [8, 8], 'Factorise: x² − 9.', ['(x − 3)(x + 3)', '(x − 9)(x + 1)', '(x − 3)²', 'x(x − 9)'], 'Difference of squares: a² − b² = (a − b)(a + b).', 'x² − 9 = (x − 3)(x + 3).', 3, 'x^2 - 9'),
  q('q-e-math-10', 'math', 'ch-e-algebra', [6, 8], 'How many faces does a cube have?', ['6', '8', '12', '4'], 'A cube is like a dice.', 'A cube has 6 faces.', 1),

  // Explorer physics
  q('q-e-phy-3', 'physics', 'ch-e-force', [6, 8], 'The SI unit of force is:', ['newton (N)', 'joule (J)', 'pascal (Pa)', 'watt (W)'], 'Named after Isaac Newton.', 'Force is measured in newtons.', 1),
  q('q-e-phy-4', 'physics', 'ch-e-force', [6, 8], 'Speed equals:', ['distance ÷ time', 'time ÷ distance', 'mass × velocity', 'force × area'], 'How far you go in a given time.', 'Speed = distance / time.', 1, 'v = \\frac{d}{t}'),
  q('q-e-phy-5', 'physics', 'ch-e-force', [7, 8], 'Which of these is a contact force?', ['Friction', 'Gravity only as a field idea', 'Magnetic pull from far away', 'Electrostatic pull with no touch'], 'It needs surfaces touching.', 'Friction acts when surfaces are in contact.', 2),
  q('q-e-phy-6', 'physics', 'ch-e-force', [6, 8], 'Light travelling from air into glass generally:', ['changes speed', 'stops completely', 'becomes sound', 'loses all energy at once'], 'The speed of light depends on the medium.', 'Light changes speed when it enters a new medium, which can cause refraction.', 2),
  q('q-e-phy-7', 'physics', 'ch-e-force', [7, 8], 'In a series circuit, if one bulb fuses, the other bulbs:', ['go out', 'glow brighter forever', 'turn into magnets', 'keep glowing as before'], 'Series means one path.', 'A break in a series circuit stops the current everywhere.', 2),
  q('q-e-phy-8', 'physics', 'ch-e-force', [6, 8], 'Mass is measured in:', ['kilogram', 'newton', 'metre', 'second'], 'SI base unit for mass.', 'The SI unit of mass is the kilogram.', 1),
  q('q-e-phy-9', 'physics', 'ch-e-force', [8, 8], 'Pressure increases when the same force acts on:', ['a smaller area', 'a larger area', 'zero area only in words', 'no surface'], 'P = F/A.', 'Smaller area means greater pressure.', 2),
  q('q-e-phy-10', 'physics', 'ch-e-force', [6, 7], 'A shadow forms when light is:', ['blocked by an opaque object', 'bent by a lens only', 'turned into sound', 'absorbed by air alone'], 'Opaque objects do not let light through.', 'Shadows form because opaque objects block light.', 1),

  // Explorer chemistry
  q('q-e-chem-3', 'chemistry', 'ch-e-matter', [6, 8], 'Water is made of hydrogen and:', ['oxygen', 'nitrogen', 'carbon', 'helium'], 'H₂O.', 'Water is H₂O: hydrogen and oxygen.', 1),
  q('q-e-chem-4', 'chemistry', 'ch-e-matter', [6, 8], 'Which of these is a metal?', ['Iron', 'Sulphur', 'Oxygen', 'Carbon'], 'Metals are shiny and conduct heat.', 'Iron is a metal.', 1),
  q('q-e-chem-5', 'chemistry', 'ch-e-matter', [7, 8], 'Boiling of water is a:', ['physical change', 'chemical change', 'nuclear change', 'new substance always'], 'The substance is still water.', 'Boiling changes state, not the chemical identity of water.', 2),
  q('q-e-chem-6', 'chemistry', 'ch-e-matter', [7, 8], 'The chemical symbol for potassium is:', ['K', 'P', 'Pt', 'Po'], 'From Latin kalium.', 'Potassium is K.', 2),
  q('q-e-chem-7', 'chemistry', 'ch-e-matter', [6, 8], 'A solution that turns red litmus blue is:', ['basic', 'acidic', 'neutral always', 'a metal'], 'Bases turn red litmus blue.', 'Basic solutions turn red litmus paper blue.', 1),
  q('q-e-chem-8', 'chemistry', 'ch-e-matter', [8, 8], 'Atoms of the same element with different mass numbers are:', ['isotopes', 'isobars only', 'ions always', 'molecules'], 'Same protons, different neutrons.', 'Isotopes have the same atomic number and different mass numbers.', 3),
  q('q-e-chem-9', 'chemistry', 'ch-e-matter', [6, 7], 'Air is mainly a mixture of nitrogen and:', ['oxygen', 'hydrogen', 'chlorine', 'helium only'], 'About 78% nitrogen and 21% oxygen.', 'Air is mainly nitrogen and oxygen.', 1),
  q('q-e-chem-10', 'chemistry', 'ch-e-matter', [7, 8], 'Rusting of iron needs air and:', ['water', 'only oil', 'only dry sand', 'only sunlight labels'], 'Keep iron dry to slow rust.', 'Iron rusts in the presence of oxygen and water.', 2),

  // Explorer biology
  q('q-e-bio-3', 'biology', 'ch-e-cells', [6, 8], 'The control centre of a cell is the:', ['nucleus', 'vacuole only', 'cell wall only in animals', 'ribosome as the only store'], 'It holds genetic material.', 'The nucleus controls cell activities.', 1),
  q('q-e-bio-4', 'biology', 'ch-e-cells', [6, 8], 'Photosynthesis mainly occurs in:', ['chloroplasts', 'mitochondria', 'vacuoles', 'ribosomes'], 'Green plastids.', 'Chloroplasts contain chlorophyll and carry out photosynthesis.', 1),
  q('q-e-bio-5', 'biology', 'ch-e-cells', [7, 8], 'Which blood cells help fight infection?', ['White blood cells', 'Red blood cells only', 'Platelets only', 'Plasma alone'], 'They are part of immunity.', 'White blood cells help fight germs.', 1),
  q('q-e-bio-6', 'biology', 'ch-e-cells', [6, 8], 'Xylem in plants mainly transports:', ['water and minerals', 'food only', 'oxygen only', 'seeds'], 'From roots upward.', 'Xylem carries water and minerals from roots to leaves.', 2),
  q('q-e-bio-7', 'biology', 'ch-e-cells', [7, 8], 'The process of taking in food is called:', ['ingestion', 'egestion', 'excretion', 'respiration'], 'The first step of nutrition.', 'Ingestion is taking food into the body.', 1),
  q('q-e-bio-8', 'biology', 'ch-e-cells', [8, 8], 'Which organelle is present in plant cells but not in typical animal cells?', ['Cell wall', 'Nucleus', 'Mitochondria', 'Cell membrane'], 'It gives plant cells a fixed shape.', 'Plant cells have a cellulose cell wall.', 2),
  q('q-e-bio-9', 'biology', 'ch-e-cells', [6, 8], 'A group of similar cells doing the same work is a:', ['tissue', 'organ system', 'organism only', 'habitat'], 'Muscle tissue is an example.', 'A tissue is a group of similar cells performing a function.', 1),
  q('q-e-bio-10', 'biology', 'ch-e-cells', [7, 8], 'Yeast is used in baking because it produces:', ['carbon dioxide', 'nitrogen gas only', 'chlorine', 'helium'], 'The gas makes dough rise.', 'Yeast fermentation releases carbon dioxide, which makes dough rise.', 2),

  // Explorer english
  q('q-e-eng-3', 'english', 'ch-e-grammar', [6, 8], 'Choose the synonym of "rapid":', ['quick', 'slow', 'late', 'dull'], 'Rapid means fast.', 'Quick is a synonym of rapid.', 1),
  q('q-e-eng-4', 'english', 'ch-e-grammar', [6, 8], 'Identify the adverb in: "The rover moved slowly."', ['slowly', 'rover', 'moved', 'The'], 'Adverbs often end in -ly and describe verbs.', '"Slowly" describes how the rover moved.', 1),
  q('q-e-eng-5', 'english', 'ch-e-grammar', [7, 8], 'Choose the correct article: "___ honest explorer told the truth."', ['An', 'A', 'The only possible never', 'No article because honest starts with h'], 'Honest begins with a vowel sound.', 'Use "an" before a vowel sound: an honest explorer.', 2),
  q('q-e-eng-6', 'english', 'ch-e-grammar', [6, 8], 'The plural of "analysis" is:', ['analyses', 'analysises', 'analysis', 'analysiss'], 'Greek-origin nouns may change -is to -es.', 'The plural of analysis is analyses.', 3),
  q('q-e-eng-7', 'english', 'ch-e-grammar', [7, 8], 'Which sentence is in the future tense?', ['We will launch the probe tomorrow.', 'We launched the probe yesterday.', 'We launch the probe daily.', 'We are launching the probe now.'], 'Look for "will".', '"Will launch" is future tense.', 1),
  q('q-e-eng-8', 'english', 'ch-e-grammar', [6, 8], 'A phrase that compares using "like" or "as" is a:', ['simile', 'metaphor without like', 'pun', 'hyperbole only'], 'Brave as a lion.', 'A simile compares using like or as.', 2),
  q('q-e-eng-9', 'english', 'ch-e-grammar', [8, 8], 'Choose the correctly punctuated sentence:', ['Where is the observatory?', 'Where is the observatory.', 'where is the observatory?', 'Where is the observatory'], 'Questions end with a question mark and start with a capital.', 'The correct form is: Where is the observatory?', 1),
  q('q-e-eng-10', 'english', 'ch-e-grammar', [7, 8], 'The prefix "un-" in "unsafe" means:', ['not', 'again', 'before', 'under'], 'Unsafe = not safe.', 'The prefix un- means not.', 1),

  // Scholar math
  q('q-s-math-3', 'math', 'ch-s-quadratics', [9, 10], 'The pair of linear equations x + y = 5 and x − y = 1 has solution:', ['x = 3, y = 2', 'x = 2, y = 3', 'x = 5, y = 1', 'x = 1, y = 4'], 'Add the two equations.', 'Adding gives 2x = 6, so x = 3 and y = 2.', 2),
  q('q-s-math-4', 'math', 'ch-s-quadratics', [9, 12], 'If tan θ = 1 and θ is acute, then θ equals:', ['45°', '30°', '60°', '90°'], 'tan 45° = 1.', 'θ = 45°.', 1, '\\tan\\theta = 1'),
  q('q-s-math-5', 'math', 'ch-s-quadratics', [10, 12], 'The 5th term of the AP 2, 5, 8, … is:', ['14', '12', '15', '11'], 'a = 2, d = 3, n = 5.', 'a5 = 2 + 4×3 = 14.', 2, 'a_n = a + (n-1)d'),
  q('q-s-math-6', 'math', 'ch-s-quadratics', [9, 10], 'A quadratic equation has degree:', ['2', '1', '3', '0'], 'The highest power of the variable is 2.', 'Quadratic means degree 2.', 1),
  q('q-s-math-7', 'math', 'ch-s-quadratics', [11, 12], 'The derivative of x³ is:', ['3x²', 'x²', '3x', 'x³'], 'Power rule: n xⁿ⁻¹.', 'd/dx (x³) = 3x².', 2, '\\frac{d}{dx}x^3'),
  q('q-s-math-8', 'math', 'ch-s-quadratics', [9, 12], 'The distance between points (0, 0) and (3, 4) is:', ['5', '7', '12', '1'], 'Use the distance formula.', '√(3² + 4²) = √25 = 5.', 2),
  q('q-s-math-9', 'math', 'ch-s-quadratics', [10, 12], 'If P(E) = 0.3, then P(not E) is:', ['0.7', '0.3', '1.3', '0'], 'Complement: 1 − P(E).', '1 − 0.3 = 0.7.', 1),
  q('q-s-math-10', 'math', 'ch-s-quadratics', [11, 12], '∫ 2x dx equals:', ['x² + C', '2 + C', 'x²', '2x² + C'], 'Increase the power by 1 and divide by the new power.', '∫ 2x dx = x² + C.', 3),

  // Scholar physics
  q('q-s-phy-3', 'physics', 'ch-s-optics', [9, 10], 'Newton’s first law is also called the law of:', ['inertia', 'gravitation only', 'reflection', 'conservation of charge'], 'Objects resist change in motion.', 'The first law is the law of inertia.', 1),
  q('q-s-phy-4', 'physics', 'ch-s-optics', [9, 12], 'The SI unit of electric current is:', ['ampere', 'volt', 'ohm', 'coulomb'], 'Current is charge per time.', 'Current is measured in amperes.', 1),
  q('q-s-phy-5', 'physics', 'ch-s-optics', [10, 12], 'A fuse wire is used to:', ['protect a circuit from excess current', 'increase voltage always', 'store charge', 'measure temperature'], 'It melts if current is too high.', 'A fuse protects appliances by melting when current exceeds a safe value.', 2),
  q('q-s-phy-6', 'physics', 'ch-s-optics', [9, 10], 'The power of a lens is measured in:', ['dioptre', 'watt only for lenses', 'lux', 'candela only'], 'P = 1/f with f in metres.', 'Lens power is measured in dioptres.', 2),
  q('q-s-phy-7', 'physics', 'ch-s-optics', [11, 12], 'Escape velocity from Earth depends on:', ['mass and radius of Earth', 'mass of the rocket only', 'colour of the rocket', 'time of day only'], 'v = √(2GM/R).', 'Escape speed depends on the planet’s mass and radius.', 3),
  q('q-s-phy-8', 'physics', 'ch-s-optics', [9, 12], 'Sound cannot travel through:', ['vacuum', 'water', 'steel', 'air'], 'Sound needs a medium.', 'Sound waves need a material medium and cannot travel through vacuum.', 1),
  q('q-s-phy-9', 'physics', 'ch-s-optics', [10, 12], 'The mirror formula is:', ['1/v + 1/u = 1/f', 'v = u + at', 'F = ma', 'V = IR'], 'Relates object distance, image distance, and focal length.', 'The spherical mirror formula is 1/v + 1/u = 1/f.', 2),
  q('q-s-phy-10', 'physics', 'ch-s-optics', [11, 12], 'In uniform circular motion, the acceleration is directed:', ['towards the centre', 'along the tangent only', 'away from the centre always', 'nowhere'], 'Centripetal means centre-seeking.', 'Centripetal acceleration points towards the centre.', 2),

  // Scholar chemistry
  q('q-s-chem-4', 'chemistry', 'ch-s-reactions', [9, 10], 'The atomic number of an element equals the number of:', ['protons', 'neutrons only', 'nucleons always', 'shells'], 'Identity of an atom.', 'Atomic number is the number of protons.', 1),
  q('q-s-chem-5', 'chemistry', 'ch-s-reactions', [9, 12], 'Which gas is released when acids react with metals?', ['Hydrogen', 'Oxygen', 'Nitrogen', 'Chlorine always'], 'Pop test with a burning splinter.', 'Acids react with many metals to release hydrogen.', 1),
  q('q-s-chem-6', 'chemistry', 'ch-s-reactions', [10, 12], 'The valency of oxygen in most compounds is:', ['2', '1', '3', '4'], 'Oxygen usually needs 2 electrons.', 'Oxygen commonly shows valency 2.', 1),
  q('q-s-chem-7', 'chemistry', 'ch-s-reactions', [9, 12], 'An element with atomic number 11 is:', ['sodium', 'magnesium', 'neon', 'aluminium'], 'Count protons: 11.', 'Atomic number 11 is sodium.', 2),
  q('q-s-chem-8', 'chemistry', 'ch-s-reactions', [10, 12], 'Ethene belongs to the homologous series of:', ['alkenes', 'alkanes', 'alkynes', 'alcohols'], 'It has a C=C double bond.', 'Ethene is an alkene.', 2),
  q('q-s-chem-9', 'chemistry', 'ch-s-reactions', [11, 12], 'The oxidation state of oxygen in H₂O is usually:', ['−2', '+2', '0', '+1'], 'Hydrogen is +1 each, so oxygen balances to −2.', 'In water, oxygen has oxidation state −2.', 2),
  q('q-s-chem-10', 'chemistry', 'ch-s-reactions', [9, 10], 'Covalent bonds form by:', ['sharing electrons', 'transfer of electrons only', 'losing neutrons', 'gaining protons'], 'Non-metals often share electrons.', 'A covalent bond is formed by sharing electron pairs.', 2),
  q('q-s-chem-11', 'chemistry', 'ch-s-reactions', [11, 12], 'Le Chatelier’s principle predicts how equilibrium shifts when:', ['concentration, pressure, or temperature changes', 'the catalyst colour changes only', 'the flask label changes', 'time stops'], 'The system opposes the change.', 'Equilibrium shifts to counteract changes in concentration, pressure, or temperature.', 3),

  // Scholar biology
  q('q-s-bio-3', 'biology', 'ch-s-genetics', [9, 10], 'The energy currency of the cell is:', ['ATP', 'DNA only', 'glucose as the only usable form', 'chlorophyll'], 'Adenosine triphosphate.', 'ATP stores and releases energy for cell work.', 1),
  q('q-s-bio-4', 'biology', 'ch-s-genetics', [9, 12], 'Which chamber of the human heart pumps blood to the whole body?', ['Left ventricle', 'Right atrium', 'Right ventricle', 'Left atrium'], 'It sends oxygenated blood into the aorta.', 'The left ventricle pumps blood to the body.', 2),
  q('q-s-bio-5', 'biology', 'ch-s-genetics', [10, 12], 'DNA stands for:', ['deoxyribonucleic acid', 'diribonucleic acid', 'dual nuclear acid', 'dynamic nucleotide array'], 'The molecule of heredity.', 'DNA is deoxyribonucleic acid.', 1),
  q('q-s-bio-6', 'biology', 'ch-s-genetics', [9, 10], 'Bile is produced by the:', ['liver', 'pancreas only', 'stomach', 'kidney'], 'It helps digest fats.', 'The liver produces bile.', 1),
  q('q-s-bio-7', 'biology', 'ch-s-genetics', [11, 12], 'The theory of natural selection was proposed by:', ['Charles Darwin', 'Gregor Mendel only', 'Louis Pasteur', 'Robert Hooke'], 'On the Origin of Species.', 'Darwin proposed natural selection.', 1),
  q('q-s-bio-8', 'biology', 'ch-s-genetics', [10, 12], 'Insulin is secreted by the:', ['pancreas', 'thyroid', 'adrenal cortex only', 'pituitary as the only source'], 'It regulates blood glucose.', 'Beta cells of the pancreas secrete insulin.', 2),
  q('q-s-bio-9', 'biology', 'ch-s-genetics', [9, 12], 'Which part of the brain controls balance and posture?', ['Cerebellum', 'Cerebrum only', 'Medulla as the only part', 'Hypothalamus only'], 'Hindbrain structure.', 'The cerebellum coordinates balance and posture.', 2),
  q('q-s-bio-10', 'biology', 'ch-s-genetics', [11, 12], 'In ecological pyramids, producers occupy the:', ['first trophic level', 'top carnivore level', 'decomposer-only tip', 'no level'], 'Plants make food first.', 'Producers form the base, or first trophic level.', 2),

  // Scholar english
  q('q-s-eng-3', 'english', 'ch-s-rhetoric', [9, 12], 'Choose the antonym of "scarce":', ['abundant', 'rare', 'limited', 'sparse'], 'Scarce means in short supply.', 'Abundant is the opposite of scarce.', 1),
  q('q-s-eng-4', 'english', 'ch-s-rhetoric', [9, 10], 'Identify the clause type: "When the bell rang, the class cheered."', ['adverb clause of time', 'noun clause only', 'adjective clause only', 'no clause'], '"When the bell rang" tells when.', 'It is an adverb clause of time.', 2),
  q('q-s-eng-5', 'english', 'ch-s-rhetoric', [9, 12], 'A statement that exaggerates for effect is:', ['hyperbole', 'litotes only', 'pun', 'oxymoron'], '"I’ve told you a million times."', 'Hyperbole is deliberate exaggeration.', 2),
  q('q-s-eng-6', 'english', 'ch-s-rhetoric', [10, 12], 'Choose the correct sentence:', ['Neither of the answers is correct.', 'Neither of the answers are correct.', 'Neither of the answer is correct.', 'Neither answers is correct.'], 'Neither is singular.', 'Neither takes a singular verb: is.', 2),
  q('q-s-eng-7', 'english', 'ch-s-rhetoric', [9, 12], 'The figure of speech in "Life is a journey" is:', ['metaphor', 'simile', 'irony', 'alliteration'], 'No like or as; it states one thing is another.', 'Calling life a journey is a metaphor.', 1),
  q('q-s-eng-8', 'english', 'ch-s-rhetoric', [10, 12], 'Reported speech of: He said, "I can solve it."', ['He said that he could solve it.', 'He said that I can solve it.', 'He said that he can solved it.', 'He told that he can solve it.'], 'Can changes to could.', 'Can becomes could in past reporting.', 2),
  q('q-s-eng-9', 'english', 'ch-s-rhetoric', [9, 12], 'A word formed from the first letters of other words is an:', ['acronym', 'synonym', 'homophone', 'prefix'], 'ISRO is an example.', 'An acronym is formed from initial letters.', 1),
  q('q-s-eng-10', 'english', 'ch-s-rhetoric', [11, 12], 'Choose the correctly spelled word:', ['privilege', 'priviledge', 'privilage', 'privelege'], 'priv + i + lege.', 'The correct spelling is privilege.', 2),
];
