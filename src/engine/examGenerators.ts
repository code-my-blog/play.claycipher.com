import type { QuizQuestion } from '../types/game';
import {
  EXAM_BANK_LABELS,
  boardsForExamBank,
  examBankForTrack,
  type ExamBankId,
} from './examBanks';
import {
  chapterIdForConcept,
  pickItem,
  poolKeyFor,
  rngFor,
  shuffleWithRng,
  type PoolQuery,
} from './questionPools';
import { stampQuestionTags } from './questionTags';

function optionsFrom(rng: () => number, correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors.filter((item) => item !== correct)]));
  while (unique.length < 4) unique.push(`${correct} (${unique.length})`);
  const mixed = shuffleWithRng(rng, unique.slice(0, 4));
  return { options: mixed, correctIndex: mixed.indexOf(correct) };
}

function examSerial(bank: ExamBankId, query: PoolQuery, index: number): number {
  return (
    (EXAM_BANK_IDS_INDEX[bank] + 1) * 1_000_000 +
    query.grade * 10_000 +
    (query.difficulty - 1) * 2_000 +
    index +
    1
  );
}

const EXAM_BANK_IDS_INDEX: Record<ExamBankId, number> = {
  eamcet: 0,
  jee: 1,
  iit: 2,
  neet: 3,
  sat: 4,
  act: 5,
  ap: 6,
  gcse: 7,
  'a-level': 8,
  psle: 9,
  'o-level': 10,
  gaokao: 11,
  'japan-common-test': 12,
};

function taggedExam(
  bank: ExamBankId,
  query: PoolQuery,
  index: number,
  fields: Omit<QuizQuestion, 'id' | 'subject' | 'grades' | 'boards' | 'difficulty' | 'conceptId'>
): QuizQuestion {
  return stampQuestionTags({
    id: `draft-${index}`,
    subject: query.subject,
    chapterId: fields.chapterId ?? query.chapterId ?? chapterIdForConcept(query.conceptId, query.grade, query.subject),
    conceptId: query.conceptId,
    grades: [query.grade, query.grade],
    boards: boardsForExamBank(bank),
    prompt: fields.prompt,
    formula: fields.formula,
    options: fields.options,
    correctIndex: fields.correctIndex,
    hint: fields.hint,
    explanation: fields.explanation,
    difficulty: query.difficulty,
  });
}

function moneyFor(bank: ExamBankId, amount: number): string {
  if (bank === 'sat' || bank === 'act' || bank === 'ap') return `$${amount}`;
  if (bank === 'gcse' || bank === 'a-level') return `£${amount}`;
  if (bank === 'psle' || bank === 'o-level') return `$${amount}`;
  if (bank === 'gaokao') return `${amount} yuan`;
  if (bank === 'japan-common-test') return `¥${amount}`;
  return `₹${amount}`;
}

function spelling(bank: ExamBankId, indian: string, american: string, british: string): string {
  if (bank === 'sat' || bank === 'act' || bank === 'ap') return american;
  if (bank === 'gcse' || bank === 'a-level' || bank === 'psle' || bank === 'o-level') return british;
  return indian;
}

function mathExam(bank: ExamBankId, query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const label = EXAM_BANK_LABELS[bank];
  const serial = examSerial(bank, query, index);
  const a = 2 + (index % 17) + query.difficulty * 3 + query.grade;
  const b = 3 + (Math.floor(index / 17) % 13) + query.difficulty;
  const c = 1 + (index % 9);
  if (query.grade <= 5 || query.conceptId === 'number-sense' || query.conceptId === 'fractions') {
    if (query.conceptId === 'fractions' || (query.grade >= 3 && index % 2 === 1)) {
      const den = 2 + (index % 8);
      const num = 1 + (index % Math.max(1, den - 1));
      const { options, correctIndex } = optionsFrom(rng, `${num}/${den}`, [`${num + 1}/${den}`, `${num}/${den + 1}`, `${den}/${num}`]);
      return taggedExam(bank, query, index, {
        prompt: `${label} item ${serial}: a practice strip is cut into ${den} equal parts and ${num} parts are shaded. Which fraction is shaded?`,
        formula: `${num}/${den}`,
        options,
        correctIndex,
        hint: `Count shaded parts over ${den}.`,
        explanation: `${num} shaded parts out of ${den} equal parts is ${num}/${den}.`,
      });
    }
    const ans = a + b;
    const { options, correctIndex } = optionsFrom(rng, `${ans}`, [`${ans + 1}`, `${ans - 1}`, `${a * b}`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: a drill set has ${a} ${spelling(bank, 'practice cards', 'practice cards', 'practice cards')} and adds ${b} more. How many cards are there now?`,
      formula: `${a} + ${b} = ?`,
      options,
      correctIndex,
      hint: `Add ${a} and ${b}.`,
      explanation: `${a} + ${b} = ${ans}.`,
    });
  }

  const kind = index % 5;
  if (kind === 0) {
    const ans = a * b;
    const { options, correctIndex } = optionsFrom(rng, `${ans}`, [`${ans + a}`, `${ans - b}`, `${a + b}`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: solve the product used in this ${label} drill. What is ${a} × ${b}?`,
      formula: `${a} \\times ${b} = ?`,
      options,
      correctIndex,
      hint: `Multiply ${a} by ${b}.`,
      explanation: `${a} × ${b} = ${ans}.`,
    });
  }
  if (kind === 1) {
    const ans = a + b + c;
    const { options, correctIndex } = optionsFrom(rng, `${ans}`, [`${ans + 2}`, `${a * b}`, `${ans - c}`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: three ${label} scores are ${a}, ${b}, and ${c}. What is their sum?`,
      formula: `${a} + ${b} + ${c} = ?`,
      options,
      correctIndex,
      hint: 'Add the three scores.',
      explanation: `${a} + ${b} + ${c} = ${ans}.`,
    });
  }
  if (kind === 2) {
    const root = 2 + (index % 11);
    const constant = root * root;
    const { options, correctIndex } = optionsFrom(rng, `${root}`, [`${root + 1}`, `${constant}`, `${root - 1}`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: a square side length x satisfies x² = ${constant}. Which positive value of x is correct?`,
      formula: `x^{2} = ${constant}`,
      options,
      correctIndex,
      hint: `Find the positive square root of ${constant}.`,
      explanation: `${root}² = ${constant}, so x = ${root}.`,
    });
  }
  if (kind === 3) {
    const first = a;
    const diff = 1 + (index % 6);
    const n = 4 + (index % 5);
    const ans = first + (n - 1) * diff;
    const { options, correctIndex } = optionsFrom(rng, `${ans}`, [`${ans + diff}`, `${first * n}`, `${ans - 1}`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: an arithmetic pattern starts at ${first} and increases by ${diff} each step. What is term ${n}?`,
      formula: `a_n = ${first} + (${n}-1)\\times ${diff}`,
      options,
      correctIndex,
      hint: 'Use the nth-term rule for an arithmetic pattern.',
      explanation: `Term ${n} is ${first} + (${n} − 1) × ${diff} = ${ans}.`,
    });
  }
  const fee = 20 + a * 5;
  const count = 2 + (index % 6);
  const total = fee * count;
  const { options, correctIndex } = optionsFrom(rng, moneyFor(bank, total), [
    moneyFor(bank, total + fee),
    moneyFor(bank, fee),
    moneyFor(bank, total - count),
  ]);
  return taggedExam(bank, query, index, {
    prompt: `${label} item ${serial}: one practice booklet costs ${moneyFor(bank, fee)}. What is the cost of ${count} booklets?`,
    formula: `${fee} \\times ${count} = ?`,
    options,
    correctIndex,
    hint: `Multiply the booklet price by ${count}.`,
    explanation: `${count} booklets cost ${moneyFor(bank, total)}.`,
  });
}

function scienceExam(bank: ExamBankId, query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const label = EXAM_BANK_LABELS[bank];
  const serial = examSerial(bank, query, index);
  const facts: Array<[string, string, string[], string, string]> = [
    [`${label} item ${serial}: which change of state turns liquid water into ice?`, 'Freezing', ['Melting', 'Boiling', 'Evaporation'], 'Ice forms when water loses heat.', 'Freezing turns liquid water into ice.'],
    [`${label} item ${serial}: plants make food in a process called:`, 'Photosynthesis', ['Respiration only', 'Digestion', 'Condensation'], 'Leaves use light, water, and carbon dioxide.', 'Photosynthesis is how plants make food.'],
    [`${label} item ${serial}: which organ pumps blood around the body?`, 'Heart', ['Lung only', 'Stomach', 'Kidney'], 'Feel a pulse to notice the heartbeat.', 'The heart pumps blood.'],
    [`${label} item ${serial}: the ${spelling(bank, 'colour', 'color', 'colour')} of a leaf is mainly due to:`, 'Chlorophyll', ['Oxygen', 'Nitrogen only', 'Salt'], 'Chlorophyll absorbs light for photosynthesis.', 'Chlorophyll gives leaves their green colour.'],
    [`${label} item ${serial}: which of these is a renewable source used in many ${label} science items?`, 'Sunlight', ['Coal only', 'Petrol only', 'Plastic waste'], 'Sunlight can be used again and again.', 'Sunlight is a renewable energy source.'],
  ];
  const [prompt, correct, distractors, hint, explanation] = facts[index % facts.length];
  const { options, correctIndex } = optionsFrom(rng, correct, distractors);
  return taggedExam(bank, query, index, { prompt, options, correctIndex, hint, explanation });
}

function physicsExam(bank: ExamBankId, query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const label = EXAM_BANK_LABELS[bank];
  const serial = examSerial(bank, query, index);
  const mass = 2 + (index % 8) + query.difficulty;
  const acc = 1 + (index % 5);
  const force = mass * acc;
  if (index % 3 === 0) {
    const { options, correctIndex } = optionsFrom(rng, `${force} N`, [`${mass + acc} N`, `${mass} N`, `${acc} N`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: a ${mass} kg cart accelerates at ${acc} m/s². What net force acts on the cart?`,
      formula: `F = ma = ${mass} \\times ${acc}`,
      options,
      correctIndex,
      hint: 'Use F = ma.',
      explanation: `F = ${mass} × ${acc} = ${force} N.`,
    });
  }
  if (index % 3 === 1) {
    const speed = 4 + (index % 9);
    const time = 2 + (index % 4);
    const distance = speed * time;
    const { options, correctIndex } = optionsFrom(rng, `${distance} m`, [`${speed + time} m`, `${speed} m`, `${distance + 1} m`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: a toy rover moves at ${speed} m/s for ${time} s. How far does it travel?`,
      formula: `d = vt = ${speed} \\times ${time}`,
      options,
      correctIndex,
      hint: 'Distance = speed × time.',
      explanation: `${speed} × ${time} = ${distance} m.`,
    });
  }
  const facts: Array<[string, string, string[], string, string]> = [
    [`${label} item ${serial}: the SI unit of electric current is the:`, 'Ampere', ['Volt', 'Ohm', 'Watt'], 'Current is measured in amperes.', 'The ampere is the SI unit of current.'],
    [`${label} item ${serial}: light reflecting from a plane mirror follows the law that angle of incidence equals:`, 'Angle of reflection', ['Angle of refraction only', '90 degrees always', 'Zero always'], 'The two angles are measured from the normal.', 'Angle of incidence equals angle of reflection.'],
  ];
  const [prompt, correct, distractors, hint, explanation] = facts[index % facts.length];
  const { options, correctIndex } = optionsFrom(rng, correct, distractors);
  return taggedExam(bank, query, index, { prompt, options, correctIndex, hint, explanation });
}

function chemistryExam(bank: ExamBankId, query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const label = EXAM_BANK_LABELS[bank];
  const serial = examSerial(bank, query, index);
  if (query.conceptId === 'organic-equations') {
    const carbons = 1 + (index % 6);
    const hydrogens = carbons * 2 + 2;
    const { options, correctIndex } = optionsFrom(rng, `C${carbons}H${hydrogens}`, [`C${carbons}H${carbons}`, `C${hydrogens}H${carbons}`, `CO${carbons}`]);
    return taggedExam(bank, query, index, {
      prompt: `${label} item ${serial}: an alkane has ${carbons} carbon atom${carbons === 1 ? '' : 's'}. Which formula matches the alkane general formula CₙH₂ₙ₊₂?`,
      formula: `C_{${carbons}}H_{${hydrogens}}`,
      options,
      correctIndex,
      hint: 'For an alkane, hydrogen count is 2n + 2.',
      explanation: `With n = ${carbons}, H = ${hydrogens}, so the formula is C${carbons}H${hydrogens}.`,
    });
  }
  const facts: Array<[string, string, string[], string, string]> = [
    [`${label} item ${serial}: the atomic number of an element is the number of:`, 'Protons', ['Neutrons only', 'Shells only', 'Ions only'], 'Atomic number counts protons in the nucleus.', 'Atomic number equals the number of protons.'],
    [`${label} item ${serial}: a solution with pH 2 is:`, 'Acidic', ['Neutral', 'Basic', 'A metal'], 'pH below 7 is acidic.', 'pH 2 is acidic.'],
    [`${label} item ${serial}: NaCl is the chemical formula for:`, 'Sodium chloride', ['Sodium carbonate', 'Calcium chloride', 'Nitric acid'], 'Na is sodium and Cl is chlorine.', 'NaCl is sodium chloride.'],
    [`${label} item ${serial}: balancing a chemical equation keeps the number of each type of:`, 'Atom', ['Colour', 'Name only', 'Beaker'], 'Atoms are rearranged, not created or destroyed.', 'A balanced equation has the same atoms on both sides.'],
  ];
  const [prompt, correct, distractors, hint, explanation] = facts[index % facts.length];
  const { options, correctIndex } = optionsFrom(rng, correct, distractors);
  return taggedExam(bank, query, index, { prompt, options, correctIndex, hint, explanation });
}

function biologyExam(bank: ExamBankId, query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const label = EXAM_BANK_LABELS[bank];
  const serial = examSerial(bank, query, index);
  const facts: Array<[string, string, string[], string, string]> = [
    [`${label} item ${serial}: the basic unit of life is the:`, 'Cell', ['Tissue only', 'Organ only', 'Rock'], 'All living organisms are made of cells.', 'The cell is the basic unit of life.'],
    [`${label} item ${serial}: photosynthesis mainly occurs in:`, 'Chloroplasts', ['Ribosomes only', 'Vacuoles only', 'Bones'], 'Chloroplasts contain chlorophyll.', 'Photosynthesis occurs in chloroplasts.'],
    [`${label} item ${serial}: DNA is found mainly in the:`, 'Nucleus', ['Cell wall only', 'Cytoplasm only in every case', 'Vacuole only'], 'The nucleus stores genetic material in eukaryotic cells.', 'DNA is mainly in the nucleus.'],
    [`${label} item ${serial}: the pigment that helps plants absorb light is:`, 'Chlorophyll', ['Haemoglobin', 'Melanin', 'Keratin'], 'Chlorophyll is green.', 'Chlorophyll absorbs light for photosynthesis.'],
    [`${label} item ${serial}: oxygen used in respiration is taken in mainly through the:`, 'Lungs or breathing organs', ['Bones only', 'Hair only', 'Nails only'], 'Breathing exchanges gases.', 'Breathing organs take in oxygen.'],
  ];
  const chosen = pickItem(rng, facts);
  const fact = facts[index % facts.length] ?? chosen;
  const { options, correctIndex } = optionsFrom(rng, fact[1], fact[2]);
  return taggedExam(bank, query, index, {
    prompt: fact[0],
    options,
    correctIndex,
    hint: fact[3],
    explanation: fact[4],
  });
}

function englishExam(bank: ExamBankId, query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const label = EXAM_BANK_LABELS[bank];
  const serial = examSerial(bank, query, index);
  const colourWord = spelling(bank, 'colour', 'color', 'colour');
  const facts: Array<[string, string, string[], string, string]> = [
    [`${label} item ${serial}: choose the verb in "The comet races past the moon."`, 'races', ['comet', 'moon', 'the'], 'A verb shows action.', 'Races is the verb.'],
    [`${label} item ${serial}: choose the opposite of "ancient":`, 'modern', ['old', 'aged', 'historic'], 'Ancient means very old.', 'Modern is the opposite of ancient.'],
    [`${label} item ${serial}: which sentence uses the ${colourWord} word correctly?`, `The ${colourWord} of the nebula is blue.`, [`The ${colourWord}s the nebula.`, `Nebula ${colourWord} the blue.`, `${colourWord} nebula the is.`], 'Colour/color is a naming word here.', `The ${colourWord} of the nebula is blue is a complete sentence.`],
    [`${label} item ${serial}: choose the synonym of "rapid":`, 'quick', ['slow', 'late', 'dull'], 'A synonym has a similar meaning.', 'Quick is a synonym of rapid.'],
    [`${label} item ${serial}: which word is a noun?`, 'planet', ['quickly', 'brightly', 'and'], 'A noun names a person, place, or thing.', 'Planet is a noun.'],
  ];
  const [prompt, correct, distractors, hint, explanation] = facts[index % facts.length];
  const { options, correctIndex } = optionsFrom(rng, correct, distractors);
  return taggedExam(bank, query, index, { prompt, options, correctIndex, hint, explanation });
}

export function generateExamQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  const bank = examBankForTrack(query.track);
  if (!bank) return null;
  const rng = rngFor(poolKeyFor({ ...query, track: bank }), index);
  if (query.subject === 'math') return mathExam(bank, query, index, rng);
  if (query.subject === 'science') return scienceExam(bank, query, index, rng);
  if (query.subject === 'physics') return physicsExam(bank, query, index, rng);
  if (query.subject === 'chemistry') return chemistryExam(bank, query, index, rng);
  if (query.subject === 'biology') return biologyExam(bank, query, index, rng);
  return englishExam(bank, query, index, rng);
}
