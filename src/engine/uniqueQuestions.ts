import type { QuizQuestion } from '../types/game';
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

function difficultySerial(grade: number, difficulty: number, index: number): number {
  return grade * 10000 + (difficulty - 1) * 2000 + index + 1;
}

function tagged(query: PoolQuery, index: number, fields: Omit<QuizQuestion, 'id' | 'subject' | 'grades' | 'boards' | 'difficulty' | 'conceptId'>): QuizQuestion {
  return stampQuestionTags({
    id: `draft-${index}`,
    subject: query.subject,
    chapterId: fields.chapterId ?? query.chapterId ?? chapterIdForConcept(query.conceptId, query.grade, query.subject),
    conceptId: query.conceptId,
    grades: [query.grade, query.grade],
    boards:
      query.track === 'cbse' || query.track === 'icse' || query.track === 'telangana'
        ? ['cbse', 'icse', 'telangana']
        : [query.track],
    prompt: fields.prompt,
    formula: fields.formula,
    options: fields.options,
    correctIndex: fields.correctIndex,
    hint: fields.hint,
    explanation: fields.explanation,
    difficulty: query.difficulty,
  });
}

function mathQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const grade = query.grade;
  const difficulty = query.difficulty;
  if (grade <= 2) {
    const a = 1 + (index % 40) + (difficulty - 1) * 7;
    const b = 1 + (Math.floor(index / 40) % 40) + (difficulty - 1) * 5;
    if (index % 2 === 0 || difficulty === 1) {
      const ans = a + b;
      const { options, correctIndex } = optionsFrom(rng, `${ans}`, [`${ans + 1}`, `${Math.max(0, ans - 2)}`, `${ans + 10}`]);
      return tagged(query, index, {
        prompt: `Star count ${difficultySerial(grade, difficulty, index)}: AstroBubby collects ${a} star ${a === 1 ? 'shell' : 'shells'} and finds ${b} more. How many star shells in total?`,
        formula: `${a} + ${b} = ?`,
        options,
        correctIndex,
        hint: `Start at ${a} and count forward ${b} steps.`,
        explanation: `${a} + ${b} = ${ans}.`,
      });
    }
    const total = a + b;
    const { options, correctIndex } = optionsFrom(rng, `${a}`, [`${a + 1}`, `${Math.max(0, a - 2)}`, `${total}`]);
    return tagged(query, index, {
      prompt: `Stamp count ${difficultySerial(grade, difficulty, index)}: AstroBubby has ${total} moon stamps and gives away ${b}. How many remain?`,
      formula: `${total} - ${b} = ?`,
      options,
      correctIndex,
      hint: `Take away ${b} from ${total}.`,
      explanation: `${total} − ${b} = ${a}.`,
    });
  }

  if (grade <= 5) {
    if (query.conceptId === 'fractions') {
      const serial = difficultySerial(grade, difficulty, index);
      const den = 2 + (index % 11);
      const num = 1 + (Math.floor(index / 11) % Math.max(1, den - 1));
      const groups = 2 + (Math.floor(index / 110) % 12);
      if (index % 3 === 0) {
        const other = 1 + ((num + groups) % Math.max(1, den - 1));
        const sum = num + other;
        const { options, correctIndex } = optionsFrom(rng, `${sum}/${den}`, [`${num}/${den}`, `${other}/${den}`, `${sum + 1}/${den}`]);
        return tagged(query, index, {
          prompt: `Fraction card ${serial}: add ${num}/${den} and ${other}/${den}.`,
          formula: `\\frac{${num}}{${den}} + \\frac{${other}}{${den}} = ?`,
          options,
          correctIndex,
          hint: 'Add the numerators and keep the same denominator.',
          explanation: `${num}/${den} + ${other}/${den} = ${sum}/${den}.`,
        });
      }
      if (index % 3 === 1) {
        const whole = den * groups;
        const part = num * groups;
        const { options, correctIndex } = optionsFrom(rng, `${part}`, [`${whole}`, `${groups}`, `${part + den}`]);
        return tagged(query, index, {
          prompt: `Fraction card ${serial}: what is ${num}/${den} of ${whole}?`,
          formula: `\\frac{${num}}{${den}} \\times ${whole} = ?`,
          options,
          correctIndex,
          hint: `Divide ${whole} by ${den}, then multiply by ${num}.`,
          explanation: `${whole} ÷ ${den} = ${groups}, and ${groups} × ${num} = ${part}.`,
        });
      }
      const { options, correctIndex } = optionsFrom(rng, `${num}/${den}`, [`${den}/${num}`, `${num + 1}/${den}`, `${num}/${den + 1}`]);
      return tagged(query, index, {
        prompt: `Fraction card ${serial}: a moon bar is cut into ${den} equal pieces and ${num} pieces are shaded. Which fraction is shaded?`,
        options,
        correctIndex,
        hint: 'The denominator is the number of equal pieces. The numerator is the shaded pieces.',
        explanation: `${num} shaded pieces out of ${den} is ${num}/${den}.`,
      });
    }
    const variant = index % 3;
    if (variant === 0) {
      const price = 5 + (index % 60) + difficulty;
      const qty = 2 + (Math.floor(index / 60) % 16);
      const total = price * qty;
      const { options, correctIndex } = optionsFrom(rng, `₹${total}`, [`₹${total + price}`, `₹${Math.max(5, total - price)}`, `₹${price + qty}`]);
      return tagged(query, index, {
        prompt: `Shop card ${difficultySerial(grade, difficulty, index)}: one space notebook costs ₹${price}. What is the total cost of ${qty} notebooks?`,
        formula: `₹${price} \\times ${qty} = ?`,
        options,
        correctIndex,
        hint: `Multiply ₹${price} by ${qty}.`,
        explanation: `${price} × ${qty} = ₹${total}.`,
      });
    }
    if (variant === 1) {
      const side = 2 + (index % 70) + difficulty;
      const askArea = difficulty >= 2 || index % 2 === 1;
      const area = side * side;
      const perim = side * 4;
      const { options, correctIndex } = optionsFrom(
        rng,
        askArea ? `${area} cm²` : `${perim} cm`,
        askArea ? [`${perim} cm²`, `${side * 2} cm²`, `${area + side} cm²`] : [`${area} cm`, `${side * 2} cm`, `${perim + 4} cm`]
      );
      return tagged(query, index, {
        prompt: askArea
          ? `Tile ${difficultySerial(grade, difficulty, index)}: a square solar tile has side length ${side} cm. Find its area.`
          : `Tile ${difficultySerial(grade, difficulty, index)}: a square solar tile has side length ${side} cm. Find its perimeter.`,
        formula: askArea ? `\\text{Area} = ${side} \\times ${side}` : `\\text{Perimeter} = 4 \\times ${side}\\text{ cm}`,
        options,
        correctIndex,
        hint: askArea ? 'Area of a square = side × side.' : 'A square has 4 equal sides: Perimeter = 4 × side.',
        explanation: askArea ? `Area = ${side} × ${side} = ${area} cm².` : `Perimeter = 4 × ${side} cm = ${perim} cm.`,
      });
    }
    const km = 1 + index;
    const m = km * 1000;
    const { options, correctIndex } = optionsFrom(rng, `${m.toLocaleString('en-IN')} m`, [
      `${km * 100} m`,
      `${km * 10} m`,
      `${(km * 10000).toLocaleString('en-IN')} m`,
    ]);
    return tagged(query, index, {
      prompt: `Route card ${difficultySerial(grade, difficulty, index)}: convert ${km} km into metres.`,
      formula: `1\\text{ km} = 1000\\text{ m}`,
      options,
      correctIndex,
      hint: 'Multiply kilometres by 1,000 to get metres.',
      explanation: `${km} km = ${km} × 1000 m = ${m.toLocaleString('en-IN')} m.`,
    });
  }

  if (grade <= 8) {
    if (difficulty === 1 || index % 2 === 0) {
      const slot = difficulty === 1 ? index : Math.floor(index / 2);
      const a = 2 + (slot % 30);
      const x = 1 + (Math.floor(slot / 30) % 40);
      const b = 1 + (Math.floor(slot / 1200) % 30) + difficulty * 4;
      const c = a * x + b;
      const { options, correctIndex } = optionsFrom(rng, `x = ${x}`, [`x = ${x + 2}`, `x = ${Math.max(1, x - 1)}`, `x = ${x + a}`]);
      return tagged(query, index, {
        prompt: `Solve for x on card ${difficultySerial(grade, difficulty, index)}:`,
        formula: `${a}x + ${b} = ${c}`,
        options,
        correctIndex,
        hint: `Subtract ${b} from both sides first, then divide by ${a}.`,
        explanation: `${a}x = ${c} − ${b} = ${c - b}, so x = ${c - b} / ${a} = ${x}.`,
      });
    }
    const slot = Math.floor(index / 2);
    const cp = (8 + (slot % 80) + difficulty * 3) * 25;
    const pct = [5, 8, 10, 12, 15, 18, 20, 25][Math.floor(slot / 80) % 8];
    const kits = 1 + (Math.floor(slot / 200) % 12);
    const profit = (cp * pct) / 100;
    const sp = cp + profit;
    const { options, correctIndex } = optionsFrom(rng, `₹${sp}`, [`₹${cp - profit}`, `₹${cp + pct}`, `₹${sp + 50}`]);
    return tagged(query, index, {
      prompt: `Lot ${kits} card ${difficultySerial(grade, difficulty, index)}: a telescope kit bought for ₹${cp} is sold at a ${pct}% profit. Find the selling price (SP).`,
      formula: `\\text{SP} = \\text{CP} + \\frac{${pct}}{100} \\times \\text{CP}`,
      options,
      correctIndex,
      hint: `Find ${pct}% of ₹${cp} and add it to ₹${cp}.`,
      explanation: `Profit = ${pct}% of ₹${cp} = ₹${profit}. So SP = ₹${cp} + ₹${profit} = ₹${sp}.`,
    });
  }

  if (grade <= 10) {
    if (index % 2 === 0 || difficulty === 1) {
      const quadSlot = difficulty === 1 ? index : Math.floor(index / 2);
      const r1 = 1 + (quadSlot % 40) + difficulty;
      const r2 = r1 + 1 + (Math.floor(quadSlot / 40) % 30) + difficulty;
      const sum = r1 + r2;
      const product = r1 * r2;
      const { options, correctIndex } = optionsFrom(rng, `x = ${r1}, ${r2}`, [`x = -${r1}, -${r2}`, `x = 1, ${product}`, `x = ${r1}, -${r2}`]);
      return tagged(query, index, {
        prompt: `Find the roots of the quadratic equation on card ${difficultySerial(grade, difficulty, index)}:`,
        formula: `x^2 - ${sum}x + ${product} = 0`,
        options,
        correctIndex,
        hint: `Find two numbers whose sum is ${sum} and product is ${product}.`,
        explanation: `Factorise: (x − ${r1})(x − ${r2}) = 0 ⇒ x = ${r1} or x = ${r2}.`,
      });
    }
    const apSlot = Math.floor(index / 2);
    const a = 2 + (apSlot % 24) + difficulty;
    const d = 1 + (Math.floor(apSlot / 24) % 15) + difficulty;
    const n = 4 + (Math.floor(apSlot / 360) % 20);
    const an = a + (n - 1) * d;
    const { options, correctIndex } = optionsFrom(rng, `${an}`, [`${a + n * d}`, `${an - d}`, `${a + n + d}`]);
    return tagged(query, index, {
      prompt: `AP card ${difficultySerial(grade, difficulty, index)}: an Arithmetic Progression (AP) has first term a = ${a} and common difference d = ${d}. Find the ${n}th term.`,
      formula: `a_n = a + (n - 1)d`,
      options,
      correctIndex,
      hint: `Substitute a = ${a}, d = ${d}, n = ${n} into a_n = a + (n − 1)d.`,
      explanation: `a_${n} = ${a} + (${n} − 1)×${d} = ${an}.`,
    });
  }

  const coeff = 2 + (index % 20) + query.difficulty;
  const power = 2 + (Math.floor(index / 20) % 8);
  const xVal = 1 + (Math.floor(index / 160) % 9) + query.difficulty;
  const derivCoeff = coeff * power;
  const derivPow = power - 1;
  const val = derivCoeff * xVal ** derivPow;
  const { options, correctIndex } = optionsFrom(rng, `${val}`, [`${coeff * xVal ** power}`, `${derivCoeff * xVal ** power}`, `${val + coeff}`]);
  return tagged(query, index, {
    prompt: `Derivative card ${difficultySerial(query.grade, query.difficulty, index)}: evaluate the derivative of f(x) at x = ${xVal}:`,
    formula: `f(x) = ${coeff}x^{${power}}, \\quad f'(${xVal}) = ?`,
    options,
    correctIndex,
    hint: 'Use the power rule: d/dx (axⁿ) = a·n·xⁿ⁻¹.',
    explanation: `f'(x) = ${derivCoeff}x^${derivPow}. At x = ${xVal}, f'(${xVal}) = ${derivCoeff} × ${xVal ** derivPow} = ${val}.`,
  });
}

const ELEMENTS: Array<[string, string, number]> = [
  ['Hydrogen', 'H', 1], ['Helium', 'He', 2], ['Lithium', 'Li', 3], ['Beryllium', 'Be', 4], ['Boron', 'B', 5],
  ['Carbon', 'C', 6], ['Nitrogen', 'N', 7], ['Oxygen', 'O', 8], ['Fluorine', 'F', 9], ['Neon', 'Ne', 10],
  ['Sodium', 'Na', 11], ['Magnesium', 'Mg', 12], ['Aluminium', 'Al', 13], ['Silicon', 'Si', 14], ['Phosphorus', 'P', 15],
  ['Sulphur', 'S', 16], ['Chlorine', 'Cl', 17], ['Argon', 'Ar', 18], ['Potassium', 'K', 19], ['Calcium', 'Ca', 20],
  ['Iron', 'Fe', 26], ['Copper', 'Cu', 29], ['Zinc', 'Zn', 30], ['Silver', 'Ag', 47], ['Gold', 'Au', 79],
];

function scienceQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const serial = difficultySerial(query.grade, query.difficulty, index);
  const kind = index % 4;
  if (kind === 0) {
    const leaves = 3 + (index % 70);
    const extra = 1 + Math.floor(index / 70);
    const total = leaves + extra;
    const { options, correctIndex } = optionsFrom(rng, `${total}`, [`${leaves}`, `${extra}`, `${total + 3}`]);
    return tagged(query, index, {
      prompt: `Plant ${serial} has ${leaves} leaves. ${extra} new leaves grow. How many leaves are there now?`,
      options,
      correctIndex,
      hint: `Add ${extra} to ${leaves}.`,
      explanation: `${leaves} + ${extra} = ${total} leaves.`,
    });
  }
  if (kind === 1) {
    const hours = 1 + index;
    const { options, correctIndex } = optionsFrom(rng, `${hours * 60} minutes`, [`${hours * 30} minutes`, `${hours * 24} minutes`, `${hours + 60} minutes`]);
    return tagged(query, index, {
      prompt: `Seedling ${serial} is kept in sunlight for ${hours} hours. How many minutes is that?`,
      formula: `1\\text{ h} = 60\\text{ min}`,
      options,
      correctIndex,
      hint: 'Multiply the hours by 60.',
      explanation: `${hours} × 60 = ${hours * 60} minutes.`,
    });
  }
  if (kind === 2) {
    const animals = ['Fish', 'Frog', 'Crow', 'Cow', 'Butterfly'];
    const homes = ['water', 'pond edge', 'nest', 'shed', 'garden'];
    const pick = index % animals.length;
    const { options, correctIndex } = optionsFrom(rng, homes[pick], homes.filter((_, i) => i !== pick).slice(0, 3));
    return tagged(query, index, {
      prompt: `Habitat card ${serial}: a ${animals[pick].toLowerCase()} lives mainly in or near:`,
      options,
      correctIndex,
      hint: 'Match the animal to the place where it finds food and shelter.',
      explanation: `A ${animals[pick].toLowerCase()} lives mainly in or near ${homes[pick]}.`,
    });
  }
  const cm = 10 + index;
  const { options, correctIndex } = optionsFrom(rng, `${cm * 10} mm`, [`${cm} mm`, `${cm * 100} mm`, `${cm + 10} mm`]);
  return tagged(query, index, {
    prompt: `Leaf ${serial} is ${cm} cm long. How many millimetres is that?`,
    formula: `1\\text{ cm} = 10\\text{ mm}`,
    options,
    correctIndex,
    hint: 'Multiply centimetres by 10 to get millimetres.',
    explanation: `${cm} cm = ${cm} × 10 mm = ${cm * 10} mm.`,
  });
}

function physicsQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (query.grade <= 8) {
    const fRight = 6 + (index % 50) + query.difficulty * 8;
    const fLeft = 1 + (Math.floor(index / 50) % Math.max(1, fRight - 2));
    const net = fRight - fLeft;
    const { options, correctIndex } = optionsFrom(rng, `${net} N Right`, [`${fRight + fLeft} N Right`, `${net} N Left`, `${fRight} N Left`]);
    return tagged(query, index, {
      prompt: `Force card ${difficultySerial(query.grade, query.difficulty, index)}: two horizontal forces act on a rover crate: ${fRight} N to the Right and ${fLeft} N to the Left. Find the net force.`,
      formula: `F_{\\text{net}} = ${fRight}\\text{ N} - ${fLeft}\\text{ N}`,
      options,
      correctIndex,
      hint: 'Opposite forces subtract, and the net force points along the larger force.',
      explanation: `Since ${fRight} N > ${fLeft} N, F_net = ${fRight} − ${fLeft} = ${net} N towards the Right.`,
    });
  }
  if (query.grade <= 10) {
    const current = 1 + (index % 40) + query.difficulty;
    const resistance = 2 + (Math.floor(index / 40) % 40) + query.difficulty;
    const volt = current * resistance;
    const { options, correctIndex } = optionsFrom(rng, `${volt} V`, [`${current + resistance} V`, `${volt + resistance} V`, `${Math.max(1, volt - current)} V`]);
    return tagged(query, index, {
      prompt: `Circuit card ${difficultySerial(query.grade, query.difficulty, index)}: a current of ${current} A flows through a resistor of ${resistance} Ω. Calculate the potential difference across it.`,
      formula: `V = I \\times R`,
      options,
      correctIndex,
      hint: 'Apply Ohm’s Law: V = I × R.',
      explanation: `V = ${current} A × ${resistance} Ω = ${volt} V.`,
    });
  }
    const u = 2 + (index % 24) + query.difficulty;
    const a = 1 + (Math.floor(index / 24) % 12) + query.difficulty;
    const t = 2 + (Math.floor(index / 288) % 10);
    const v = u + a * t;
  const { options, correctIndex } = optionsFrom(rng, `${v} m/s`, [`${u + a + t} m/s`, `${a * t} m/s`, `${v + a} m/s`]);
  return tagged(query, index, {
    prompt: `Sled card ${difficultySerial(query.grade, query.difficulty, index)}: a rocket sled starts with velocity u = ${u} m/s and accelerates uniformly at a = ${a} m/s² for t = ${t} s. Find its final velocity v.`,
    formula: `v = u + at`,
    options,
    correctIndex,
    hint: 'Use the first equation of kinematics: v = u + at.',
    explanation: `v = ${u} + (${a} × ${t}) = ${v} m/s.`,
  });
}

function chemistryQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  if (query.conceptId === 'organic-equations') {
    const carbons = 1 + (index % 12);
    const kind = Math.floor(index / 12) % 4;
    const sample = difficultySerial(query.grade, query.difficulty, Math.floor(index / 48));
    if (kind === 0) {
      const { options, correctIndex } = optionsFrom(rng, `C${carbons}H${2 * carbons + 2}`, [`C${carbons}H${2 * carbons}`, `C${carbons}H${2 * carbons - 2}`, `C${carbons}H${carbons}`]);
      return tagged(query, index, {
        prompt: `Sample ${sample}: what is the molecular formula of the alkane with ${carbons} carbon atom${carbons === 1 ? '' : 's'}?`,
        formula: `C_nH_{2n+2}`,
        options,
        correctIndex,
        hint: 'Alkanes follow CₙH₂ₙ₊₂.',
        explanation: `For n = ${carbons}, the alkane formula is C${carbons}H${2 * carbons + 2}.`,
      });
    }
    if (kind === 1) {
      const { options, correctIndex } = optionsFrom(rng, `C${carbons}H${2 * carbons}`, [`C${carbons}H${2 * carbons + 2}`, `C${carbons}H${2 * carbons - 2}`, `C${carbons}H${carbons}`]);
      return tagged(query, index, {
        prompt: `Sample ${sample}: what is the molecular formula of the alkene with ${carbons} carbon atoms?`,
        formula: `C_nH_{2n}`,
        options,
        correctIndex,
        hint: 'Alkenes follow CₙH₂ₙ.',
        explanation: `For n = ${carbons}, the alkene formula is C${carbons}H${2 * carbons}.`,
      });
    }
    const mass = 12 * carbons + (kind === 2 ? 2 * carbons + 2 : 2 * carbons);
    const { options, correctIndex } = optionsFrom(rng, `${mass} u`, [`${mass + 2} u`, `${mass - 2} u`, `${12 * carbons} u`]);
    return tagged(query, index, {
      prompt: `Sample ${sample}: find the molecular mass of ${kind === 2 ? `the alkane` : `the alkene`} with ${carbons} carbon atoms.`,
      options,
      correctIndex,
      hint: 'Add the atomic masses: carbon 12 u and hydrogen 1 u.',
      explanation: `The molecular mass is ${mass} u.`,
    });
  }

  const element = ELEMENTS[index % ELEMENTS.length];
  const form = Math.floor(index / ELEMENTS.length) % 8;
  const sample = difficultySerial(query.grade, query.difficulty, Math.floor(index / (ELEMENTS.length * 8)));
  const [name, symbol, atomic] = element;
  if (form === 0) {
    const wrong = ELEMENTS.filter((entry) => entry[1] !== symbol).map((entry) => entry[1]);
    const { options, correctIndex } = optionsFrom(rng, symbol, [wrong[index % wrong.length], wrong[(index + 3) % wrong.length], wrong[(index + 7) % wrong.length]]);
    return tagged(query, index, {
      prompt: `Sample ${sample}: what is the chemical symbol for ${name}?`,
      options,
      correctIndex,
      hint: 'Use the standard periodic-table symbol.',
      explanation: `${name} has the symbol ${symbol}.`,
    });
  }
  if (form === 1) {
    const { options, correctIndex } = optionsFrom(rng, `${atomic}`, [`${atomic + 1}`, `${Math.max(1, atomic - 1)}`, `${atomic + 2}`]);
    return tagged(query, index, {
      prompt: `Sample ${sample}: what is the atomic number of ${name}?`,
      options,
      correctIndex,
      hint: 'Atomic number equals the number of protons.',
      explanation: `${name} has atomic number ${atomic}.`,
    });
  }
  if (form === 2) {
    const wrong = ELEMENTS.filter((entry) => entry[0] !== name).map((entry) => entry[0]);
    const { options, correctIndex } = optionsFrom(rng, name, [wrong[index % wrong.length], wrong[(index + 2) % wrong.length], wrong[(index + 5) % wrong.length]]);
    return tagged(query, index, {
      prompt: `Sample ${sample}: which element has the chemical symbol ${symbol}?`,
      options,
      correctIndex,
      hint: 'Match the symbol to the element name.',
      explanation: `${symbol} is the symbol for ${name}.`,
    });
  }
  if (form === 3) {
    const neutrons = atomic + sample;
    const mass = atomic + neutrons;
    const { options, correctIndex } = optionsFrom(rng, `${mass}`, [`${atomic}`, `${neutrons}`, `${mass + 1}`]);
    return tagged(query, index, {
      prompt: `Sample ${sample}: an atom of ${name} has ${atomic} protons and ${neutrons} neutrons. What is its mass number?`,
      formula: `A = Z + N`,
      options,
      correctIndex,
      hint: 'Mass number = protons + neutrons.',
      explanation: `Mass number = ${atomic} + ${neutrons} = ${mass}.`,
    });
  }
  if (form === 4) {
    const atoms = 2 + sample + (index % 5);
    const { options, correctIndex } = optionsFrom(rng, `${atoms * atomic}`, [`${atoms + atomic}`, `${atomic}`, `${atoms * atomic + 1}`]);
    return tagged(query, index, {
      prompt: `Sample ${sample}: how many protons are there in ${atoms} atoms of ${name}?`,
      options,
      correctIndex,
      hint: `Each ${name} atom has ${atomic} protons.`,
      explanation: `${atoms} × ${atomic} = ${atoms * atomic} protons.`,
    });
  }
  if (form === 5) {
    const groupHint = atomic <= 2 || atomic === 10 || atomic === 18 ? 'noble gas or hydrogen group' : atomic <= 18 ? 'the same period as other Class 6 elements nearby' : 'a later period';
    const { options, correctIndex } = optionsFrom(rng, `${atomic}`, [`${atomic + 2}`, `${Math.max(1, atomic - 2)}`, `${atomic + 8}`]);
    return tagged(query, index, {
      prompt: `Sample ${sample}: ${name} sits in ${groupHint}. How many protons does one ${name} atom have?`,
      options,
      correctIndex,
      hint: 'Proton count equals atomic number.',
      explanation: `${name} has ${atomic} protons.`,
    });
  }
  if (form === 6) {
    const metal = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Al', 'Fe', 'Cu', 'Zn', 'Ag', 'Au'].includes(symbol);
    const { options, correctIndex } = optionsFrom(rng, metal ? 'Metal' : 'Non-metal', metal ? ['Non-metal', 'Noble gas only', 'Mixture'] : ['Metal', 'Alloy only', 'Salt only']);
    return tagged(query, index, {
      prompt: `Sample ${sample}: is ${name} (${symbol}) usually classed as a metal or a non-metal in the Class ${query.grade} periodic table?`,
      options,
      correctIndex,
      hint: 'Metals are usually shiny and conduct heat; many non-metals do not.',
      explanation: `${name} is classed as a ${metal ? 'metal' : 'non-metal'} in this school table.`,
    });
  }
  const { options, correctIndex } = optionsFrom(rng, symbol, ['Xx', 'Qz', 'Lm']);
  return tagged(query, index, {
    prompt: `Sample ${sample}: a Class ${query.grade} learner writes the symbol of ${name}. Which symbol is correct?`,
    options,
    correctIndex,
    hint: 'Use the standard symbol from the periodic table.',
    explanation: `The correct symbol is ${symbol}.`,
  });
}

function biologyQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const kind = index % 5;
  const serial = difficultySerial(query.grade, query.difficulty, index);
  if (kind === 0) {
    const beats = 40 + index;
    const { options, correctIndex } = optionsFrom(rng, `${beats}`, [`${beats + 10}`, `4`, `${Math.max(20, beats - 15)}`]);
    return tagged(query, index, {
      prompt: `Heart log ${serial}: a resting heart beats ${beats} times in one minute. How many beats is that?`,
      options,
      correctIndex,
      hint: 'Read the number of beats given in the question.',
      explanation: `The heart beats ${beats} times in one minute.`,
    });
  }
  if (kind === 1) {
    const cells = 2 + index;
    const split = cells * 2;
    const { options, correctIndex } = optionsFrom(rng, `${split}`, [`${cells}`, `${cells + 2}`, `${split + 2}`]);
    return tagged(query, index, {
      prompt: `Cell tray ${serial}: ${cells} cells each divide once. How many cells are there after the division?`,
      options,
      correctIndex,
      hint: 'Each cell becomes two cells.',
      explanation: `${cells} × 2 = ${split} cells.`,
    });
  }
  if (kind === 2) {
    const hours = 1 + index;
    const leaves = 3 + (index % 12);
    const { options, correctIndex } = optionsFrom(rng, `${hours}`, [`${leaves}`, `${hours + leaves}`, `${hours * 2}`]);
    return tagged(query, index, {
      prompt: `Plant log ${serial}: a potted plant is kept in sunlight for ${hours} hours and has ${leaves} leaves. For how many hours was it in sunlight?`,
      options,
      correctIndex,
      hint: 'The question asks for the sunlight time, not the leaf count.',
      explanation: `The plant was in sunlight for ${hours} hours.`,
    });
  }
  if (kind === 3) {
    const organs: Array<[string, string, string[]]> = [
      ['heart', 'pumps blood', ['makes bile only', 'stores urine', 'filters dust']],
      ['lungs', 'exchange oxygen and carbon dioxide', ['pump blood', 'digest food', 'make bone']],
      ['kidney', 'filters waste from blood', ['pumps blood', 'makes sunlight', 'stores bile only']],
      ['small intestine', 'absorbs digested food', ['pumps blood', 'makes sound', 'stores urine']],
    ];
    const [organ, role, wrong] = organs[index % organs.length];
    const cycle = serial;
    const { options, correctIndex } = optionsFrom(rng, role, wrong);
    return tagged(query, index, {
      prompt: `In body chart ${cycle}, the ${organ} mainly:`,
      options,
      correctIndex,
      hint: `Think about the job of the ${organ}.`,
      explanation: `The ${organ} mainly ${role}.`,
    });
  }
  const length = 4 + index;
  const { options, correctIndex } = optionsFrom(rng, `${length} cm`, [`${length} m`, `${length} mm`, `${length * 10} cm`]);
  return tagged(query, index, {
      prompt: `Root ${serial} grows to ${length} cm. What length should be recorded in centimetres?`,
    options,
    correctIndex,
    hint: 'Keep the unit given in the question.',
    explanation: `The recorded length is ${length} cm.`,
  });
}

const JUNIOR_WORDS: Array<[string, string, string[]]> = [
  ['happy', 'sad', ['glad', 'joyful', 'merry']],
  ['big', 'small', ['large', 'huge', 'giant']],
  ['day', 'night', ['noon', 'morning', 'dawn']],
  ['fast', 'slow', ['quick', 'rapid', 'swift']],
  ['hot', 'cold', ['warm', 'heat', 'sunny']],
  ['up', 'down', ['over', 'above', 'high']],
  ['open', 'close', ['start', 'begin', 'enter']],
  ['early', 'late', ['soon', 'first', 'quick']],
  ['light', 'dark', ['bright', 'pale', 'clear']],
  ['full', 'empty', ['filled', 'packed', 'loaded']],
  ['clean', 'dirty', ['neat', 'tidy', 'washed']],
  ['young', 'old', ['new', 'fresh', 'little']],
];

const SENIOR_WORDS: Array<[string, string, string[]]> = [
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
  ['glad', 'happy', ['sad', 'angry', 'upset']],
  ['reply', 'answer', ['ask', 'question', 'hide']],
];

function englishQuestion(query: PoolQuery, index: number, rng: () => number): QuizQuestion {
  const junior = query.grade <= 5;
  const bank = junior ? JUNIOR_WORDS : SENIOR_WORDS;
  const [word, match, distractors] = bank[index % bank.length];
  const n = 2 + Math.floor(index / bank.length);
  const noun = pickItem(rng, ['rockets', 'stars', 'planets', 'comets', 'moons']);
  if (index % 3 === 0) {
    const { options, correctIndex } = optionsFrom(rng, match, distractors);
    return tagged(query, index, {
      prompt: junior
        ? `Word card ${difficultySerial(query.grade, query.difficulty, index)}: choose the opposite of "${word}":`
        : `Word card ${difficultySerial(query.grade, query.difficulty, index)}: choose the synonym of "${word}":`,
      options,
      correctIndex,
      hint: junior ? 'Think of the word that means the reverse.' : 'A synonym has a similar meaning.',
      explanation: junior ? `The opposite of ${word} is ${match}.` : `${match} is a synonym of ${word}.`,
    });
  }
  if (index % 3 === 1) {
    const verb = junior ? 'fly' : 'observe';
    const past = junior ? 'flew' : 'observed';
    const { options, correctIndex } = optionsFrom(rng, past, junior ? ['flyed', 'flies', 'flying'] : ['observe', 'observing', 'observes']);
    return tagged(query, index, {
      prompt: `Sentence ${difficultySerial(query.grade, query.difficulty, index)}: yesterday the ${n} ${noun} ${junior ? '____ across the sky' : '____ the night sky'}. Choose the past-tense verb.`,
      options,
      correctIndex,
      hint: 'Past tense tells what already happened.',
      explanation: `The past tense of ${verb} is ${past}.`,
    });
  }
  const { options, correctIndex } = optionsFrom(rng, `${n}`, [`${n + 1}`, `${Math.max(1, n - 1)}`, `${n + 3}`]);
  return tagged(query, index, {
      prompt: `Copy card ${difficultySerial(query.grade, query.difficulty, index)}: a sentence uses the word "${word}" once. If the same sentence is copied ${n} times, how many times does "${word}" appear?`,
    options,
    correctIndex,
    hint: 'Each copy keeps one use of the word.',
    explanation: `The word appears ${n} times.`,
  });
}

export function buildUniqueQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  const rng = rngFor(poolKeyFor(query), index);
  if (query.subject === 'math') return mathQuestion(query, index, rng);
  if (query.subject === 'physics' && query.grade >= 6) return physicsQuestion(query, index, rng);
  if (query.subject === 'science' && query.grade <= 5) return scienceQuestion(query, index, rng);
  if (query.subject === 'chemistry' && query.grade >= 6) return chemistryQuestion(query, index, rng);
  if (query.subject === 'biology' && query.grade >= 6) return biologyQuestion(query, index, rng);
  if (query.subject === 'english') return englishQuestion(query, index, rng);
  return null;
}
