import type { ChemLabPuzzle, Grade, LabPuzzle } from '../types/game';
import { LAB_PUZZLES } from './questionBank';
import { labContentKey } from './questionContent';

const BOARDS: LabPuzzle['boards'] = ['cbse', 'icse', 'telangana'];

const RUPEE_ITEMS: Array<[string, string]> = [
  ['star badge', '⭐'],
  ['moon cookie', '🍪'],
  ['comet sticker', '☄️'],
  ['rocket pencil', '✏️'],
  ['planet marble', '🪐'],
  ['rover pin', '📌'],
];

const SENTENCE_NOUNS = ['rocket', 'comet', 'planet', 'rover', 'star', 'moon', 'orbiter', 'capsule', 'meteor', 'satellite'];
const SENTENCE_VERBS = ['flies', 'glows', 'spins', 'rolls', 'shines', 'moves', 'drifts', 'rises'];
const SENTENCE_ADJECTIVES = ['bright', 'tiny', 'silver', 'swift'];

function inGrade(lab: LabPuzzle, grade: Grade): boolean {
  return grade >= lab.grades[0] && grade <= lab.grades[1];
}

const storedLabs = new Map<Grade, LabPuzzle[]>();

export function rememberStoredLabs(grade: Grade, labs: LabPuzzle[]): void {
  storedLabs.set(grade, labs);
}

export function clearStoredLabsForTests(): void {
  storedLabs.clear();
}

export function generatedLabsForGrade(grade: Grade): LabPuzzle[] {
  const labs: LabPuzzle[] = LAB_PUZZLES.filter((lab) => inGrade(lab, grade));
  const seenIds = new Set(labs.map((lab) => lab.id));
  const seenContent = new Set(labs.map((lab) => labContentKey(lab)));

  const push = (lab: LabPuzzle) => {
    const key = labContentKey(lab);
    if (seenIds.has(lab.id) || seenContent.has(key)) return;
    labs.push(lab);
    seenIds.add(lab.id);
    seenContent.add(key);
  };

  if (grade <= 6) {
    for (let index = 0; index < 180; index += 1) {
      const [itemName, itemEmoji] = RUPEE_ITEMS[index % RUPEE_ITEMS.length];
      const price = 3 + (index % 22);
      const qty = 1 + (Math.floor(index / 22) % 8);
      push({
        id: `labgen-rupee-${grade}-${index}`,
        kind: 'rupee-shop',
        title: `Moon Market ${index + 1}`,
        itemName,
        itemEmoji,
        targetRupees: price * qty,
        coins: [1, 2, 5, 10],
        grades: [grade, grade],
        boards: BOARDS,
        hint: `Make exactly ₹${price * qty} using the coins.`,
      });
    }
  }

  if (grade <= 5) {
    for (let index = 0; index < 160; index += 1) {
      const noun = SENTENCE_NOUNS[index % SENTENCE_NOUNS.length];
      const verb = SENTENCE_VERBS[Math.floor(index / SENTENCE_NOUNS.length) % SENTENCE_VERBS.length];
      const adjective = SENTENCE_ADJECTIVES[Math.floor(index / (SENTENCE_NOUNS.length * SENTENCE_VERBS.length)) % SENTENCE_ADJECTIVES.length];
      const tokens = ['The', adjective, noun, verb, 'past', 'Mars.'];
      push({
        id: `labgen-sentence-${grade}-${index}`,
        kind: 'english-forge',
        title: `Sentence Rocket ${index + 1}`,
        instruction: 'Build a clean, grammatically correct sentence:',
        sourceSentence: `Arrange the scrambled space log: The ${adjective} ${noun} ...`,
        wordBank: [...tokens, 'flying'],
        expectedTokens: tokens,
        grades: [grade, grade],
        boards: BOARDS,
        hint: `Start with "The ${adjective} ${noun}..."`,
        explanation: `"${tokens.join(' ')}" is the complete sentence.`,
      });
    }
  }

  if (grade >= 6) {
    for (let index = 0; index < 180; index += 1) {
      const left = 2 + (index % 11);
      const targetNet = 1 + (Math.floor(index / 11) % 12);
      if (left + targetNet > 24) continue;
      push({
        id: `labgen-force-${grade}-${index}`,
        kind: 'physics-force',
        title: `Force Bench ${index + 1}`,
        scenario: `The left thruster is fixed at ${left} N. Adjust the right thruster so the net force is ${targetNet} N to the right.`,
        leftForce: left,
        rightForce: left,
        targetNet,
        adjustableSide: 'right',
        grades: [grade, grade],
        boards: BOARDS,
        hint: `Right force needs to be ${left} + ${targetNet} = ${left + targetNet} N.`,
        explanation: `${left + targetNet} N right − ${left} N left = ${targetNet} N to the right.`,
      });
    }
  }

  if (grade >= 6) {
    const reactions: Array<Pick<ChemLabPuzzle, 'subtitle' | 'terms' | 'solution' | 'hint' | 'explanation'>> = [
      {
        subtitle: 'Balance Hydrogen + Oxygen to form Water',
        terms: [
          { formula: 'H₂', name: 'Hydrogen', side: 'L', atoms: { H: 2 } },
          { formula: 'O₂', name: 'Oxygen', side: 'L', atoms: { O: 2 } },
          { formula: 'H₂O', name: 'Water', side: 'R', atoms: { H: 2, O: 1 } },
        ],
        solution: [2, 1, 2],
        hint: 'Put 2 in front of H₂ and 2 in front of H₂O.',
        explanation: '2 H₂ + 1 O₂ → 2 H₂O balances hydrogen and oxygen.',
      },
      {
        subtitle: 'Balance Nitrogen + Hydrogen to form Ammonia',
        terms: [
          { formula: 'N₂', name: 'Nitrogen', side: 'L', atoms: { N: 2 } },
          { formula: 'H₂', name: 'Hydrogen', side: 'L', atoms: { H: 2 } },
          { formula: 'NH₃', name: 'Ammonia', side: 'R', atoms: { N: 1, H: 3 } },
        ],
        solution: [1, 3, 2],
        hint: 'Put 2 in front of NH₃, then balance hydrogen.',
        explanation: '1 N₂ + 3 H₂ → 2 NH₃ balances nitrogen and hydrogen.',
      },
      {
        subtitle: 'Balance Magnesium + Oxygen to form Magnesium oxide',
        terms: [
          { formula: 'Mg', name: 'Magnesium', side: 'L', atoms: { Mg: 1 } },
          { formula: 'O₂', name: 'Oxygen', side: 'L', atoms: { O: 2 } },
          { formula: 'MgO', name: 'Magnesium oxide', side: 'R', atoms: { Mg: 1, O: 1 } },
        ],
        solution: [2, 1, 2],
        hint: 'Put 2 in front of Mg and 2 in front of MgO.',
        explanation: '2 Mg + 1 O₂ → 2 MgO balances magnesium and oxygen.',
      },
    ];
    for (let index = 0; index < 90; index += 1) {
      const reaction = reactions[index % reactions.length];
      const batch = Math.floor(index / reactions.length) + 1;
      push({
        id: `labgen-chem-${grade}-${index}`,
        kind: 'chem-balance',
        title: `Balance Bench ${index + 1}`,
        subtitle: `${reaction.subtitle} · Class ${grade} tray ${batch}`,
        grades: [grade, grade],
        boards: BOARDS,
        terms: reaction.terms,
        solution: reaction.solution,
        hint: reaction.hint,
        explanation: reaction.explanation,
      });
    }
  }

  return labs;
}

/** Stored Neon labs when the bank is configured; otherwise the local generator. */
export function labsForGrade(grade: Grade): LabPuzzle[] {
  const stored = storedLabs.get(grade);
  if (stored && stored.length > 0) return stored;
  return generatedLabsForGrade(grade);
}
