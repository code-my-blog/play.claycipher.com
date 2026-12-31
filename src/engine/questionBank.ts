import type { BoardTrack, Grade, LabPuzzle, QuizQuestion, SubjectId } from '../types/game';
import { generateProceduralQuestion } from './generators';

/**
 * Curated Indian K-12 question bank spanning CBSE/AISSE/AISSCE, ICSE/ISC,
 * and Telangana State (TS SCERT / TS SSC / TSBIE) across Classes 1–12.
 * Board tags stay strictly under the hood for filtering; game screens stay playful.
 */
export const CURATED_QUESTIONS: QuizQuestion[] = [
  // ===== JUNIOR (CLASSES 1–5) =====
  {
    id: 'q-j-math-1',
    subject: 'math',
    chapterId: 'ch-j-numbers',
    grades: [1, 3],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which set of Indian coins adds up to exactly ₹15?',
    options: ['₹10 + ₹5', '₹10 + ₹2 + ₹2', '₹5 + ₹5 + ₹2', '₹10 + ₹10'],
    correctIndex: 0,
    hint: 'Add the numbers on each coin carefully.',
    explanation: '₹10 + ₹5 = ₹15.',
    difficulty: 1,
  },
  {
    id: 'q-j-math-2',
    subject: 'math',
    chapterId: 'ch-j-numbers',
    grades: [4, 5],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'In the Indian place-value system, how is One Lakh written?',
    options: ['1,00,000', '10,000', '10,00,000', '1,000'],
    correctIndex: 0,
    hint: 'One Lakh has 5 zeroes, grouped as 1,00,000.',
    explanation: '1 Lakh = 100 Thousands = 1,00,000.',
    difficulty: 1,
  },
  {
    id: 'q-j-math-3',
    subject: 'math',
    chapterId: 'ch-j-fractions',
    grades: [3, 5],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'A pizza is cut into 8 equal slices and AstroBubby eats 2 slices. Which simplified fraction did AstroBubby eat?',
    formula: '\\frac{2}{8} = ?',
    options: ['1/4', '1/2', '2/6', '3/4'],
    correctIndex: 0,
    hint: 'Divide both numerator (2) and denominator (8) by 2.',
    explanation: '2/8 simplifies to 1/4 when divided top and bottom by 2.',
    difficulty: 1,
  },
  {
    id: 'q-j-sci-1',
    subject: 'science',
    chapterId: 'ch-j-evs',
    grades: [1, 3],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which part of a plant absorbs water and minerals from the soil?',
    options: ['Roots', 'Leaves', 'Petals', 'Seeds'],
    correctIndex: 0,
    hint: 'This part grows underground to anchor the plant.',
    explanation: 'Roots anchor the plant and absorb water and minerals from the soil.',
    difficulty: 1,
  },
  {
    id: 'q-j-sci-2',
    subject: 'science',
    chapterId: 'ch-j-evs',
    grades: [3, 5],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'In the water cycle, what is the process of liquid water turning into water vapour due to heat?',
    options: ['Evaporation', 'Condensation', 'Freezing', 'Precipitation'],
    correctIndex: 0,
    hint: 'Think of wet clothes drying in sunlight!',
    explanation: 'Evaporation is the change of liquid water into water vapour when heated.',
    difficulty: 1,
  },
  {
    id: 'q-j-sci-3',
    subject: 'science',
    chapterId: 'ch-j-evs',
    grades: [2, 5],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which planet in our Solar System is famous for its bright icy rings?',
    options: ['Saturn', 'Mars', 'Mercury', 'Venus'],
    correctIndex: 0,
    hint: 'It is the sixth planet from the Sun.',
    explanation: 'Saturn is famous for its wide, bright rings made of ice and rock.',
    difficulty: 1,
  },
  {
    id: 'q-j-eng-1',
    subject: 'english',
    chapterId: 'ch-j-words',
    grades: [1, 3],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Choose the correct plural form of the word "leaf":',
    options: ['leaves', 'leafs', 'leafes', 'leavs'],
    correctIndex: 0,
    hint: 'Many nouns ending in -f change to -ves in the plural.',
    explanation: 'Words like leaf, wolf, and shelf change -f to -ves: leaves.',
    difficulty: 1,
  },
  {
    id: 'q-j-eng-2',
    subject: 'english',
    chapterId: 'ch-j-words',
    grades: [3, 5],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which word is an adjective in: "The brave astronaut fixed the silver rocket."?',
    options: ['brave', 'fixed', 'astronaut', 'rocket'],
    correctIndex: 0,
    hint: 'An adjective describes a noun.',
    explanation: '"Brave" (and "silver") are adjectives describing the nouns astronaut and rocket.',
    difficulty: 1,
  },

  // ===== EXPLORER (CLASSES 6–8) =====
  {
    id: 'q-e-math-1',
    subject: 'math',
    chapterId: 'ch-e-algebra',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'In the Indian numbering system, how many Lakhs equal 1 Crore?',
    options: ['100 Lakhs', '10 Lakhs', '1,000 Lakhs', '50 Lakhs'],
    correctIndex: 0,
    hint: '1 Crore = 1,00,00,000 and 1 Lakh = 1,00,000.',
    explanation: '1,00,00,000 ÷ 1,00,000 = 100 Lakhs.',
    difficulty: 1,
  },
  {
    id: 'q-e-math-2',
    subject: 'math',
    chapterId: 'ch-e-algebra',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Two interior angles of a triangle are 55° and 65°. What is the third angle?',
    formula: '55^\\circ + 65^\\circ + x = 180^\\circ',
    options: ['60°', '50°', '70°', '80°'],
    correctIndex: 0,
    hint: 'The angle sum of every triangle is 180°.',
    explanation: '180° − (55° + 65°) = 180° − 120° = 60°.',
    difficulty: 1,
  },
  {
    id: 'q-e-phy-1',
    subject: 'physics',
    chapterId: 'ch-e-force',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'What is the SI unit of Pressure?',
    formula: 'P = \\frac{F}{A}',
    options: ['Pascal (Pa)', 'Newton (N)', 'Joule (J)', 'Watt (W)'],
    correctIndex: 0,
    hint: 'Pressure is Force (N) divided by Area (m²).',
    explanation: '1 Pascal = 1 N/m², the SI unit of pressure.',
    difficulty: 1,
  },
  {
    id: 'q-e-phy-2',
    subject: 'physics',
    chapterId: 'ch-e-force',
    grades: [7, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'If a ray of light strikes a plane mirror at an angle of incidence of 35°, what is the angle of reflection?',
    options: ['35°', '55°', '70°', '90°'],
    correctIndex: 0,
    hint: 'Recall the first law of reflection!',
    explanation: 'By the law of reflection, angle of incidence (i) = angle of reflection (r) = 35°.',
    difficulty: 1,
  },
  {
    id: 'q-e-chem-1',
    subject: 'chemistry',
    chapterId: 'ch-e-matter',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'What is the chemical symbol for Sodium?',
    options: ['Na', 'So', 'S', 'Sn'],
    correctIndex: 0,
    hint: 'It comes from the Latin word "Natrium".',
    explanation: 'Sodium’s symbol is Na (from Latin Natrium). S is Sulphur and Sn is Tin.',
    difficulty: 1,
  },
  {
    id: 'q-e-chem-2',
    subject: 'chemistry',
    chapterId: 'ch-e-matter',
    grades: [7, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'What colour does blue litmus paper turn when dipped in lemon juice?',
    options: ['Red', 'Green', 'Stays blue', 'Yellow'],
    correctIndex: 0,
    hint: 'Lemon juice contains citric acid.',
    explanation: 'Acids turn blue litmus paper red; bases turn red litmus paper blue.',
    difficulty: 1,
  },
  {
    id: 'q-e-bio-1',
    subject: 'biology',
    chapterId: 'ch-e-cells',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which cell organelle is known as the "powerhouse of the cell"?',
    options: ['Mitochondria', 'Nucleus', 'Ribosome', 'Vacuole'],
    correctIndex: 0,
    hint: 'It releases energy in the form of ATP during cellular respiration.',
    explanation: 'Mitochondria carry out aerobic respiration and produce ATP energy for the cell.',
    difficulty: 1,
  },
  {
    id: 'q-e-bio-2',
    subject: 'biology',
    chapterId: 'ch-e-cells',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which gas do green plants take in through stomata for photosynthesis?',
    options: ['Carbon dioxide (CO₂)', 'Oxygen (O₂)', 'Nitrogen (N₂)', 'Hydrogen (H₂)'],
    correctIndex: 0,
    hint: 'Plants use sunlight, water, and this gas to make glucose.',
    explanation: 'Green plants absorb CO₂ from the air and release O₂ during photosynthesis.',
    difficulty: 1,
  },
  {
    id: 'q-e-eng-1',
    subject: 'english',
    chapterId: 'ch-e-grammar',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Choose the correct passive voice for: "The rover scanned the crater."',
    options: [
      'The crater was scanned by the rover.',
      'The crater is scanned by the rover.',
      'The crater had scanning by the rover.',
      'The rover was scanning the crater.',
    ],
    correctIndex: 0,
    hint: 'Simple past active ("scanned") changes to "was/were + past participle".',
    explanation: '"The rover scanned the crater" becomes "The crater was scanned by the rover."',
    difficulty: 2,
  },
  {
    id: 'q-e-eng-2',
    subject: 'english',
    chapterId: 'ch-e-grammar',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Fill in the correct preposition: "Meera is fond ___ astronomy."',
    options: ['of', 'with', 'at', 'to'],
    correctIndex: 0,
    hint: 'Which preposition naturally pairs with "fond"?',
    explanation: 'The standard English collocation is "fond of".',
    difficulty: 1,
  },

  // ===== SCHOLAR (CLASSES 9–12) =====
  {
    id: 'q-s-math-1',
    subject: 'math',
    chapterId: 'ch-s-quadratics',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'What is the exact value of sin²30° + cos²30°?',
    formula: '\\sin^2 30^\\circ + \\cos^2 30^\\circ = ?',
    options: ['1', '1/2', '3/4', '√3/2'],
    correctIndex: 0,
    hint: 'Recall the fundamental Pythagorean trigonometric identity!',
    explanation: 'For any angle θ, sin²θ + cos²θ = 1. Here (1/2)² + (√3/2)² = 1/4 + 3/4 = 1.',
    difficulty: 1,
  },
  {
    id: 'q-s-math-2',
    subject: 'math',
    chapterId: 'ch-s-quadratics',
    grades: [10, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'If the discriminant D = b² − 4ac of a quadratic equation is zero (D = 0), what is the nature of its roots?',
    formula: 'D = b^2 - 4ac = 0',
    options: [
      'Two real and equal roots',
      'Two real and distinct roots',
      'No real roots',
      'Infinite roots',
    ],
    correctIndex: 0,
    hint: 'Plug D = 0 into x = (−b ± √D) / 2a.',
    explanation: 'When D = 0, √D = 0, yielding two real and equal roots: x = −b / 2a.',
    difficulty: 2,
  },
  {
    id: 'q-s-phy-1',
    subject: 'physics',
    chapterId: 'ch-s-optics',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Two resistors of 6 Ω and 6 Ω are connected in parallel. What is their equivalent resistance?',
    formula: '\\frac{1}{R_p} = \\frac{1}{6} + \\frac{1}{6}',
    options: ['3 Ω', '12 Ω', '6 Ω', '1.5 Ω'],
    correctIndex: 0,
    hint: 'For two identical resistors R in parallel, R_eq = R / 2.',
    explanation: '1/R_p = 1/6 + 1/6 = 2/6 = 1/3 ⇒ R_p = 3 Ω.',
    difficulty: 2,
  },
  {
    id: 'q-s-phy-2',
    subject: 'physics',
    chapterId: 'ch-s-optics',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which lens is used to correct myopia (short-sightedness)?',
    options: ['Concave lens', 'Convex lens', 'Plane glass', 'Cylindrical mirror'],
    correctIndex: 0,
    hint: 'Myopia focuses light in front of the retina, so we need a diverging lens.',
    explanation: 'A concave (diverging) lens of suitable power shifts the image back onto the retina.',
    difficulty: 2,
  },
  {
    id: 'q-s-chem-1',
    subject: 'chemistry',
    chapterId: 'ch-s-reactions',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'What is the chemical formula of Calcium Hydroxide (slaked lime)?',
    options: ['Ca(OH)₂', 'CaO', 'CaCO₃', 'CaOH'],
    correctIndex: 0,
    hint: 'Calcium ion is Ca²⁺ and hydroxide ion is OH⁻. Criss-cross their valencies!',
    explanation: 'Ca²⁺ + 2 OH⁻ forms Ca(OH)₂ (slaked lime), used in whitewashing.',
    difficulty: 2,
  },
  {
    id: 'q-s-chem-2',
    subject: 'chemistry',
    chapterId: 'ch-s-reactions',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'What is the pH of a neutral aqueous solution at 25 °C?',
    options: ['7', '0', '14', '5.5'],
    correctIndex: 0,
    hint: 'The pH scale runs from 0 (strongly acidic) to 14 (strongly basic).',
    explanation: 'Pure neutral water at 25 °C has [H⁺] = 10⁻⁷ M, giving pH = 7.',
    difficulty: 1,
  },
  {
    id: 'q-s-chem-3',
    subject: 'chemistry',
    chapterId: 'ch-s-reactions',
    grades: [10, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Which functional group is present in Ethanol (C₂H₅OH)?',
    formula: '\\text{CH}_3\\text{CH}_2\\text{OH}',
    options: ['Alcohol (−OH)', 'Aldehyde (−CHO)', 'Carboxylic acid (−COOH)', 'Ketone (>C=O)'],
    correctIndex: 0,
    hint: 'Look at the −OH group attached to the carbon chain.',
    explanation: 'The hydroxyl group (−OH) defines alcohols such as ethanol.',
    difficulty: 2,
  },
  {
    id: 'q-s-bio-1',
    subject: 'biology',
    chapterId: 'ch-s-genetics',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'What is the basic structural and functional filtration unit of the human kidney?',
    options: ['Nephron', 'Neuron', 'Alveolus', 'Villus'],
    correctIndex: 0,
    hint: 'Careful not to mix up brain cells with kidney tubules!',
    explanation: 'Each kidney contains about a million nephrons that filter blood to form urine.',
    difficulty: 2,
  },
  {
    id: 'q-s-bio-2',
    subject: 'biology',
    chapterId: 'ch-s-genetics',
    grades: [10, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'In Mendel’s monohybrid cross (Tt × Tt), what is the phenotypic ratio of Tall to Dwarf plants in the F₂ generation?',
    options: ['3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1', '1 : 1'],
    correctIndex: 0,
    hint: 'TT, Tt, and Tt all appear Tall; only tt appears Dwarf.',
    explanation: 'Phenotypic ratio is 3 Tall : 1 Dwarf (while genotypic ratio is 1 TT : 2 Tt : 1 tt).',
    difficulty: 2,
  },
  {
    id: 'q-s-eng-1',
    subject: 'english',
    chapterId: 'ch-s-rhetoric',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Convert to indirect speech: Riya said, "I am studying astrophysics."',
    options: [
      'Riya said that she was studying astrophysics.',
      'Riya said that she is studying astrophysics.',
      'Riya told that I was studying astrophysics.',
      'Riya said she had study astrophysics.',
    ],
    correctIndex: 0,
    hint: 'When the reporting verb is in past tense ("said"), present continuous shifts to past continuous.',
    explanation: '"I am studying" shifts to "she was studying" in indirect speech.',
    difficulty: 2,
  },
  {
    id: 'q-s-eng-2',
    subject: 'english',
    chapterId: 'ch-s-rhetoric',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'Identify the figure of speech in: "The silent stars watched over the sleeping valley."',
    options: ['Personification', 'Simile', 'Onomatopoeia', 'Oxymoron'],
    correctIndex: 0,
    hint: 'Stars are given a human action ("watched").',
    explanation: 'Giving human qualities ("watched") to non-human objects (stars) is Personification.',
    difficulty: 2,
  },
];

/**
 * Interactive Mini-Labs for Lab Deck Mode across all classes (1–12).
 * Every lab is open to try anytime—no paywalls or locks.
 */
export const LAB_PUZZLES: LabPuzzle[] = [
  // Chemistry Equation Balancers
  {
    id: 'lab-chem-water',
    kind: 'chem-balance',
    title: 'Rocket Fuel Synthesis',
    subtitle: 'Balance Hydrogen + Oxygen to form Water',
    grades: [7, 12],
    boards: ['cbse', 'icse', 'telangana'],
    terms: [
      { formula: 'H₂', name: 'Hydrogen', side: 'L', atoms: { H: 2 } },
      { formula: 'O₂', name: 'Oxygen', side: 'L', atoms: { O: 2 } },
      { formula: 'H₂O', name: 'Water', side: 'R', atoms: { H: 2, O: 1 } },
    ],
    solution: [2, 1, 2],
    hint: 'There are 2 Oxygen atoms on the left, so start by putting 2 in front of H₂O — then balance Hydrogen!',
    explanation: '2 H₂ + 1 O₂ → 2 H₂O gives 4 H and 2 O on both sides (Law of Conservation of Mass).',
  },
  {
    id: 'lab-chem-ammonia',
    kind: 'chem-balance',
    title: 'Haber Station Reactor',
    subtitle: 'Balance Nitrogen + Hydrogen to produce Ammonia',
    grades: [8, 12],
    boards: ['cbse', 'icse', 'telangana'],
    terms: [
      { formula: 'N₂', name: 'Nitrogen', side: 'L', atoms: { N: 2 } },
      { formula: 'H₂', name: 'Hydrogen', side: 'L', atoms: { H: 2 } },
      { formula: 'NH₃', name: 'Ammonia', side: 'R', atoms: { N: 1, H: 3 } },
    ],
    solution: [1, 3, 2],
    hint: 'Put 2 in front of NH₃ to balance the 2 Nitrogen atoms. Now how many H₂ give 6 H atoms?',
    explanation: '1 N₂ + 3 H₂ → 2 NH₃ balances 2 N atoms and 6 H atoms on both sides.',
  },
  {
    id: 'lab-chem-magnesium',
    kind: 'chem-balance',
    title: 'Starlight Ribbon Burn',
    subtitle: 'Balance Magnesium burning in Oxygen',
    grades: [7, 10],
    boards: ['cbse', 'icse', 'telangana'],
    terms: [
      { formula: 'Mg', name: 'Magnesium', side: 'L', atoms: { Mg: 1 } },
      { formula: 'O₂', name: 'Oxygen', side: 'L', atoms: { O: 2 } },
      { formula: 'MgO', name: 'Magnesium Oxide', side: 'R', atoms: { Mg: 1, O: 1 } },
    ],
    solution: [2, 1, 2],
    hint: 'O₂ has 2 Oxygen atoms, so set MgO to 2 first, then match Mg on the left.',
    explanation: '2 Mg + 1 O₂ → 2 MgO balances 2 Mg and 2 O atoms.',
  },

  // Physics Force Balance Labs
  {
    id: 'lab-phy-force-1',
    kind: 'physics-force',
    title: 'Cargo Thruster Balance',
    scenario: 'Adjust the Right Thruster so the cargo pod moves RIGHT with a net force of +7 N.',
    leftForce: 5,
    rightForce: 5,
    targetNet: 7,
    adjustableSide: 'right',
    grades: [6, 12],
    boards: ['cbse', 'icse', 'telangana'],
    hint: 'Net Force = Right − Left. Since Left is 5 N, Right needs to be 5 + 7 = 12 N!',
    explanation: '12 N Right − 5 N Left = 7 N Net Force to the Right.',
  },
  {
    id: 'lab-phy-force-2',
    kind: 'physics-force',
    title: 'Zero-G Equilibrium',
    scenario: 'Adjust the Left Thruster to bring the satellite to exact equilibrium (Net Force = 0 N).',
    leftForce: 4,
    rightForce: 14,
    targetNet: 0,
    adjustableSide: 'left',
    grades: [6, 12],
    boards: ['cbse', 'icse', 'telangana'],
    hint: 'Balanced forces mean Left Force equals Right Force.',
    explanation: '14 N Left and 14 N Right cancel out, giving 0 N net force (equilibrium).',
  },

  // Junior Indian Rupee Space Market Labs
  {
    id: 'lab-rupee-mango',
    kind: 'rupee-shop',
    title: 'Space Market Counter',
    itemName: 'Orbital Mango',
    itemEmoji: '🥭',
    targetRupees: 25,
    coins: [10, 5, 2, 1],
    grades: [1, 5],
    boards: ['cbse', 'icse', 'telangana'],
    hint: 'Try two ₹10 coins and one ₹5 coin (10 + 10 + 5 = 25)!',
  },
  {
    id: 'lab-rupee-telescope',
    kind: 'rupee-shop',
    title: 'Star Supply Counter',
    itemName: 'Mini Star Scope',
    itemEmoji: '🔭',
    targetRupees: 37,
    coins: [20, 10, 5, 2, 1],
    grades: [1, 6],
    boards: ['cbse', 'icse', 'telangana'],
    hint: 'Start with ₹20 + ₹10 = ₹30, then add ₹5 and ₹2!',
  },

  // English Word & Sentence Forge Labs
  {
    id: 'lab-eng-passive',
    kind: 'english-forge',
    title: 'Voice Transformer',
    instruction: 'Tap the tiles in order to rewrite in Passive Voice:',
    sourceSentence: 'Aryabhata calculated pi.',
    wordBank: ['Pi', 'was', 'calculated', 'by', 'Aryabhata.', 'is'],
    expectedTokens: ['Pi', 'was', 'calculated', 'by', 'Aryabhata.'],
    grades: [6, 12],
    boards: ['cbse', 'icse', 'telangana'],
    hint: 'Past tense active ("calculated") uses "was calculated" in passive voice.',
    explanation: 'Correct Passive Voice: "Pi was calculated by Aryabhata."',
  },
  {
    id: 'lab-eng-junior',
    kind: 'english-forge',
    title: 'Sentence Rocket Builder',
    instruction: 'Build a clean, grammatically correct sentence:',
    sourceSentence: 'Arrange the scrambled space log:',
    wordBank: ['The', 'bright', 'rocket', 'flies', 'to', 'Mars.', 'flying'],
    expectedTokens: ['The', 'bright', 'rocket', 'flies', 'to', 'Mars.'],
    grades: [1, 5],
    boards: ['cbse', 'icse', 'telangana'],
    hint: 'Start with "The bright rocket..." and use the present-tense verb "flies".',
    explanation: '"The bright rocket flies to Mars." uses the singular verb "flies" with "rocket".',
  },
];

/**
 * Fetches a fresh deck of questions for a given grade, board, and optional subject/chapter.
 * Combines curated questions with procedurally generated Math/Physics questions so players
 * never run out of fresh, verified problems.
 */
export function buildQuestionDeck(
  grade: Grade,
  board: BoardTrack,
  options?: { subject?: SubjectId; chapterId?: string; count?: number }
): QuizQuestion[] {
  const count = options?.count ?? 6;
  const targetSubject = options?.subject;
  const targetChapter = options?.chapterId;

  const matches = CURATED_QUESTIONS.filter((q) => {
    const inGrade = grade >= q.grades[0] && grade <= q.grades[1];
    const inBoard = board === 'combined' || q.boards.includes(board);
    const inSub = !targetSubject || q.subject === targetSubject;
    const inChap = !targetChapter || q.chapterId === targetChapter;
    return inGrade && inBoard && inSub && inChap;
  });

  // Fallback if a specific grade/chapter combo has few curated items: widen slightly within same subject
  const pool =
    matches.length >= 2
      ? [...matches]
      : CURATED_QUESTIONS.filter((q) => {
          const nearGrade = Math.abs(grade - q.grades[0]) <= 3 || Math.abs(grade - q.grades[1]) <= 3;
          const inSub = !targetSubject || q.subject === targetSubject;
          return nearGrade && inSub;
        });

  const deck: QuizQuestion[] = [];
  // Mix in fresh procedural questions for Math & Physics
  const procSubjects: SubjectId[] = targetSubject
    ? [targetSubject]
    : grade <= 5
      ? ['math']
      : ['math', 'physics'];

  procSubjects.forEach((sub, idx) => {
    const p1 = generateProceduralQuestion(grade, sub, idx);
    if (p1) deck.push(p1);
    if (targetSubject === 'math' || targetSubject === 'physics') {
      const p2 = generateProceduralQuestion(grade, sub, idx + 10);
      if (p2) deck.push(p2);
    }
  });

  // Shuffle curated pool and append
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  for (const item of shuffled) {
    if (deck.length >= count) break;
    deck.push(item);
  }

  // Top up with additional procedural questions if still below count
  let guard = 0;
  while (deck.length < count && guard < 10) {
    guard++;
    const p = generateProceduralQuestion(grade, targetSubject === 'physics' ? 'physics' : 'math', guard + 50);
    if (p) deck.push(p);
  }

  return deck.sort(() => Math.random() - 0.5).slice(0, count);
}
