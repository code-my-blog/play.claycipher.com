import type { Grade, QuizQuestion, SubjectId } from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleWithCorrect(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors.filter((d) => d !== correct)])).slice(0, 4);
  while (unique.length < 4) {
    unique.push(`${correct} (${unique.length})`);
  }
  // Fisher-Yates shuffle
  for (let i = unique.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }
  return { options: unique, correctIndex: unique.indexOf(correct) };
}

/**
 * Generates mathematically verified procedural questions tailored to Indian K-12
 * conventions (SI units, ₹ currency, Indian numbering system, NCERT/ICSE/TS SCERT style).
 */
export function generateProceduralQuestion(
  grade: Grade,
  subject: SubjectId,
  seedOffset = 0,
  preferredDifficulty?: 1 | 2 | 3
): QuizQuestion | null {
  let chosen: QuizQuestion | null = null;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    chosen = generateProceduralQuestionOnce(grade, subject, seedOffset + attempt * 17);
    if (!preferredDifficulty || chosen?.difficulty === preferredDifficulty) return chosen;
  }
  return chosen;
}

function generateProceduralQuestionOnce(grade: Grade, subject: SubjectId, seedOffset = 0): QuizQuestion | null {
  const uid = `proc-${grade}-${subject}-${Date.now()}-${seedOffset}-${randInt(100, 999)}`;

  if (subject === 'math') {
    if (grade <= 2) {
      const a = randInt(4, 18);
      const b = randInt(3, 15);
      const ans = a + b;
      const { options, correctIndex } = shuffleWithCorrect(`${ans}`, [`${ans + 2}`, `${ans - 1}`, `${ans + 10}`]);
      return {
        id: uid,
        subject: 'math',
        grades: [1, 2],
        boards: ['cbse', 'icse', 'telangana'],
        prompt: `AstroBubby collects ${a} star shells and finds ${b} more. How many star shells in total?`,
        formula: `${a} + ${b} = ?`,
        options,
        correctIndex,
        hint: `Start at ${a} and count forward ${b} steps.`,
        explanation: `${a} + ${b} = ${ans}.`,
        difficulty: 1,
      };
    }

    if (grade <= 5) {
      const variant = randInt(0, 2);
      if (variant === 0) {
        const price = randInt(12, 45);
        const qty = randInt(3, 8);
        const total = price * qty;
        const { options, correctIndex } = shuffleWithCorrect(`₹${total}`, [
          `₹${total + price}`,
          `₹${Math.max(10, total - price)}`,
          `₹${price + qty}`,
        ]);
        return {
          id: uid,
          subject: 'math',
          grades: [3, 5],
          boards: ['cbse', 'icse', 'telangana'],
          prompt: `One space notebook costs ₹${price}. What is the total cost of ${qty} notebooks?`,
          formula: `₹${price} \\times ${qty} = ?`,
          options,
          correctIndex,
          hint: `Multiply ₹${price} by ${qty}.`,
          explanation: `${price} × ${qty} = ₹${total}.`,
          difficulty: 1,
        };
      }
      if (variant === 1) {
        const side = randInt(4, 14);
        const perim = side * 4;
        const area = side * side;
        const { options, correctIndex } = shuffleWithCorrect(`${perim} cm`, [
          `${area} cm`,
          `${side * 2} cm`,
          `${perim + 4} cm`,
        ]);
        return {
          id: uid,
          subject: 'math',
          grades: [3, 5],
          boards: ['cbse', 'icse', 'telangana'],
          prompt: `A square solar tile has side length ${side} cm. Find its perimeter.`,
          formula: `\\text{Perimeter} = 4 \\times ${side}\\text{ cm}`,
          options,
          correctIndex,
          hint: `A square has 4 equal sides: Perimeter = 4 × side.`,
          explanation: `Perimeter = 4 × ${side} cm = ${perim} cm.`,
          difficulty: 2,
        };
      }
      const km = randInt(2, 9);
      const m = km * 1000;
      const { options, correctIndex } = shuffleWithCorrect(`${m.toLocaleString('en-IN')} m`, [
        `${km * 100} m`,
        `${km * 10} m`,
        `${(km * 10000).toLocaleString('en-IN')} m`,
      ]);
      return {
        id: uid,
        subject: 'math',
        grades: [3, 5],
        boards: ['cbse', 'icse', 'telangana'],
        prompt: `Convert ${km} km into metres.`,
        formula: `1\\text{ km} = 1000\\text{ m}`,
        options,
        correctIndex,
        hint: `Multiply kilometres by 1,000 to get metres.`,
        explanation: `${km} km = ${km} × 1000 m = ${m.toLocaleString('en-IN')} m.`,
        difficulty: 1,
      };
    }

    if (grade <= 8) {
      const variant = randInt(0, 1);
      if (variant === 0) {
        const a = randInt(2, 6);
        const x = randInt(2, 11);
        const b = randInt(3, 15);
        const c = a * x + b;
        const { options, correctIndex } = shuffleWithCorrect(`x = ${x}`, [
          `x = ${x + 2}`,
          `x = ${Math.max(1, x - 1)}`,
          `x = ${x + a}`,
        ]);
        return {
          id: uid,
          subject: 'math',
          grades: [6, 8],
          boards: ['cbse', 'icse', 'telangana'],
          prompt: 'Solve for x:',
          formula: `${a}x + ${b} = ${c}`,
          options,
          correctIndex,
          hint: `Subtract ${b} from both sides first, then divide by ${a}.`,
          explanation: `${a}x = ${c} − ${b} = ${c - b}, so x = ${c - b} / ${a} = ${x}.`,
          difficulty: 2,
        };
      }
      const cp = randInt(2, 9) * 100;
      const pct = [10, 15, 20, 25][randInt(0, 3)];
      const sp = cp + (cp * pct) / 100;
      const { options, correctIndex } = shuffleWithCorrect(`₹${sp}`, [
        `₹${cp - (cp * pct) / 100}`,
        `₹${cp + pct}`,
        `₹${sp + 50}`,
      ]);
      return {
        id: uid,
        subject: 'math',
        grades: [6, 8],
        boards: ['cbse', 'icse', 'telangana'],
        prompt: `A telescope kit bought for ₹${cp} is sold at a ${pct}% profit. Find the selling price (SP).`,
        formula: `\\text{SP} = \\text{CP} + \\frac{${pct}}{100} \\times \\text{CP}`,
        options,
        correctIndex,
        hint: `Find ${pct}% of ₹${cp} and add it to ₹${cp}.`,
        explanation: `Profit = ${pct}% of ₹${cp} = ₹${(cp * pct) / 100}. So SP = ₹${cp} + ₹${(cp * pct) / 100} = ₹${sp}.`,
        difficulty: 2,
      };
    }

    if (grade <= 10) {
      const variant = randInt(0, 1);
      if (variant === 0) {
        const r1 = randInt(1, 6);
        const r2 = randInt(r1 + 1, 8);
        const b = -(r1 + r2);
        const c = r1 * r2;
        const { options, correctIndex } = shuffleWithCorrect(`x = ${r1}, ${r2}`, [
          `x = -${r1}, -${r2}`,
          `x = 1, ${c}`,
          `x = ${r1}, -${r2}`,
        ]);
        return {
          id: uid,
          subject: 'math',
          grades: [9, 10],
          boards: ['cbse', 'icse', 'telangana'],
          prompt: 'Find the roots of the quadratic equation:',
          formula: `x^2 - ${Math.abs(b)}x + ${c} = 0`,
          options,
          correctIndex,
          hint: `Find two numbers whose sum is ${r1 + r2} and product is ${c}.`,
          explanation: `Factorise: (x − ${r1})(x − ${r2}) = 0 ⇒ x = ${r1} or x = ${r2}.`,
          difficulty: 2,
        };
      }
      const a = randInt(2, 9);
      const d = randInt(2, 6);
      const n = randInt(6, 12);
      const an = a + (n - 1) * d;
      const { options, correctIndex } = shuffleWithCorrect(`${an}`, [
        `${a + n * d}`,
        `${an - d}`,
        `${a + (n - 1) + d}`,
      ]);
      return {
        id: uid,
        subject: 'math',
        grades: [10, 10],
        boards: ['cbse', 'icse', 'telangana'],
        prompt: `In an Arithmetic Progression (AP) with first term a = ${a} and common difference d = ${d}, find the ${n}th term.`,
        formula: `a_n = a + (n - 1)d`,
        options,
        correctIndex,
        hint: `Substitute a = ${a}, d = ${d}, n = ${n} into a_n = a + (n − 1)d.`,
        explanation: `a_${n} = ${a} + (${n} − 1)×${d} = ${a} + ${(n - 1) * d} = ${an}.`,
        difficulty: 2,
      };
    }

    // Classes 11-12 Calculus derivative
    const coeff = randInt(2, 6);
    const power = randInt(2, 5);
    const xVal = randInt(1, 3);
    const derivCoeff = coeff * power;
    const derivPow = power - 1;
    const val = derivCoeff * Math.pow(xVal, derivPow);
    const { options, correctIndex } = shuffleWithCorrect(`${val}`, [
      `${coeff * Math.pow(xVal, power)}`,
      `${derivCoeff * Math.pow(xVal, power)}`,
      `${val + coeff}`,
    ]);
    return {
      id: uid,
      subject: 'math',
      grades: [11, 12],
      boards: ['cbse', 'icse', 'telangana'],
      prompt: `Evaluate the derivative of f(x) at x = ${xVal}:`,
      formula: `f(x) = ${coeff}x^{${power}}, \\quad f'(${xVal}) = ?`,
      options,
      correctIndex,
      hint: `Use the power rule: d/dx (axⁿ) = a·n·xⁿ⁻¹.`,
      explanation: `f'(x) = ${derivCoeff}x^${derivPow}. At x = ${xVal}, f'(${xVal}) = ${derivCoeff} × ${Math.pow(xVal, derivPow)} = ${val}.`,
      difficulty: 3,
    };
  }

  if (subject === 'physics') {
    if (grade <= 8) {
      const fRight = randInt(10, 24);
      const fLeft = randInt(3, fRight - 2);
      const net = fRight - fLeft;
      const { options, correctIndex } = shuffleWithCorrect(`${net} N Right`, [
        `${fRight + fLeft} N Right`,
        `${net} N Left`,
        `${fRight} N Left`,
      ]);
      return {
        id: uid,
        subject: 'physics',
        grades: [6, 8],
        boards: ['cbse', 'icse', 'telangana'],
        prompt: `Two horizontal forces act on a rover crate: ${fRight} N to the Right and ${fLeft} N to the Left. Find the net force.`,
        formula: `F_{\\text{net}} = ${fRight}\\text{ N} - ${fLeft}\\text{ N}`,
        options,
        correctIndex,
        hint: 'Opposite forces subtract, and the net force points along the larger force.',
        explanation: `Since ${fRight} N > ${fLeft} N, F_net = ${fRight} − ${fLeft} = ${net} N towards the Right.`,
        difficulty: 1,
      };
    }

    if (grade <= 10) {
      const variant = randInt(0, 1);
      if (variant === 0) {
        const iCurr = randInt(2, 6);
        const res = randInt(3, 12);
        const volt = iCurr * res;
        const { options, correctIndex } = shuffleWithCorrect(`${volt} V`, [
          `${res / iCurr === Math.floor(res / iCurr) ? res / iCurr : iCurr + res} V`,
          `${volt + res} V`,
          `${Math.max(1, volt - iCurr)} V`,
        ]);
        return {
          id: uid,
          subject: 'physics',
          grades: [9, 10],
          boards: ['cbse', 'icse', 'telangana'],
          prompt: `A current of ${iCurr} A flows through a resistor of ${res} Ω. Calculate the potential difference across it.`,
          formula: `V = I \\times R`,
          options,
          correctIndex,
          hint: 'Apply Ohm’s Law: V = I × R.',
          explanation: `V = ${iCurr} A × ${res} Ω = ${volt} V.`,
          difficulty: 2,
        };
      }
      const f = randInt(8, 25);
      const r = 2 * f;
      const { options, correctIndex } = shuffleWithCorrect(`${r} cm`, [
        `${f / 2} cm`,
        `${f} cm`,
        `${r + 10} cm`,
      ]);
      return {
        id: uid,
        subject: 'physics',
        grades: [9, 10],
        boards: ['cbse', 'icse', 'telangana'],
        prompt: `A concave mirror has a focal length of ${f} cm. What is its radius of curvature R?`,
        formula: `R = 2f`,
        options,
        correctIndex,
        hint: 'For spherical mirrors of small aperture, radius of curvature is twice the focal length.',
        explanation: `R = 2 × ${f} cm = ${r} cm.`,
        difficulty: 1,
      };
    }

    // Classes 11-12 Kinematics
    const u = randInt(2, 12);
    const a = randInt(2, 6);
    const t = randInt(3, 8);
    const v = u + a * t;
    const { options, correctIndex } = shuffleWithCorrect(`${v} m/s`, [
      `${u + a + t} m/s`,
      `${a * t} m/s`,
      `${v + a} m/s`,
    ]);
    return {
      id: uid,
      subject: 'physics',
      grades: [11, 12],
      boards: ['cbse', 'icse', 'telangana'],
      prompt: `A rocket sled starts with velocity u = ${u} m/s and accelerates uniformly at a = ${a} m/s² for t = ${t} s. Find its final velocity v.`,
      formula: `v = u + at`,
      options,
      correctIndex,
      hint: 'Use the first equation of kinematics: v = u + at.',
      explanation: `v = ${u} + (${a} × ${t}) = ${u} + ${a * t} = ${v} m/s.`,
      difficulty: 2,
    };
  }

  if (subject === 'science' && grade <= 5) {
    const facts: Array<[string, string, string[], string, string]> = [
      ['Which animal lives in water?', 'Fish', ['Crow', 'Cow', 'Cat'], 'It has fins and gills.', 'Fish live in water and breathe through gills.'],
      ['We get wool mainly from:', 'Sheep', ['Hens', 'Cows for milk only', 'Frogs'], 'A farm animal with a thick coat.', 'Sheep give us wool.'],
      ['Ice is water in which state?', 'Solid', ['Liquid', 'Gas', 'Plasma'], 'It keeps its shape.', 'Ice is the solid state of water.'],
      ['Which of these can float on water?', 'A dry leaf', ['An iron nail', 'A stone', 'A metal spoon'], 'Light objects often float.', 'A dry leaf is light and can float.'],
    ];
    const [prompt, correct, distractors, hint, explanation] = facts[randInt(0, facts.length - 1)];
    const { options, correctIndex } = shuffleWithCorrect(correct, distractors);
    return {
      id: uid,
      subject: 'science',
      grades: [1, 5],
      boards: ['cbse', 'icse', 'telangana'],
      prompt,
      options,
      correctIndex,
      hint,
      explanation,
      difficulty: 1,
    };
  }

  if (subject === 'chemistry' && grade >= 6) {
    const symbols: Array<[string, string]> = [
      ['Sodium', 'Na'],
      ['Potassium', 'K'],
      ['Iron', 'Fe'],
      ['Copper', 'Cu'],
      ['Silver', 'Ag'],
      ['Gold', 'Au'],
      ['Calcium', 'Ca'],
      ['Chlorine', 'Cl'],
    ];
    const [name, symbol] = symbols[randInt(0, symbols.length - 1)];
    const wrong = symbols.filter((s) => s[1] !== symbol).map((s) => s[1]);
    const { options, correctIndex } = shuffleWithCorrect(symbol, [wrong[0], wrong[1], wrong[2]]);
    return {
      id: uid,
      subject: 'chemistry',
      grades: [6, 12],
      boards: ['cbse', 'icse', 'telangana'],
      prompt: `What is the chemical symbol for ${name}?`,
      options,
      correctIndex,
      hint: 'Use the standard periodic-table symbol.',
      explanation: `${name} has the symbol ${symbol}.`,
      difficulty: grade >= 9 ? 2 : 1,
    };
  }

  if (subject === 'biology' && grade >= 6) {
    const facts: Array<[string, string, string[], string, string]> = [
      ['Which organ pumps blood?', 'Heart', ['Lungs', 'Kidney', 'Liver'], 'It beats throughout life.', 'The heart pumps blood.'],
      ['Green plants prepare food by:', 'Photosynthesis', ['Respiration only', 'Transpiration only', 'Digestion'], 'They use sunlight, water, and CO₂.', 'Photosynthesis makes glucose in green plants.'],
      ['The basic unit of life is the:', 'Cell', ['Tissue', 'Organ', 'Organism'], 'All living things are made of these.', 'The cell is the basic unit of life.'],
      ['Which gas do we breathe out in larger amounts than we breathe in?', 'Carbon dioxide', ['Oxygen', 'Nitrogen', 'Hydrogen'], 'It is a product of respiration.', 'We exhale more carbon dioxide than we inhale.'],
    ];
    const [prompt, correct, distractors, hint, explanation] = facts[randInt(0, facts.length - 1)];
    const { options, correctIndex } = shuffleWithCorrect(correct, distractors);
    return {
      id: uid,
      subject: 'biology',
      grades: [6, 12],
      boards: ['cbse', 'icse', 'telangana'],
      prompt,
      options,
      correctIndex,
      hint,
      explanation,
      difficulty: 1,
    };
  }

  if (subject === 'english') {
    if (grade <= 5) {
      const pairs: Array<[string, string, string[]]> = [
        ['happy', 'sad', ['glad', 'joyful', 'merry']],
        ['big', 'small', ['large', 'huge', 'giant']],
        ['day', 'night', ['noon', 'morning', 'dawn']],
        ['fast', 'slow', ['quick', 'rapid', 'swift']],
      ];
      const [word, opposite, distractors] = pairs[randInt(0, pairs.length - 1)];
      const { options, correctIndex } = shuffleWithCorrect(opposite, distractors);
      return {
        id: uid,
        subject: 'english',
        grades: [1, 5],
        boards: ['cbse', 'icse', 'telangana'],
        prompt: `Choose the opposite of "${word}":`,
        options,
        correctIndex,
        hint: 'Think of the word that means the reverse.',
        explanation: `The opposite of ${word} is ${opposite}.`,
        difficulty: 1,
      };
    }
    const pairs: Array<[string, string, string[]]> = [
      ['brave', 'courageous', ['afraid', 'timid', 'weak']],
      ['ancient', 'old', ['modern', 'new', 'fresh']],
      ['assist', 'help', ['hinder', 'stop', 'block']],
      ['silent', 'quiet', ['noisy', 'loud', 'rowdy']],
    ];
    const [word, synonym, distractors] = pairs[randInt(0, pairs.length - 1)];
    const { options, correctIndex } = shuffleWithCorrect(synonym, distractors);
    return {
      id: uid,
      subject: 'english',
      grades: [6, 12],
      boards: ['cbse', 'icse', 'telangana'],
      prompt: `Choose the synonym of "${word}":`,
      options,
      correctIndex,
      hint: 'A synonym has a similar meaning.',
      explanation: `${synonym} is a synonym of ${word}.`,
      difficulty: 1,
    };
  }

  return null;
}
