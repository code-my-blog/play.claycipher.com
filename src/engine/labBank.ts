import type { ChemLabPuzzle, Grade, LabPuzzle } from '../types/game';
import { LAB_PUZZLES } from './questionBank';

const BOARDS: LabPuzzle['boards'] = ['cbse', 'icse', 'telangana'];

function inGrade(lab: LabPuzzle, grade: Grade): boolean {
  return grade >= lab.grades[0] && grade <= lab.grades[1];
}

export function labsForGrade(grade: Grade): LabPuzzle[] {
  const labs: LabPuzzle[] = LAB_PUZZLES.filter((lab) => inGrade(lab, grade));
  const seen = new Set(labs.map((lab) => lab.id));

  if (grade <= 6) {
    for (let index = 0; index < 36; index += 1) {
      const price = 4 + (index % 18);
      const qty = 2 + (Math.floor(index / 18) % 6);
      const id = `labgen-rupee-${grade}-${index}`;
      if (seen.has(id)) continue;
      labs.push({
        id,
        kind: 'rupee-shop',
        title: `Moon Market ${index + 1}`,
        itemName: 'star badge',
        itemEmoji: '⭐',
        targetRupees: price * qty,
        coins: [1, 2, 5, 10],
        grades: [grade, grade],
        boards: BOARDS,
        hint: `Make exactly ₹${price * qty} using the coins.`,
      });
      seen.add(id);
    }
  }

  if (grade <= 5) {
    const nouns = ['rocket', 'comet', 'planet', 'rover', 'star', 'moon'];
    const verbs = ['flies', 'glows', 'spins', 'rolls', 'shines', 'moves'];
    for (let index = 0; index < 24; index += 1) {
      const noun = nouns[index % nouns.length];
      const verb = verbs[Math.floor(index / nouns.length) % verbs.length];
      const tokens = ['The', 'bright', noun, verb, 'past', 'Mars.'];
      const id = `labgen-sentence-${grade}-${index}`;
      labs.push({
        id,
        kind: 'english-forge',
        title: `Sentence Rocket ${index + 1}`,
        instruction: 'Build a clean, grammatically correct sentence:',
        sourceSentence: `Arrange the scrambled space log: The bright ${noun} ...`,
        wordBank: [...tokens, 'flying'],
        expectedTokens: tokens,
        grades: [grade, grade],
        boards: BOARDS,
        hint: `Start with "The bright ${noun}..."`,
        explanation: `"${tokens.join(' ')}" is the complete sentence.`,
      });
    }
  }

  if (grade >= 6) {
    for (let index = 0; index < 36; index += 1) {
      const left = 3 + (index % 9);
      const targetNet = 2 + (Math.floor(index / 9) % 10);
      const id = `labgen-force-${grade}-${index}`;
      labs.push({
        id,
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

  if (grade >= 7) {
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
    ];
    for (let index = 0; index < 18; index += 1) {
      const reaction = reactions[index % reactions.length];
      const id = `labgen-chem-${grade}-${index}`;
      labs.push({
        id,
        kind: 'chem-balance',
        title: `Balance Bench ${index + 1}`,
        subtitle: `${reaction.subtitle} · bench ${index + 1}`,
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
