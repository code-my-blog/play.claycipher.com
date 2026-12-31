import type { CurriculumTrackId, DifficultyId, Grade, QuizQuestion, SubjectId } from '../types/game';
import { isIndianTrack } from './curriculumSelection';
import {
  chapterIdForConcept,
  clampDifficulty,
  defaultConceptId,
  pickItem,
  poolKeyFor,
  randInt,
  rngFor,
  shuffleWithRng,
  type PoolQuery,
} from './questionPools';
import { setPoolQuestionFactory, takeUnseenFromPool } from './sharedQuestionPool';
import { currentKidQuestionState } from './readyPool';
import { generateInternationalQuestion } from './trackGenerators';

function optionsFrom(rng: () => number, correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors.filter((item) => item !== correct)]));
  while (unique.length < 4) unique.push(`${correct} (${unique.length})`);
  const mixed = shuffleWithRng(rng, unique.slice(0, 4));
  return { options: mixed, correctIndex: mixed.indexOf(correct) };
}

function baseQuestion(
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

function mathQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const grade = query.grade;
  const difficulty = query.difficulty;
  if (grade <= 2) {
    const a = 3 + (index % 16) + (difficulty - 1) * 4;
    const b = 2 + (Math.floor(index / 16) % 14) + difficulty;
    if (index % 2 === 0 || difficulty === 1) {
      const ans = a + b;
      const { options, correctIndex } = optionsFrom(rng, `${ans}`, [`${ans + 2}`, `${Math.max(0, ans - 1)}`, `${ans + 10}`]);
      return baseQuestion(query, index, {
        prompt: `AstroBubby collects ${a} star shells and finds ${b} more. How many star shells in total?`,
        formula: `${a} + ${b} = ?`,
        options,
        correctIndex,
        hint: `Start at ${a} and count forward ${b} steps.`,
        explanation: `${a} + ${b} = ${ans}.`,
      });
    }
    const total = a + b;
    const { options, correctIndex } = optionsFrom(rng, `${a}`, [`${a + 1}`, `${Math.max(0, a - 2)}`, `${total}`]);
    return baseQuestion(query, index, {
      prompt: `AstroBubby has ${total} moon stamps and gives away ${b}. How many remain?`,
      formula: `${total} - ${b} = ?`,
      options,
      correctIndex,
      hint: `Take away ${b} from ${total}.`,
      explanation: `${total} − ${b} = ${a}.`,
    });
  }

  if (grade <= 5) {
    const variant = query.conceptId === 'fractions' ? 1 + (index % 2) : index % 3;
    if (variant === 0) {
      const price = 10 + (index % 30) + difficulty * 2;
      const qty = 2 + (Math.floor(index / 30) % 7);
      const total = price * qty;
      const { options, correctIndex } = optionsFrom(rng, `₹${total}`, [`₹${total + price}`, `₹${Math.max(10, total - price)}`, `₹${price + qty}`]);
      return baseQuestion(query, index, {
        prompt: `One space notebook costs ₹${price}. What is the total cost of ${qty} notebooks?`,
        formula: `₹${price} \\times ${qty} = ?`,
        options,
        correctIndex,
        hint: `Multiply ₹${price} by ${qty}.`,
        explanation: `${price} × ${qty} = ₹${total}.`,
      });
    }
    if (variant === 1) {
      const side = 3 + (index % 16) + difficulty;
      const perim = side * 4;
      const area = side * side;
      const askArea = difficulty >= 3 || index % 2 === 1;
      const { options, correctIndex } = optionsFrom(
        rng,
        askArea ? `${area} cm²` : `${perim} cm`,
        askArea ? [`${perim} cm²`, `${side * 2} cm²`, `${area + side} cm²`] : [`${area} cm`, `${side * 2} cm`, `${perim + 4} cm`]
      );
      return baseQuestion(query, index, {
        prompt: askArea
          ? `A square solar tile has side length ${side} cm. Find its area.`
          : `A square solar tile has side length ${side} cm. Find its perimeter.`,
        formula: askArea ? `\\text{Area} = ${side} \\times ${side}` : `\\text{Perimeter} = 4 \\times ${side}\\text{ cm}`,
        options,
        correctIndex,
        hint: askArea ? 'Area of a square = side × side.' : 'A square has 4 equal sides: Perimeter = 4 × side.',
        explanation: askArea ? `Area = ${side} × ${side} = ${area} cm².` : `Perimeter = 4 × ${side} cm = ${perim} cm.`,
      });
    }
    const km = 2 + (index % 18);
    const m = km * 1000;
    const { options, correctIndex } = optionsFrom(rng, `${m.toLocaleString('en-IN')} m`, [
      `${km * 100} m`,
      `${km * 10} m`,
      `${(km * 10000).toLocaleString('en-IN')} m`,
    ]);
    return baseQuestion(query, index, {
      prompt: `Convert ${km} km into metres.`,
      formula: `1\\text{ km} = 1000\\text{ m}`,
      options,
      correctIndex,
      hint: 'Multiply kilometres by 1,000 to get metres.',
      explanation: `${km} km = ${km} × 1000 m = ${m.toLocaleString('en-IN')} m.`,
    });
  }

  if (grade <= 8) {
    if (difficulty === 1 || index % 2 === 0) {
      const a = 2 + (index % 8);
      const x = 2 + (Math.floor(index / 8) % 12);
      const b = 3 + (index % 11) + difficulty;
      const c = a * x + b;
      const { options, correctIndex } = optionsFrom(rng, `x = ${x}`, [`x = ${x + 2}`, `x = ${Math.max(1, x - 1)}`, `x = ${x + a}`]);
      return baseQuestion(query, index, {
        prompt: 'Solve for x:',
        formula: `${a}x + ${b} = ${c}`,
        options,
        correctIndex,
        hint: `Subtract ${b} from both sides first, then divide by ${a}.`,
        explanation: `${a}x = ${c} − ${b} = ${c - b}, so x = ${c - b} / ${a} = ${x}.`,
      });
    }
    const cp = (2 + (index % 12)) * 100;
    const pct = [10, 15, 20, 25][index % 4];
    const sp = cp + (cp * pct) / 100;
    const { options, correctIndex } = optionsFrom(rng, `₹${sp}`, [`₹${cp - (cp * pct) / 100}`, `₹${cp + pct}`, `₹${sp + 50}`]);
    return baseQuestion(query, index, {
      prompt: `A telescope kit bought for ₹${cp} is sold at a ${pct}% profit. Find the selling price (SP).`,
      formula: `\\text{SP} = \\text{CP} + \\frac{${pct}}{100} \\times \\text{CP}`,
      options,
      correctIndex,
      hint: `Find ${pct}% of ₹${cp} and add it to ₹${cp}.`,
      explanation: `Profit = ${pct}% of ₹${cp} = ₹${(cp * pct) / 100}. So SP = ₹${cp} + ₹${(cp * pct) / 100} = ₹${sp}.`,
    });
  }

  if (grade <= 10) {
    if (index % 2 === 0 || difficulty === 1) {
      const r1 = 1 + (index % 7);
      const r2 = r1 + 1 + (Math.floor(index / 7) % 6);
      const sum = r1 + r2;
      const product = r1 * r2;
      const { options, correctIndex } = optionsFrom(rng, `x = ${r1}, ${r2}`, [`x = -${r1}, -${r2}`, `x = 1, ${product}`, `x = ${r1}, -${r2}`]);
      return baseQuestion(query, index, {
        prompt: 'Find the roots of the quadratic equation:',
        formula: `x^2 - ${sum}x + ${product} = 0`,
        options,
        correctIndex,
        hint: `Find two numbers whose sum is ${sum} and product is ${product}.`,
        explanation: `Factorise: (x − ${r1})(x − ${r2}) = 0 ⇒ x = ${r1} or x = ${r2}.`,
      });
    }
    const a = 2 + (index % 9);
    const d = 2 + (Math.floor(index / 9) % 6);
    const n = 5 + (index % 10);
    const an = a + (n - 1) * d;
    const { options, correctIndex } = optionsFrom(rng, `${an}`, [`${a + n * d}`, `${an - d}`, `${a + (n - 1) + d}`]);
    return baseQuestion(query, index, {
      prompt: `In an Arithmetic Progression (AP) with first term a = ${a} and common difference d = ${d}, find the ${n}th term.`,
      formula: `a_n = a + (n - 1)d`,
      options,
      correctIndex,
      hint: `Substitute a = ${a}, d = ${d}, n = ${n} into a_n = a + (n − 1)d.`,
      explanation: `a_${n} = ${a} + (${n} − 1)×${d} = ${a} + ${(n - 1) * d} = ${an}.`,
    });
  }

  const coeff = 2 + (index % 7);
  const power = 2 + (Math.floor(index / 7) % 5);
  const xVal = 1 + (index % 4);
  const derivCoeff = coeff * power;
  const derivPow = power - 1;
  const val = derivCoeff * xVal ** derivPow;
  const { options, correctIndex } = optionsFrom(rng, `${val}`, [`${coeff * xVal ** power}`, `${derivCoeff * xVal ** power}`, `${val + coeff}`]);
  return baseQuestion(query, index, {
    prompt: `Evaluate the derivative of f(x) at x = ${xVal}:`,
    formula: `f(x) = ${coeff}x^{${power}}, \\quad f'(${xVal}) = ?`,
    options,
    correctIndex,
    hint: 'Use the power rule: d/dx (axⁿ) = a·n·xⁿ⁻¹.',
    explanation: `f'(x) = ${derivCoeff}x^${derivPow}. At x = ${xVal}, f'(${xVal}) = ${derivCoeff} × ${xVal ** derivPow} = ${val}.`,
  });
}

function physicsQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const grade = query.grade;
  if (grade <= 8) {
    const fRight = 10 + (index % 18) + query.difficulty;
    const fLeft = 2 + (Math.floor(index / 18) % Math.max(1, fRight - 3));
    const net = fRight - fLeft;
    const { options, correctIndex } = optionsFrom(rng, `${net} N Right`, [`${fRight + fLeft} N Right`, `${net} N Left`, `${fRight} N Left`]);
    return baseQuestion(query, index, {
      prompt: `Two horizontal forces act on a rover crate: ${fRight} N to the Right and ${fLeft} N to the Left. Find the net force.`,
      formula: `F_{\\text{net}} = ${fRight}\\text{ N} - ${fLeft}\\text{ N}`,
      options,
      correctIndex,
      hint: 'Opposite forces subtract, and the net force points along the larger force.',
      explanation: `Since ${fRight} N > ${fLeft} N, F_net = ${fRight} − ${fLeft} = ${net} N towards the Right.`,
    });
  }
  if (grade <= 10) {
    if (index % 2 === 0) {
      const iCurr = 2 + (index % 8);
      const res = 3 + (Math.floor(index / 8) % 12);
      const volt = iCurr * res;
      const { options, correctIndex } = optionsFrom(rng, `${volt} V`, [`${iCurr + res} V`, `${volt + res} V`, `${Math.max(1, volt - iCurr)} V`]);
      return baseQuestion(query, index, {
        prompt: `A current of ${iCurr} A flows through a resistor of ${res} Ω. Calculate the potential difference across it.`,
        formula: `V = I \\times R`,
        options,
        correctIndex,
        hint: 'Apply Ohm’s Law: V = I × R.',
        explanation: `V = ${iCurr} A × ${res} Ω = ${volt} V.`,
      });
    }
    const f = 6 + (index % 20);
    const r = 2 * f;
    const { options, correctIndex } = optionsFrom(rng, `${r} cm`, [`${Math.max(1, Math.floor(f / 2))} cm`, `${f} cm`, `${r + 10} cm`]);
    return baseQuestion(query, index, {
      prompt: `A concave mirror has a focal length of ${f} cm. What is its radius of curvature R?`,
      formula: `R = 2f`,
      options,
      correctIndex,
      hint: 'For spherical mirrors of small aperture, radius of curvature is twice the focal length.',
      explanation: `R = 2 × ${f} cm = ${r} cm.`,
    });
  }
  const u = 2 + (index % 12);
  const a = 2 + (Math.floor(index / 12) % 6);
  const t = 3 + (index % 7);
  const v = u + a * t;
  const { options, correctIndex } = optionsFrom(rng, `${v} m/s`, [`${u + a + t} m/s`, `${a * t} m/s`, `${v + a} m/s`]);
  return baseQuestion(query, index, {
    prompt: `A rocket sled starts with velocity u = ${u} m/s and accelerates uniformly at a = ${a} m/s² for t = ${t} s. Find its final velocity v.`,
    formula: `v = u + at`,
    options,
    correctIndex,
    hint: 'Use the first equation of kinematics: v = u + at.',
    explanation: `v = ${u} + (${a} × ${t}) = ${u} + ${a * t} = ${v} m/s.`,
  });
}

const SCIENCE_FACTS: Array<[string, string, string[], string, string]> = [
  ['Which animal lives in water?', 'Fish', ['Crow', 'Cow', 'Cat'], 'It has fins and gills.', 'Fish live in water and breathe through gills.'],
  ['We get wool mainly from:', 'Sheep', ['Hens', 'Cows for milk only', 'Frogs'], 'A farm animal with a thick coat.', 'Sheep give us wool.'],
  ['Ice is water in which state?', 'Solid', ['Liquid', 'Gas', 'Plasma'], 'It keeps its shape.', 'Ice is the solid state of water.'],
  ['Which of these can float on water?', 'A dry leaf', ['An iron nail', 'A stone', 'A metal spoon'], 'Light objects often float.', 'A dry leaf is light and can float.'],
  ['Which part of a plant absorbs water?', 'Roots', ['Flowers', 'Fruits', 'Petals'], 'This part grows underground.', 'Roots absorb water and minerals.'],
  ['The Sun is a source of:', 'Light and heat', ['Only sound', 'Only soil', 'Only wind'], 'We feel warmth in sunlight.', 'The Sun gives light and heat.'],
  ['A habitat is:', 'A living thing’s natural home', ['A type of cloud', 'A measuring cup', 'A kind of metal'], 'Where it lives and finds food.', 'A habitat is the natural home of an organism.'],
  ['Which gas do plants take in for photosynthesis?', 'Carbon dioxide', ['Helium', 'Hydrogen only', 'Neon'], 'It comes from the air.', 'Plants take in carbon dioxide to make food.'],
  ['Rain, snow, and hail are forms of:', 'Precipitation', ['Evaporation', 'Filtration', 'Condensation only'], 'Water falling from clouds.', 'Precipitation is water falling from clouds.'],
  ['Which planet is called the Red Planet?', 'Mars', ['Venus', 'Jupiter', 'Mercury'], 'Its soil looks rusty.', 'Mars is called the Red Planet.'],
  ['The Earth takes about how long to spin once?', '24 hours', ['12 hours', '7 days', '365 days'], 'One day and night.', 'Earth rotates once in about 24 hours.'],
  ['Bees collect nectar from:', 'Flowers', ['Rocks', 'Clouds', 'Dry sand'], 'They visit blossoms.', 'Bees collect nectar from flowers.'],
];

function scienceQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (index % 3 === 0) {
    const leaves = 4 + (index % 20);
    const extra = 2 + (Math.floor(index / 20) % 9);
    const total = leaves + extra;
    const { options, correctIndex } = optionsFrom(rng, `${total}`, [`${leaves}`, `${extra}`, `${total + 3}`]);
    return baseQuestion(query, index, {
      prompt: `A plant has ${leaves} leaves. ${extra} new leaves grow. How many leaves are there now?`,
      options,
      correctIndex,
      hint: `Add ${extra} to ${leaves}.`,
      explanation: `${leaves} + ${extra} = ${total} leaves.`,
    });
  }
  const fact = SCIENCE_FACTS[index % SCIENCE_FACTS.length];
  const [prompt, correct, distractors, hint, explanation] = fact;
  const taggedPrompt = query.difficulty === 1 ? prompt : `${prompt} (Class ${query.grade} check ${Math.floor(index / SCIENCE_FACTS.length) + 1})`;
  const { options, correctIndex } = optionsFrom(rng, correct, distractors);
  return baseQuestion(query, index, { prompt: taggedPrompt, options, correctIndex, hint, explanation });
}

const CHEM_SYMBOLS: Array<[string, string, number]> = [
  ['Hydrogen', 'H', 1],
  ['Helium', 'He', 2],
  ['Lithium', 'Li', 3],
  ['Carbon', 'C', 6],
  ['Nitrogen', 'N', 7],
  ['Oxygen', 'O', 8],
  ['Sodium', 'Na', 11],
  ['Magnesium', 'Mg', 12],
  ['Aluminium', 'Al', 13],
  ['Silicon', 'Si', 14],
  ['Phosphorus', 'P', 15],
  ['Sulphur', 'S', 16],
  ['Chlorine', 'Cl', 17],
  ['Potassium', 'K', 19],
  ['Calcium', 'Ca', 20],
  ['Iron', 'Fe', 26],
  ['Copper', 'Cu', 29],
  ['Silver', 'Ag', 47],
  ['Gold', 'Au', 79],
];

const ORGANIC_FACTS: Array<[string, string, string[], string, string]> = [
  ['Ethene belongs to the homologous series of:', 'Alkenes', ['Alkanes', 'Alkynes', 'Alcohols'], 'It has a C=C double bond.', 'Ethene is an alkene.'],
  ['The functional group of alcohols is:', '–OH', ['–COOH', '–CHO', '–NH₂'], 'Look for the hydroxyl group.', 'Alcohols contain the –OH functional group.'],
  ['Ethanol is commonly found in:', 'Alcoholic drinks and solvents', ['Only table salt', 'Only limestone', 'Only oxygen gas'], 'C₂H₅OH.', 'Ethanol is used as a solvent and in drinks.'],
  ['A hydrocarbon with only single bonds is an:', 'Alkane', ['Alkene', 'Alkyne', 'Alcohol'], 'Saturated hydrocarbon.', 'Alkanes have only single carbon–carbon bonds.'],
  ['The first member of the alkyne series is:', 'Ethyne', ['Methane', 'Ethene', 'Ethanol'], 'It has a C≡C triple bond.', 'Ethyne (acetylene) is the first alkyne.'],
];

function chemistryQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (query.conceptId === 'organic-equations') {
    const fact = ORGANIC_FACTS[index % ORGANIC_FACTS.length];
    const carbons = 2 + (index % 6);
    if (index % 2 === 1) {
      const { options, correctIndex } = optionsFrom(rng, `C${carbons}H${2 * carbons + 2}`, [
        `C${carbons}H${2 * carbons}`,
        `C${carbons}H${2 * carbons - 2}`,
        `C${carbons}H${carbons}`,
      ]);
      return baseQuestion(query, index, {
        prompt: `What is the molecular formula of the alkane with ${carbons} carbon atoms?`,
        formula: `C_nH_{2n+2}`,
        options,
        correctIndex,
        hint: 'Alkanes follow CₙH₂ₙ₊₂.',
        explanation: `For n = ${carbons}, the alkane formula is C${carbons}H${2 * carbons + 2}.`,
      });
    }
    const [prompt, correct, distractors, hint, explanation] = fact;
    const { options, correctIndex } = optionsFrom(rng, correct, distractors);
    return baseQuestion(query, index, {
      prompt: `${prompt} (set ${Math.floor(index / ORGANIC_FACTS.length) + 1})`,
      options,
      correctIndex,
      hint,
      explanation,
    });
  }
  const item = CHEM_SYMBOLS[index % CHEM_SYMBOLS.length];
  const [name, symbol, atomic] = item;
  if (query.difficulty >= 2 && index % 2 === 1) {
    const { options, correctIndex } = optionsFrom(rng, `${atomic}`, [`${atomic + 1}`, `${Math.max(1, atomic - 1)}`, `${atomic + 2}`]);
    return baseQuestion(query, index, {
      prompt: `What is the atomic number of ${name}?`,
      options,
      correctIndex,
      hint: 'Atomic number equals the number of protons.',
      explanation: `${name} has atomic number ${atomic}.`,
    });
  }
  const wrong = CHEM_SYMBOLS.filter((entry) => entry[1] !== symbol).map((entry) => entry[1]);
  const { options, correctIndex } = optionsFrom(rng, symbol, [wrong[index % wrong.length], wrong[(index + 3) % wrong.length], wrong[(index + 7) % wrong.length]]);
  return baseQuestion(query, index, {
    prompt: `What is the chemical symbol for ${name}?`,
    options,
    correctIndex,
    hint: 'Use the standard periodic-table symbol.',
    explanation: `${name} has the symbol ${symbol}.`,
  });
}

const BIO_FACTS: Array<[string, string, string[], string, string]> = [
  ['Which organ pumps blood?', 'Heart', ['Lungs', 'Kidney', 'Liver'], 'It beats throughout life.', 'The heart pumps blood.'],
  ['Green plants prepare food by:', 'Photosynthesis', ['Respiration only', 'Transpiration only', 'Digestion'], 'They use sunlight, water, and CO₂.', 'Photosynthesis makes glucose in green plants.'],
  ['The basic unit of life is the:', 'Cell', ['Tissue', 'Organ', 'Organism'], 'All living things are made of these.', 'The cell is the basic unit of life.'],
  ['Which gas do we breathe out in larger amounts than we breathe in?', 'Carbon dioxide', ['Oxygen', 'Nitrogen', 'Hydrogen'], 'It is a product of respiration.', 'We exhale more carbon dioxide than we inhale.'],
  ['The control centre of a cell is the:', 'Nucleus', ['Vacuole', 'Cell wall', 'Ribosome'], 'It holds genetic material.', 'The nucleus controls cell activities.'],
  ['Photosynthesis mainly occurs in:', 'Chloroplasts', ['Mitochondria', 'Vacuoles', 'Ribosomes'], 'Green plastids.', 'Chloroplasts carry out photosynthesis.'],
  ['Which blood cells help fight infection?', 'White blood cells', ['Red blood cells', 'Platelets', 'Plasma'], 'They are part of immunity.', 'White blood cells help fight germs.'],
  ['Xylem in plants mainly transports:', 'Water and minerals', ['Food only', 'Oxygen only', 'Seeds'], 'From roots upward.', 'Xylem carries water and minerals.'],
  ['The energy currency of the cell is:', 'ATP', ['DNA', 'Chlorophyll', 'Starch only'], 'Adenosine triphosphate.', 'ATP stores energy for cell work.'],
  ['DNA stands for:', 'Deoxyribonucleic acid', ['Diribonucleic acid', 'Dual nuclear acid', 'Dynamic nucleotide array'], 'The molecule of heredity.', 'DNA is deoxyribonucleic acid.'],
];

function biologyQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (index % 4 === 0) {
    const chambers = 4;
    const beats = 60 + (index % 40);
    const { options, correctIndex } = optionsFrom(rng, `${beats}`, [`${beats + 10}`, `${chambers}`, `${Math.max(20, beats - 15)}`]);
    return baseQuestion(query, index, {
      prompt: `A healthy resting heart beats about ${beats} times in one minute. How many beats is that?`,
      options,
      correctIndex,
      hint: 'Read the number of beats given in the question.',
      explanation: `The heart beats ${beats} times in one minute.`,
    });
  }
  const fact = BIO_FACTS[index % BIO_FACTS.length];
  const [prompt, correct, distractors, hint, explanation] = fact;
  const { options, correctIndex } = optionsFrom(rng, correct, distractors);
  return baseQuestion(query, index, {
    prompt: query.difficulty === 1 ? prompt : `${prompt} [${query.grade}-${Math.floor(index / BIO_FACTS.length) + 1}]`,
    options,
    correctIndex,
    hint,
    explanation,
  });
}

const JUNIOR_OPPOSITES: Array<[string, string, string[]]> = [
  ['happy', 'sad', ['glad', 'joyful', 'merry']],
  ['big', 'small', ['large', 'huge', 'giant']],
  ['day', 'night', ['noon', 'morning', 'dawn']],
  ['fast', 'slow', ['quick', 'rapid', 'swift']],
  ['hot', 'cold', ['warm', 'heat', 'sunny']],
  ['up', 'down', ['over', 'above', 'high']],
  ['open', 'close', ['shut-in only', 'start', 'begin']],
  ['early', 'late', ['soon', 'first', 'quick']],
  ['light', 'dark', ['bright', 'pale', 'clear']],
  ['full', 'empty', ['filled', 'packed', 'loaded']],
];

const SENIOR_SYNONYMS: Array<[string, string, string[]]> = [
  ['brave', 'courageous', ['afraid', 'timid', 'weak']],
  ['ancient', 'old', ['modern', 'new', 'fresh']],
  ['assist', 'help', ['hinder', 'stop', 'block']],
  ['silent', 'quiet', ['noisy', 'loud', 'rowdy']],
  ['rapid', 'quick', ['slow', 'late', 'dull']],
  ['scarce', 'rare', ['abundant', 'plenty', 'common']],
  ['begin', 'start', ['end', 'finish', 'stop']],
  ['huge', 'enormous', ['tiny', 'small', 'mini']],
  ['clever', 'smart', ['foolish', 'dull', 'slow']],
  ['tiny', 'small', ['huge', 'giant', 'vast']],
];

function englishQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (query.grade <= 5) {
    const [word, opposite, distractors] = JUNIOR_OPPOSITES[index % JUNIOR_OPPOSITES.length];
    const round = Math.floor(index / JUNIOR_OPPOSITES.length) + 1;
    const { options, correctIndex } = optionsFrom(rng, opposite, distractors);
    return baseQuestion(query, index, {
      prompt: round === 1 ? `Choose the opposite of "${word}":` : `Choose the opposite of "${word}" (round ${round}):`,
      options,
      correctIndex,
      hint: 'Think of the word that means the reverse.',
      explanation: `The opposite of ${word} is ${opposite}.`,
    });
  }
  const [word, synonym, distractors] = SENIOR_SYNONYMS[index % SENIOR_SYNONYMS.length];
  const round = Math.floor(index / SENIOR_SYNONYMS.length) + 1;
  const { options, correctIndex } = optionsFrom(rng, synonym, distractors);
  return baseQuestion(query, index, {
    prompt: round === 1 ? `Choose the synonym of "${word}":` : `Choose the synonym of "${word}" (round ${round}):`,
    options,
    correctIndex,
    hint: 'A synonym has a similar meaning.',
    explanation: `${synonym} is a synonym of ${word}.`,
  });
}

export function generatePoolQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  if (!isIndianTrack(query.track)) return generateInternationalQuestion(query, index);
  const rng = rngFor(poolKeyFor(query), index);
  if (query.subject === 'math') return mathQuestion(query, index, rng);
  if (query.subject === 'physics' && query.grade >= 6) return physicsQuestion(query, index, rng);
  if (query.subject === 'science' && query.grade <= 5) return scienceQuestion(query, index, rng);
  if (query.subject === 'chemistry' && query.grade >= 6) return chemistryQuestion(query, index, rng);
  if (query.subject === 'biology' && query.grade >= 6) return biologyQuestion(query, index, rng);
  if (query.subject === 'english') return englishQuestion(query, index, rng);
  return null;
}

setPoolQuestionFactory(generatePoolQuestion);

export function resolvePoolQuery(
  grade: Grade,
  subject: SubjectId,
  preferredDifficulty?: DifficultyId,
  conceptId?: string,
  chapterId?: string,
  track?: CurriculumTrackId
): PoolQuery {
  const kid = currentKidQuestionState();
  return {
    grade,
    subject,
    difficulty: clampDifficulty(preferredDifficulty),
    conceptId: conceptId ?? defaultConceptId(subject, grade, chapterId),
    chapterId,
    track: track ?? kid.curriculumTracks[0] ?? 'cbse',
  };
}

/**
 * Serves a generated question from the shared pool keyed by concept, subject, class, and difficulty.
 * A question is generated only when that pool slot is still empty.
 */
export function generateProceduralQuestion(
  grade: Grade,
  subject: SubjectId,
  seedOffset = 0,
  preferredDifficulty?: DifficultyId,
  conceptId?: string,
  chapterId?: string,
  seenKeys: string[] = [],
  kidSeed?: number,
  track?: CurriculumTrackId
): QuizQuestion | null {
  const query = resolvePoolQuery(grade, subject, preferredDifficulty ?? 1, conceptId, chapterId, track);
  const kid = currentKidQuestionState();
  return takeUnseenFromPool(query, seenKeys, kidSeed ?? kid.questionSeed, seedOffset);
}

export { pickItem, randInt };
