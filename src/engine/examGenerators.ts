import type { QuizQuestion, SubjectId } from '../types/game';
import { boardsForExamBank, examBankForTrack, type ExamBankId } from './examBanks';
import { chapterIdForConcept, poolKeyFor, rngFor, shuffleWithRng, type PoolQuery } from './questionPools';
import { stampQuestionTags } from './questionTags';

type Draft = Omit<QuizQuestion, 'id' | 'subject' | 'grades' | 'boards' | 'difficulty' | 'conceptId'>;

function optionsFrom(rng: () => number, correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors.filter((item) => item !== correct)]));
  while (unique.length < 4) unique.push(`${correct} (${unique.length})`);
  const mixed = shuffleWithRng(rng, unique.slice(0, 4));
  return { options: mixed, correctIndex: mixed.indexOf(correct) };
}

function taggedExam(bank: ExamBankId, query: PoolQuery, index: number, fields: Draft): QuizQuestion {
  return stampQuestionTags({
    id: `draft-${index}`,
    subject: query.subject,
    chapterId: fields.chapterId ?? query.chapterId ?? chapterIdForConcept(query.conceptId, query.grade, query.subject),
    conceptId: query.conceptId,
    grades: [1, 12],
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

/** Unique positive integers so each index produces different wording. */
function vals(index: number, salt: number): { a: number; b: number; c: number; d: number } {
  return {
    a: 5 + index,
    b: 3 + ((index * 5 + salt * 2) % 15),
    c: 2 + ((index * 7 + salt * 3) % 11),
    d: 4 + ((index + salt) % 7),
  };
}

function mathDraft(bank: ExamBankId, index: number, rng: () => number): Draft {
  const { a, b, c, d } = vals(index, bank.length + 1);
  const kind = index % 6;
  const product = a * b;
  const sum = a + b + c;
  const term = a + (d - 1) * c;
  const root = 5 + index;
  const square = root * root;

  const pack = (prompt: string, formula: string, correct: string, distractors: string[], hint: string, explanation: string): Draft => {
    const { options, correctIndex } = optionsFrom(rng, correct, distractors);
    return { prompt, formula, options, correctIndex, hint, explanation };
  };

  if (bank === 'eamcet') {
    if (kind === 0) return pack(`TS EAMCET engineering maths: a coil records ${a} turns and a current factor of ${b}. What product is logged?`, `${a}\\times${b}`, `${product}`, [`${product + 1}`, `${a + b}`, `${product - 1}`], 'Multiply the two logged values.', `${a} × ${b} = ${product}.`);
    if (kind === 1) return pack(`On a Telangana EAMCET workshop sheet, rod lengths are ${a} mm, ${b} mm, and ${c} mm. What total length is cut?`, `${a}+${b}+${c}`, `${sum}`, [`${sum + 2}`, `${product}`, `${sum - 1}`], 'Add the three rod lengths.', `${sum} mm.`);
    if (kind === 2) return pack(`EAMCET coordinate geometry: a square machine plate has area ${square} cm². What is its positive side length?`, `x^{2}=${square}`, `${root}`, [`${root + 1}`, `${square}`, `${root - 1}`], 'Take the positive square root.', `${root} cm.`);
    if (kind === 3) return pack(`EAMCET sequences: a lathe speed starts at ${a} rpm and rises by ${c} rpm each stage. What is the speed at stage ${d}?`, `${a}+(${d}-1)\\times${c}`, `${term}`, [`${term + c}`, `${a * d}`, `${term - 1}`], 'Use the arithmetic nth-term rule.', `Stage ${d} is ${term} rpm.`);
    if (kind === 4) {
      const fee = 35 + a * 4;
      const count = 2 + (index % 5);
      return pack(`An EAMCET desk sells one formula booklet for ₹${fee}. What is the cost of ${count} booklets?`, `${fee}\\times${count}`, `₹${fee * count}`, [`₹${fee}`, `₹${fee * count + fee}`, `₹${fee * count - 1}`], 'Multiply price by booklet count.', `₹${fee * count}.`);
    }
    return pack(`EAMCET percentage: ${10 + (index % 7) * 5}% of ${20 + a} polished samples pass. How many samples pass?`, `${10 + (index % 7) * 5}\\%\\times${20 + a}`, `${Math.round(((10 + (index % 7) * 5) / 100) * (20 + a))}`, [`${20 + a}`, `${a}`, `${Math.round(((10 + (index % 7) * 5) / 100) * (20 + a)) + 2}`], 'Convert the percent to a part of the sample count.', 'Use percent of the sample count.');
  }

  if (bank === 'jee-main') {
    if (kind === 0) return pack(`NTA JEE Main numerical value: scale factors ${a} and ${b} are multiplied. What is the product?`, `${a}\\times${b}`, `${product}`, [`${product + 2}`, `${a + b}`, `${product - 2}`], 'Enter the exact product.', `${product}.`);
    if (kind === 1) {
      const disc = b * b + 4 * a;
      return pack(`JEE Main algebra: for x² + ${b}x − ${a} = 0, what is the discriminant?`, `${b}^{2}+4\\times${a}`, `${disc}`, [`${disc + 1}`, `${b * b}`, `${4 * a}`], 'D = b² − 4ac with c negative.', `${disc}.`);
    }
    if (kind === 2) return pack(`JEE Main sequence: an AP starts at ${a} with common difference ${c}. What is term ${d}?`, `${a}+(${d}-1)${c}`, `${term}`, [`${term + 1}`, `${a + d}`, `${term - c}`], 'nth term = a + (n−1)d.', `${term}.`);
    if (kind === 3) return pack(`JEE Main: find the positive root of x² = ${square}.`, `x^{2}=${square}`, `${root}`, [`${root + 2}`, `${square}`, `${root + 1}`], 'Take the positive square root.', `${root}.`);
    if (kind === 4) {
      const mod = product % (c + 3);
      return pack(`JEE Main remainder: evaluate (${a} × ${b}) mod ${c + 3}.`, `(${a}\\times${b})\\bmod${c + 3}`, `${mod}`, [`${mod + 1}`, `${a}`, `${c}`], 'Multiply, then take the remainder.', `${mod}.`);
    }
    const avg = Math.round(sum / 3);
    return pack(`JEE Main statistics: the mean of ${a}, ${b}, and ${c}, rounded to the nearest integer, is:`, `(${a}+${b}+${c})/3`, `${avg}`, [`${avg + 1}`, `${sum}`, `${a}`], 'Add and divide by 3.', `${avg}.`);
  }

  if (bank === 'jee-advanced') {
    if (kind === 0) {
      const value = a * a - b * b;
      return pack(`JEE Advanced: evaluate the difference of squares ${a}² − ${b}².`, `${a}^{2}-${b}^{2}`, `${value}`, [`${a * a + b * b}`, `${a - b}`, `${value + 1}`], 'Square each integer, then subtract.', `${value}.`);
    }
    if (kind === 1) {
      const det = a * d - b * c;
      return pack(`JEE Advanced matrices: determinant of [[${a}, ${b}], [${c}, ${d}]] is:`, `${a * d}-${b * c}`, `${det}`, [`${det + 1}`, `${a * d}`, `${b * c}`], 'ad − bc.', `${det}.`);
    }
    if (kind === 2) {
      const choose = (a * (a - 1)) / 2;
      return pack(`JEE Advanced combinatorics: how many ways can 2 rooms be chosen from ${a} project rooms?`, `C(${a},2)`, `${choose}`, [`${a}`, `${a * a}`, `${choose + 1}`], 'n(n−1)/2.', `${choose}.`);
    }
    if (kind === 3) {
      const integ = (a * a) / 2;
      const shown = Number.isInteger(integ) ? `${integ}` : `${a * a}/2`;
      return pack(`JEE Advanced calculus: evaluate the integral of x from 0 to ${a}.`, `\\int_0^{${a}} x dx`, shown, [`${a}`, `${a * a}`, `${a + 2}`], 'Antiderivative of x is x²/2.', shown);
    }
    if (kind === 4) return pack(`JEE Advanced: compute ${a} × ${b} + ${c}.`, `${a}\\times${b}+${c}`, `${product + c}`, [`${product}`, `${sum}`, `${product + c + 1}`], 'Multiply, then add.', `${product + c}.`);
    const doubles = Math.min(d, 4);
    const grown = a * 2 ** doubles;
    return pack(`JEE Advanced growth: ${a} doubles ${doubles} times. What is the result?`, `${a}\\times2^{${doubles}}`, `${grown}`, [`${grown / 2}`, `${a * doubles}`, `${grown + 1}`], 'Multiply by 2 once per doubling.', `${grown}.`);
  }

  if (bank === 'iit') {
    if (kind === 0) return pack(`IIT institute tutorial: scale a design load of ${a} by safety factor ${b}. What scaled load is obtained?`, `${a}\\times${b}`, `${product}`, [`${product + 3}`, `${a + b}`, `${product - 3}`], 'Multiply load by the safety factor.', `${product}.`);
    if (kind === 1) return pack(`IIT hostel workshop: steel rods measure ${a} cm, ${b} cm, and ${c} cm. What combined length is cut?`, `${a}+${b}+${c}`, `${sum}`, [`${sum + 3}`, `${product}`, `${c}`], 'Add the three lengths.', `${sum} cm.`);
    if (kind === 2) return pack(`IIT design studio: a square solar tile has area ${square} cm². What side length is required?`, `s^{2}=${square}`, `${root}`, [`${root + 1}`, `${square}`, `${Math.max(1, root - 2)}`], 'Side is the square root of area.', `${root} cm.`);
    if (kind === 3) return pack(`IIT lab timetable: seminar numbers start at ${a} and rise by ${c}. What number is seminar ${d}?`, `${a}+(${d}-1)${c}`, `${term}`, [`${term + 2}`, `${a * d}`, `${term - 2}`], 'Use the arithmetic sequence rule.', `${term}.`);
    if (kind === 4) {
      const fee = 80 + a * 3;
      const count = 3 + (index % 4);
      return pack(`An IIT outreach kit costs ₹${fee}. What is the bill for ${count} kits?`, `${fee}\\times${count}`, `₹${fee * count}`, [`₹${fee}`, `₹${fee * count + fee}`, `₹${fee * count - 2}`], 'Multiply kit price by kit count.', `₹${fee * count}.`);
    }
    return pack(`IIT shop-floor check: ${a} batches of ${b} chips are made and ${c} chips fail. How many chips remain?`, `${a}\\times${b}-${c}`, `${product - c}`, [`${product}`, `${product - c + 1}`, `${a}`], 'Find the total, then subtract failures.', `${product - c}.`);
  }

  if (bank === 'jee') {
    if (kind % 2 === 0) return pack(`Mixed JEE revision: multiply matrix scales ${a} and ${b}. What value is correct?`, `${a}\\times${b}`, `${product}`, [`${product + 4}`, `${a + b}`, `${product - 4}`], 'Multiply the two scales.', `${product}.`);
    return pack(`JEE warm-up components ${a}, ${b}, and ${c} are added. What is their sum?`, `${a}+${b}+${c}`, `${sum}`, [`${sum + 2}`, `${product}`, `${sum - 2}`], 'Add the three components.', `${sum}.`);
  }

  if (bank === 'neet') {
    if (kind % 2 === 0) return pack(`NEET dosage arithmetic: one tablet is ${a} mg and ${b} tablets are given. How many milligrams is that?`, `${a}\\times${b}`, `${product} mg`, [`${a} mg`, `${product + 2} mg`, `${b} mg`], 'Multiply tablet strength by tablet count.', `${product} mg.`);
    return pack(`NEET data table: clinic trays hold ${a}, ${b}, and ${c} samples. How many samples are there altogether?`, `${a}+${b}+${c}`, `${sum}`, [`${sum + 1}`, `${product}`, `${a}`], 'Add the three tray counts.', `${sum}.`);
  }

  if (bank === 'sat') {
    if (kind === 0) return pack(`SAT Math: a store sells ${a} packs with ${b} pencils in each pack. How many pencils is that?`, `${a}\\times${b}`, `${product}`, [`${product + 5}`, `${a + b}`, `${a}`], 'Multiply packs by pencils per pack.', `${product}.`);
    if (kind === 1) return pack(`SAT problem solving: a printer starts with ${40 + a} sheets and uses ${b}. How many sheets remain?`, `${40 + a}-${b}`, `${40 + a - b}`, [`${40 + a}`, `${b}`, `${40 + a - b + 2}`], 'Subtract the used sheets.', `${40 + a - b}.`);
    if (kind === 2) return pack(`SAT data: three clubs report ${a}, ${b}, and ${c} members. What is the combined membership?`, `${a}+${b}+${c}`, `${sum}`, [`${sum + 2}`, `${product}`, `${c}`], 'Add the three club sizes.', `${sum}.`);
    return pack(`SAT ratios: a recipe uses ${a} cups of oats for ${b} servings, and the same rate is kept. How many cups are needed for ${b} servings?`, `${a}`, `${a}`, [`${b}`, `${a + b}`, `${product}`], 'The item already states cups for those servings.', `${a} cups.`);
  }

  if (bank === 'act') {
    if (kind % 2 === 0) return pack(`ACT mathematics: a recipe uses ${a} cups of grain for each of ${b} trays. How many cups are needed?`, `${a}\\times${b}`, `${product}`, [`${product + 2}`, `${a + b}`, `${b}`], 'Multiply cups per tray by tray count.', `${product}.`);
    return pack(`ACT: a hike covers ${a} miles before lunch and ${b} miles after. How many miles is the hike?`, `${a}+${b}`, `${a + b}`, [`${product}`, `${a}`, `${a + b + 1}`], 'Add the two hike parts.', `${a + b} miles.`);
  }

  if (bank === 'ap') {
    if (kind % 2 === 0) return pack(`AP Calculus related-rates arithmetic: a rectangle is ${a} units by ${b} units. What is the area?`, `${a}\\times${b}`, `${product}`, [`${product + 6}`, `${sum}`, `${a}`], 'Area is length times width.', `${product}.`);
    return pack(`AP Calculus: if f(x) = x², what is f'(${a})?`, `2\\times${a}`, `${2 * a}`, [`${a}`, `${a * a}`, `${2 * a + 1}`], 'The derivative of x² is 2x.', `${2 * a}.`);
  }

  if (bank === 'gcse') {
    if (kind % 2 === 0) return pack(`GCSE Mathematics: a cinema row has ${a} seats and there are ${b} identical rows. How many seats is that?`, `${a}\\times${b}`, `${product}`, [`${product + 3}`, `${a + b}`, `${a}`], 'Multiply seats per row by rows.', `${product} seats.`);
    return pack(`GCSE money: ${b} identical tickets cost £${a} each. What is the total cost?`, `${a}\\times${b}`, `£${product}`, [`£${a}`, `£${product + 2}`, `£${b}`], 'Multiply ticket price by ticket count.', `£${product}.`);
  }

  if (bank === 'a-level') {
    if (kind % 2 === 0) return pack(`A-level Mathematics: a binomial step needs the product ${a} × ${b}. What is that product?`, `${a}\\times${b}`, `${product}`, [`${product + 7}`, `${sum}`, `${b}`], 'Multiply the two integers.', `${product}.`);
    return pack(`A-level Pure: evaluate ${a}² + ${b}.`, `${a}^{2}+${b}`, `${a * a + b}`, [`${a * a}`, `${product}`, `${a + b}`], 'Square first, then add.', `${a * a + b}.`);
  }

  if (bank === 'psle') {
    if (kind % 2 === 0) return pack(`PSLE Mathematics: Mei has ${a} stickers and buys ${b} more. How many stickers does she have now?`, `${a}+${b}`, `${a + b}`, [`${product}`, `${a}`, `${a + b + 1}`], 'Add the stickers she buys.', `${a + b}.`);
    return pack(`PSLE: there are ${a} boxes with ${b} crayons in each box. How many crayons are there?`, `${a}\\times${b}`, `${product}`, [`${a + b}`, `${product + 1}`, `${b}`], 'Multiply boxes by crayons per box.', `${product}.`);
  }

  if (bank === 'o-level') {
    if (kind % 2 === 0) return pack(`Singapore-Cambridge O-level: a school orders ${a} cartons with ${b} science logs each. How many logs arrive?`, `${a}\\times${b}`, `${product}`, [`${product + 2}`, `${sum}`, `${a}`], 'Multiply cartons by logs per carton.', `${product}.`);
    return pack(`O-level: three measured delays are ${a} min, ${b} min, and ${c} min. What is their total delay?`, `${a}+${b}+${c}`, `${sum}`, [`${sum + 3}`, `${product}`, `${c}`], 'Add the three delays.', `${sum} min.`);
  }

  if (bank === 'gaokao') {
    if (kind % 2 === 0) return pack(`Gaokao mathematics: a factory packs ${a} crates with ${b} sensors each. How many sensors is that?`, `${a}\\times${b}`, `${product}`, [`${product + 8}`, `${sum}`, `${a}`], 'Multiply crates by sensors per crate.', `${product}.`);
    return pack(`Gaokao function item: evaluate ${a}² − ${b}.`, `${a}^{2}-${b}`, `${a * a - b}`, [`${a * a}`, `${product}`, `${a - b}`], 'Square first, then subtract.', `${a * a - b}.`);
  }

  if (kind % 2 === 0) return pack(`Common Test for University Admissions: a seminar orders ${a} packs of ${b} answer sheets. How many sheets is that?`, `${a}\\times${b}`, `${product}`, [`${product + 4}`, `${sum}`, `${b}`], 'Multiply packs by sheets per pack.', `${product}.`);
  return pack(`Common Test mathematics: three club fees, in hundreds of yen, are ${a}, ${b}, and ${c}. What is their sum?`, `${a}+${b}+${c}`, `${sum}`, [`${sum + 2}`, `${product}`, `${a}`], 'Add the three fee numbers.', `${sum}.`);
}

const SCIENCE_STEMS: Record<ExamBankId, Record<string, string[]>> = {
  eamcet: {
    physics: [
      'TS EAMCET physics set {n}: a {a} kg tool cart speeds up at {b} m/s². What net force acts?',
      'EAMCET unit check {n}: electric current is measured in which SI unit?',
      'EAMCET optics {n}: on a plane mirror, the angle of incidence equals which angle?',
    ],
    chemistry: [
      'EAMCET chemistry {n}: atomic number counts which nuclear particles?',
      'EAMCET pH set {n}: a rinse with pH {p} is best described as:',
      'EAMCET bonding {n}: NaCl is the formula for which compound?',
    ],
    biology: [
      'EAMCET biology {n}: which organelle is called the powerhouse of the cell?',
      'EAMCET {n}: photosynthesis in green cells occurs mainly in:',
    ],
    science: [
      'EAMCET science {n}: chlorophyll mainly helps plants to do what?',
      'EAMCET {n}: which change of state turns liquid water into ice?',
    ],
    english: [
      'EAMCET English {n}: choose the correct spelling of the bright sky streak.',
      'EAMCET verbal {n}: choose the synonym of rapid.',
    ],
    math: [],
  },
  jee: {
    physics: ['JEE mixed physics {n}: a {a} kg block accelerates at {b} m/s². What net force is required?'],
    chemistry: ['JEE mixed chemistry {n}: the common name of NaCl is:'],
    biology: ['JEE mixed life science {n}: DNA in a eukaryotic cell is stored mainly in the:'],
    science: ['JEE mixed science {n}: which planet is famous for bright rings?'],
    english: ['JEE mixed English {n}: choose the synonym of brief.'],
    math: [],
  },
  'jee-main': {
    physics: [
      'JEE Main numerical {n}: find the net force on a {a} kg crate accelerating at {b} m/s².',
      'JEE Main {n}: kinetic energy depends on mass and the square of:',
      'JEE Main electrostatics {n}: like charges do what to each other?',
    ],
    chemistry: [
      'JEE Main {n}: the modern periodic table is arranged mainly by increasing:',
      'JEE Main mole set {n}: {a} moles of a monatomic gas contain how many Avogadro counts of atoms?',
    ],
    biology: ['JEE Main optional biology {n}: photosynthesis occurs mainly in:'],
    science: ['JEE Main general science {n}: water boils near 100 °C at which pressure?'],
    english: ['JEE Main aptitude English {n}: choose the antonym of scarce.'],
    math: [],
  },
  'jee-advanced': {
    physics: [
      'JEE Advanced mechanics {n}: a {a} kg slider gains {b} m/s². What net force produces that?',
      'JEE Advanced {n}: with no external impulse, which quantity is conserved?',
      'JEE Advanced waves {n}: frequency times wavelength equals:',
    ],
    chemistry: [
      'JEE Advanced {n}: a buffer resists pH change because it contains:',
      'JEE Advanced organic {n}: an alkane with {k} carbons has how many hydrogens?',
    ],
    biology: ['JEE Advanced optional biology {n}: Mendel’s pea work founded which field?'],
    science: ['JEE Advanced general science {n}: absolute zero is 0 on which scale?'],
    english: ['JEE Advanced usage {n}: which word means a careful logical argument?'],
    math: [],
  },
  iit: {
    physics: [
      'IIT undergraduate lab {n}: a {a} kg rover model accelerates at {b} m/s². What thrust matches that?',
      'IIT colloquium {n}: which law states that every action has an equal opposite reaction?',
    ],
    chemistry: [
      'IIT chemistry tutorial {n}: which particle carries a negative charge?',
      'IIT balancing {n}: a balanced equation conserves which particles?',
    ],
    biology: ['IIT bioscience elective {n}: ribosomes are the site of:'],
    science: ['IIT science outreach {n}: which listed source is renewable?'],
    english: ['IIT communication {n}: choose the noun in the rover sentence.'],
    math: [],
  },
  neet: {
    physics: [
      'NEET physics {n}: a {a} kg hospital trolley accelerates at {b} m/s². What net force is applied?',
      'NEET optics of the eye {n}: the lens mainly helps to:',
      'NEET waves {n}: sound needs which kind of medium?',
    ],
    chemistry: [
      'NEET chemistry {n}: the pH of human blood is slightly:',
      'NEET {n}: haemoglobin contains which metal ion?',
      'NEET organic {n}: an alkane with {k} carbons has how many hydrogens?',
    ],
    biology: [
      'NEET {n}: the functional unit of the kidney is the:',
      'NEET endocrinology {n}: insulin is secreted by the:',
      'NEET circulation {n}: double circulation means blood passes through the heart:',
      'NEET evolution {n}: natural selection was proposed by:',
    ],
    science: ['NEET {n}: which blood cells help fight infection?'],
    english: ['NEET English {n}: choose the correct plural of nucleus.'],
    math: [],
  },
  sat: {
    physics: ['SAT physical-science set {n}: a {a} kg crate accelerates at {b} m/s². What net force is that?'],
    chemistry: ['SAT science {n}: table salt is mostly which compound?'],
    biology: ['SAT science reading {n}: plants take in carbon dioxide mainly through:'],
    science: ['SAT science {n}: a hypothesis is best described as:'],
    english: [
      'SAT Writing {n}: which choice completes “The comet _____ past the ridge”?',
      'SAT vocabulary {n}: choose the most precise synonym of rapid.',
    ],
    math: [],
  },
  act: {
    physics: ['ACT science reasoning {n}: a cart of mass {a} kg speeds up at {b} m/s². What net force is reported?'],
    chemistry: ['ACT science {n}: an acid turns blue litmus which colour?'],
    biology: ['ACT science {n}: a tissue is a group of similar:'],
    science: [
      'ACT science {n}: a control group is used mainly to:',
      'ACT {n}: the independent variable is the one that is:',
    ],
    english: [
      'ACT English {n}: choose the correctly punctuated possessive for one student’s notes.',
      'ACT rhetoric {n}: which transition best shows contrast?',
    ],
    math: [],
  },
  ap: {
    physics: [
      'AP Physics 1 set {n}: a {a} kg cart accelerates at {b} m/s². What net force acts?',
      'AP Physics {n}: gravitational field strength near Earth is about:',
    ],
    chemistry: [
      'AP Chemistry {n}: a catalyst speeds a reaction by lowering:',
      'AP Chemistry {n}: Avogadro’s number counts particles in one:',
    ],
    biology: [
      'AP Biology {n}: the molecule that carries genetic instructions is:',
      'AP Biology {n}: enzymes are biological:',
    ],
    science: ['AP Environmental Science {n}: biodiversity means:'],
    english: ['AP English Language {n}: an author’s tone is best inferred from:'],
    math: [],
  },
  gcse: {
    physics: [
      'GCSE Physics {n}: a {a} kg trolley accelerates at {b} m/s². What resultant force acts?',
      'GCSE {n}: the unit of electrical resistance is the:',
    ],
    chemistry: [
      'GCSE Chemistry {n}: the chemical symbol for potassium is:',
      'GCSE {n}: a Group 1 element is an:',
    ],
    biology: [
      'GCSE Biology {n}: the basic unit of life is the:',
      'GCSE {n}: gas exchange in leaves happens mainly through:',
    ],
    science: ['GCSE Combined Science {n}: which listed source is renewable?'],
    english: [
      'GCSE English Language {n}: choose the verb in “The tide lifts the boat.”',
      'GCSE spelling {n}: which is the British spelling for a leaf hue?',
    ],
    math: [],
  },
  'a-level': {
    physics: [
      'A-level Physics {n}: find the net force on a {a} kg body with acceleration {b} m/s².',
      'A-level {n}: in simple harmonic motion, acceleration is directed:',
    ],
    chemistry: [
      'A-level Chemistry {n}: a nucleophile donates:',
      'A-level {n}: first ionisation energy removes one:',
    ],
    biology: ['A-level Biology {n}: ATP is best described as an:'],
    science: ['A-level science {n}: a control variable is kept:'],
    english: ['A-level English {n}: a metaphor compares two things:'],
    math: [],
  },
  psle: {
    physics: [
      'PSLE Science {n}: which force pulls objects towards the Earth?',
      'PSLE motion {n}: a toy car travels {a} m in one trial. How far does it travel?',
    ],
    chemistry: ['PSLE Science {n}: ice melting into water is a:'],
    biology: ['PSLE {n}: plants make food using sunlight in which process?'],
    science: [
      'PSLE Science {n}: which organ pumps blood around the body?',
      'PSLE {n}: which sense organ detects light?',
    ],
    english: [
      'PSLE English {n}: choose the opposite of ancient.',
      'PSLE grammar {n}: which word is an adjective in “The bright comet zooms”?',
    ],
    math: [],
  },
  'o-level': {
    physics: [
      'O-level Physics {n}: a {a} kg box is given acceleration {b} m/s². What resultant force is needed?',
      'O-level {n}: light travels fastest in:',
    ],
    chemistry: [
      'O-level Chemistry {n}: the uncharged particle in an atom is the:',
      'O-level {n}: acids have pH values:',
    ],
    biology: ['O-level Biology {n}: chlorophyll is found in:'],
    science: ['O-level science {n}: condensation changes water vapour into:'],
    english: ['O-level English {n}: choose the conjunction in “We waited because the bus was late.”'],
    math: [],
  },
  gaokao: {
    physics: [
      'Gaokao physics {n}: a {a} kg slider accelerates at {b} m/s². What net force acts?',
      'Gaokao {n}: electric potential difference is measured in:',
    ],
    chemistry: [
      'Gaokao chemistry {n}: the chemical formula of water is:',
      'Gaokao {n}: oxidation involves:',
    ],
    biology: ['Gaokao biology {n}: meiosis produces cells with:'],
    science: ['Gaokao science {n}: Earth moves around the Sun in a path called an:'],
    english: ['Gaokao English {n}: choose the correct article before honest.'],
    math: [],
  },
  'japan-common-test': {
    physics: [
      'Common Test physics {n}: a {a} kg cart accelerates at {b} m/s². What net force is required?',
      'Common Test {n}: in a vacuum, light travels:',
    ],
    chemistry: [
      'Common Test chemistry {n}: a substance made of only one kind of atom is an:',
      'Common Test {n}: pH 7 is:',
    ],
    biology: ['Common Test biology {n}: the brain and spinal cord belong to the:'],
    science: ['Common Test science {n}: seasons on Earth are caused mainly by:'],
    english: ['Common Test English {n}: choose the past tense of write.'],
    math: [],
  },
};

function fillStem(stem: string, index: number, a: number, b: number): string {
  const p = 2 + (index % 4);
  const k = 1 + (index % 6);
  return stem
    .replaceAll('{n}', String(index + 1))
    .replaceAll('{a}', String(a))
    .replaceAll('{b}', String(b))
    .replaceAll('{p}', String(p))
    .replaceAll('{k}', String(k));
}

function scienceAnswer(bank: ExamBankId, subject: SubjectId, stem: string, a: number, b: number, index: number): {
  correct: string;
  distractors: string[];
  hint: string;
  explanation: string;
  formula?: string;
} {
  const force = a * b;
  if (stem.includes('net force') || stem.includes('resultant force') || stem.includes('thrust')) {
    return { correct: `${force} N`, distractors: [`${a} N`, `${b} N`, `${force + 1} N`], hint: 'Use F = ma.', explanation: `${a} × ${b} = ${force} N.`, formula: `${a}\\times${b}` };
  }
  if (stem.includes('SI unit') || stem.includes('current is measured')) {
    return { correct: 'Ampere', distractors: ['Volt', 'Ohm', 'Watt'], hint: 'Current uses amperes.', explanation: 'The ampere measures current.' };
  }
  if (stem.includes('angle of incidence')) {
    return { correct: 'Angle of reflection', distractors: ['Angle of refraction', '90 degrees always', 'Zero always'], hint: 'Measure from the normal.', explanation: 'Incidence equals reflection.' };
  }
  if (stem.includes('atomic number')) {
    return { correct: 'Protons', distractors: ['Neutrons only', 'Shells only', 'Ions only'], hint: 'Atomic number counts protons.', explanation: 'Protons.' };
  }
  if (stem.includes('pH')) {
    if (stem.includes('blood')) return { correct: 'Basic', distractors: ['Strongly acidic', 'Zero', 'Exactly 1'], hint: 'Blood pH is about 7.4.', explanation: 'Slightly basic.' };
    if (stem.includes('pH 7')) return { correct: 'Neutral', distractors: ['Strongly acidic', 'Strongly basic', 'A metal'], hint: 'pH 7 is neutral.', explanation: 'Neutral.' };
    const p = 2 + (index % 4);
    return { correct: p < 7 ? 'Acidic' : 'Basic', distractors: ['A metal', 'A noble gas', 'An alloy'], hint: 'Compare the pH with 7.', explanation: `pH ${p} is ${p < 7 ? 'acidic' : 'basic'}.` };
  }
  if (stem.includes('NaCl') || stem.includes('table salt')) {
    return { correct: 'Sodium chloride', distractors: ['Sodium carbonate', 'Calcium oxide', 'Glucose'], hint: 'Na and Cl.', explanation: 'Sodium chloride.' };
  }
  if (stem.includes('powerhouse')) {
    return { correct: 'Mitochondrion', distractors: ['Ribosome only', 'Cell wall', 'Vacuole only'], hint: 'Mitochondria release usable energy.', explanation: 'Mitochondrion.' };
  }
  if (stem.includes('photosynthesis') && stem.includes('chloroplast') === false && subject !== 'science') {
    return { correct: 'Chloroplasts', distractors: ['Ribosomes only', 'Vacuoles only', 'Bones'], hint: 'Chloroplasts hold chlorophyll.', explanation: 'Chloroplasts.' };
  }
  if (stem.includes('chlorophyll mainly') || stem.includes('make food using sunlight')) {
    return { correct: stem.includes('process') ? 'Photosynthesis' : 'Absorb light for photosynthesis', distractors: ['Pump blood', 'Digest protein', 'Store urine'], hint: 'Plants use light to make food.', explanation: 'Photosynthesis uses light.' };
  }
  if (stem.includes('liquid water into ice')) {
    return { correct: 'Freezing', distractors: ['Melting', 'Boiling', 'Evaporation'], hint: 'Ice forms when water loses heat.', explanation: 'Freezing.' };
  }
  if (stem.includes('spelling of the bright')) {
    return { correct: 'meteor', distractors: ['meetior', 'metreor', 'meeteor'], hint: 'A meteor streaks across the sky.', explanation: 'meteor.' };
  }
  if (stem.includes('synonym of rapid') || stem.includes('synonym of brief')) {
    return stem.includes('brief')
      ? { correct: 'short', distractors: ['lengthy', 'noisy', 'heavy'], hint: 'Brief means short.', explanation: 'short.' }
      : { correct: 'swift', distractors: ['late', 'dull', 'heavy'], hint: 'Rapid means fast.', explanation: 'swift.' };
  }
  if (stem.includes('famous for bright rings')) {
    return { correct: 'Saturn', distractors: ['Mercury', 'Venus', 'Mars'], hint: 'Saturn has bright rings.', explanation: 'Saturn.' };
  }
  if (stem.includes('DNA')) {
    return stem.includes('genetic')
      ? { correct: 'DNA', distractors: ['Glucose only', 'Starch only', 'Oxygen'], hint: 'Genes are DNA.', explanation: 'DNA.' }
      : { correct: 'Nucleus', distractors: ['Cell wall only', 'Flagellum only', 'Capsule only'], hint: 'DNA sits in the nucleus.', explanation: 'Nucleus.' };
  }
  if (stem.includes('kinetic energy')) {
    return { correct: 'Speed', distractors: ['Colour', 'Name of the body', 'Label only'], hint: 'KE = ½mv².', explanation: 'Speed.' };
  }
  if (stem.includes('like charges')) {
    return { correct: 'Repel', distractors: ['Always attract', 'Have zero force always', 'Cancel mass'], hint: 'Same signs repel.', explanation: 'Repel.' };
  }
  if (stem.includes('periodic table')) {
    return { correct: 'Atomic number', distractors: ['Colour', 'Melting-point names', 'Discoverer birthday'], hint: 'Modern tables use atomic number.', explanation: 'Atomic number.' };
  }
  if (stem.includes('Avogadro counts')) {
    return { correct: `${a}`, distractors: [`${a + 1}`, '1 always', `${a * 2}`], hint: 'One mole is one Avogadro count.', explanation: `${a}.` };
  }
  if (stem.includes('100 °C')) {
    return { correct: 'Standard atmospheric pressure', distractors: ['Any pressure', 'Zero gravity only', 'Only in vacuum'], hint: 'Boiling point depends on pressure.', explanation: 'Standard atmospheric pressure.' };
  }
  if (stem.includes('antonym of scarce')) {
    return { correct: 'abundant', distractors: ['rare', 'limited', 'few'], hint: 'Scarce means in short supply.', explanation: 'abundant.' };
  }
  if (stem.includes('conserved')) {
    return { correct: 'Linear momentum', distractors: ['Track colour', 'Clock brand', 'Label ink'], hint: 'No external impulse.', explanation: 'Linear momentum.' };
  }
  if (stem.includes('frequency times wavelength')) {
    return { correct: 'Wave speed', distractors: ['Mass', 'Charge', 'Temperature only'], hint: 'v = fλ.', explanation: 'Wave speed.' };
  }
  if (stem.includes('buffer')) {
    return { correct: 'A weak acid or base and its salt', distractors: ['Only distilled water', 'Only a strong acid', 'Only a metal strip'], hint: 'Buffers pair a weak electrolyte with its salt.', explanation: 'Weak acid or base and its salt.' };
  }
  if (stem.includes('how many hydrogens')) {
    const k = 1 + (index % 6);
    return { correct: `${k * 2 + 2}`, distractors: [`${k}`, `${k * 2}`, `${k + 2}`], hint: 'Alkanes follow 2n+2.', explanation: `${k * 2 + 2}.` };
  }
  if (stem.includes('Mendel')) {
    return { correct: 'Classical genetics', distractors: ['Plate tectonics', 'Optics only', 'Star classification'], hint: 'Mendel studied inheritance.', explanation: 'Classical genetics.' };
  }
  if (stem.includes('absolute zero')) {
    return { correct: 'Kelvin', distractors: ['Celsius only', 'Fahrenheit only', 'pH'], hint: 'Kelvin starts at absolute zero.', explanation: 'Kelvin.' };
  }
  if (stem.includes('logical argument')) {
    return { correct: 'reasoning', distractors: ['rumour', 'rhyme only', 'riddle only'], hint: 'Reasoning is logical thought.', explanation: 'reasoning.' };
  }
  if (stem.includes('equal opposite')) {
    return { correct: "Newton's third law", distractors: ["Ohm's law", "Hooke's law for springs only", "Snell's law"], hint: 'Action-reaction pairs.', explanation: "Newton's third law." };
  }
  if (stem.includes('negative charge')) {
    return { correct: 'Electron', distractors: ['Proton', 'Neutron', 'Nucleus'], hint: 'Electrons are negative.', explanation: 'Electron.' };
  }
  if (stem.includes('conserves which')) {
    return { correct: 'Atom', distractors: ['Beaker', 'Label colour', 'Page number'], hint: 'Atoms are conserved.', explanation: 'Atom.' };
  }
  if (stem.includes('ribosomes')) {
    return { correct: 'Protein synthesis', distractors: ['Photosynthesis only', 'DNA packing only', 'Water storage only'], hint: 'Ribosomes join amino acids.', explanation: 'Protein synthesis.' };
  }
  if (stem.includes('renewable')) {
    return { correct: stem.includes('GCSE') || stem.includes('Wind') ? (bank === 'gcse' ? 'Wind' : 'Sunlight') : 'Sunlight', distractors: ['Coal only', 'Petrol only', 'Plastic waste'], hint: 'Renewable sources are replenished.', explanation: bank === 'gcse' ? 'Wind.' : 'Sunlight.' };
  }
  if (stem.includes('choose the noun')) {
    return { correct: 'rover', distractors: ['maps', 'quickly', 'the'], hint: 'A noun names a thing.', explanation: 'rover.' };
  }
  if (stem.includes('lens mainly')) {
    return { correct: 'Focus light on the retina', distractors: ['Pump blood', 'Digest starch', 'Filter urea'], hint: 'The eye forms an image.', explanation: 'Focus light on the retina.' };
  }
  if (stem.includes('sound needs')) {
    return { correct: 'A material medium', distractors: ['Only vacuum', 'Only empty space', 'Only a magnetic name'], hint: 'Sound is mechanical.', explanation: 'A material medium.' };
  }
  if (stem.includes('haemoglobin') || stem.includes('metal ion')) {
    return { correct: 'Iron', distractors: ['Sodium only', 'Aluminium', 'Lead'], hint: 'Haem uses iron.', explanation: 'Iron.' };
  }
  if (stem.includes('kidney')) {
    return { correct: 'Nephron', distractors: ['Alveolus', 'Neuron only', 'Villus only'], hint: 'Nephrons filter blood.', explanation: 'Nephron.' };
  }
  if (stem.includes('insulin')) {
    return { correct: 'Pancreas', distractors: ['Thyroid only', 'Spleen only', 'Gall bladder only'], hint: 'Beta cells make insulin.', explanation: 'Pancreas.' };
  }
  if (stem.includes('double circulation')) {
    return { correct: 'Twice in one complete circuit', distractors: ['Never', 'Only in insects', 'Only through the skin'], hint: 'Pulmonary and systemic paths.', explanation: 'Twice in one circuit.' };
  }
  if (stem.includes('natural selection')) {
    return { correct: 'Darwin', distractors: ['Mendel only', 'Newton', 'Pasteur'], hint: 'Darwin wrote on origins.', explanation: 'Darwin.' };
  }
  if (stem.includes('fight infection')) {
    return { correct: 'White blood cells', distractors: ['Red cells only', 'Platelets only', 'Plasma only'], hint: 'Leukocytes fight pathogens.', explanation: 'White blood cells.' };
  }
  if (stem.includes('plural of nucleus')) {
    return { correct: 'nuclei', distractors: ['nucleuseses', 'nucleus', 'nucleiing'], hint: 'Nucleus becomes nuclei.', explanation: 'nuclei.' };
  }
  if (stem.includes('carbon dioxide mainly')) {
    return { correct: 'Stomata', distractors: ['Roots only', 'Flowers only', 'Bark only'], hint: 'Stomata are leaf pores.', explanation: 'Stomata.' };
  }
  if (stem.includes('hypothesis')) {
    return { correct: 'A testable proposed explanation', distractors: ['A proven law always', 'A random untested guess', 'A unit of mass'], hint: 'Hypotheses can be tested.', explanation: 'A testable proposed explanation.' };
  }
  if (stem.includes('comet')) {
    return { correct: 'races', distractors: ['race', 'racinged', 'have race'], hint: 'Singular subject takes races.', explanation: 'races.' };
  }
  if (stem.includes('blue litmus')) {
    return { correct: 'Red', distractors: ['Green always', 'Blue still', 'Colourless'], hint: 'Acids redden blue litmus.', explanation: 'Red.' };
  }
  if (stem.includes('similar:')) {
    return { correct: 'Cells', distractors: ['Organs only', 'Planets', 'Rocks'], hint: 'Cells form tissues.', explanation: 'Cells.' };
  }
  if (stem.includes('control group')) {
    return { correct: 'Compare against an unchanged setup', distractors: ['Replace all measurements', 'Hide the hypothesis', 'Remove units'], hint: 'Controls give a baseline.', explanation: 'Compare against an unchanged setup.' };
  }
  if (stem.includes('independent variable')) {
    return { correct: 'Changed on purpose', distractors: ['Never recorded', 'Always the result', 'Only the unit name'], hint: 'Researchers change it.', explanation: 'Changed on purpose.' };
  }
  if (stem.includes('possessive')) {
    return { correct: "student's notes", distractors: ['students notes', "students' note's", "student notes'"], hint: "One student uses student's.", explanation: "student's notes." };
  }
  if (stem.includes('contrast')) {
    return { correct: 'however', distractors: ['similarly', 'also', 'furthermore'], hint: 'However signals contrast.', explanation: 'however.' };
  }
  if (stem.includes('gravitational field')) {
    return { correct: '9.8 N/kg', distractors: ['9.8 kg', '9.8 J only', '9.8 C'], hint: 'g is about 9.8.', explanation: '9.8 N/kg.' };
  }
  if (stem.includes('catalyst')) {
    return { correct: 'Activation energy', distractors: ['Product mass only', 'Atomic number', 'Room labels'], hint: 'Catalysts lower the energy barrier.', explanation: 'Activation energy.' };
  }
  if (stem.includes('Avogadro’s number counts') || stem.includes("Avogadro's number counts")) {
    return { correct: 'Mole', distractors: ['Litre of sand', 'Newton', 'Kelvin degree'], hint: 'A mole uses Avogadro’s number.', explanation: 'Mole.' };
  }
  if (stem.includes('enzymes')) {
    return { correct: 'Catalysts', distractors: ['Hormones always', 'Bones', 'Minerals only'], hint: 'Enzymes speed reactions.', explanation: 'Catalysts.' };
  }
  if (stem.includes('biodiversity')) {
    return { correct: 'Variety of living organisms', distractors: ['Only one crop', 'Only rock types', 'Only cloud names'], hint: 'Diversity means variety.', explanation: 'Variety of living organisms.' };
  }
  if (stem.includes('tone is best inferred')) {
    return { correct: 'Word choice and attitude', distractors: ['Page numbers only', 'Font size only', 'The ISBN'], hint: 'Diction reveals tone.', explanation: 'Word choice and attitude.' };
  }
  if (stem.includes('electrical resistance')) {
    return { correct: 'Ohm', distractors: ['Volt', 'Ampere', 'Watt'], hint: 'Ohms measure resistance.', explanation: 'Ohm.' };
  }
  if (stem.includes('potassium')) {
    return { correct: 'K', distractors: ['P', 'Pt', 'Ko'], hint: 'Kalium gives K.', explanation: 'K.' };
  }
  if (stem.includes('Group 1')) {
    return { correct: 'Alkali metal', distractors: ['Noble gas', 'Halogen', 'Metalloid only'], hint: 'Group 1 metals are alkali metals.', explanation: 'Alkali metal.' };
  }
  if (stem.includes('basic unit of life')) {
    return { correct: 'Cell', distractors: ['Organ only', 'Tissue only', 'Habitat'], hint: 'Living things are made of cells.', explanation: 'Cell.' };
  }
  if (stem.includes('gas exchange')) {
    return { correct: 'Stomata', distractors: ['Xylem only', 'Cuticle only', 'Roots only'], hint: 'Stomata open and close.', explanation: 'Stomata.' };
  }
  if (stem.includes('tide lifts')) {
    return { correct: 'lifts', distractors: ['tide', 'boat', 'the'], hint: 'A verb shows action.', explanation: 'lifts.' };
  }
  if (stem.includes('British spelling')) {
    return { correct: 'colour', distractors: ['color', 'colur', 'collour'], hint: 'British spelling keeps the u.', explanation: 'colour.' };
  }
  if (stem.includes('simple harmonic')) {
    return { correct: 'Towards the equilibrium point', distractors: ['Away from equilibrium always', 'Only vertically', 'Only with zero mass'], hint: 'Restoring direction.', explanation: 'Towards equilibrium.' };
  }
  if (stem.includes('nucleophile')) {
    return { correct: 'An electron pair', distractors: ['A proton only', 'A neutron beam', 'Only heat'], hint: 'Nucleophiles donate electron pairs.', explanation: 'An electron pair.' };
  }
  if (stem.includes('ionisation')) {
    return { correct: 'Electron', distractors: ['Proton', 'Neutron', 'Photon name only'], hint: 'Ionisation removes an electron.', explanation: 'Electron.' };
  }
  if (stem.includes('ATP')) {
    return { correct: 'Energy currency molecule', distractors: ['Amino acid', 'Wood sugar only', 'Vitamin'], hint: 'Cells spend ATP.', explanation: 'Energy currency molecule.' };
  }
  if (stem.includes('control variable')) {
    return { correct: 'Constant', distractors: ['Secret', 'Unrecorded', 'Equal to the result always'], hint: 'Controls stay the same.', explanation: 'Constant.' };
  }
  if (stem.includes('metaphor')) {
    return { correct: 'Without using like or as', distractors: ['Only with like', 'Only with as', 'Only with a comma'], hint: 'Metaphors do not need like or as.', explanation: 'Without using like or as.' };
  }
  if (stem.includes('pulls objects towards the Earth')) {
    return { correct: 'Gravity', distractors: ['Friction only', 'Magnetism of wood', 'Sound'], hint: 'Dropped objects fall.', explanation: 'Gravity.' };
  }
  if (stem.includes('How far does it travel')) {
    return { correct: `${a} m`, distractors: [`${b} m`, `${a + b} m`, `${a * b} m`], hint: 'The distance is given.', explanation: `${a} m.` };
  }
  if (stem.includes('ice melting')) {
    return { correct: 'Change of state', distractors: ['New element forming', 'Nuclear reaction', 'Burning always'], hint: 'Melting changes state.', explanation: 'Change of state.' };
  }
  if (stem.includes('pumps blood')) {
    return { correct: 'Heart', distractors: ['Lung only', 'Stomach', 'Kidney'], hint: 'Feel a pulse.', explanation: 'Heart.' };
  }
  if (stem.includes('detects light')) {
    return { correct: 'Eye', distractors: ['Ear', 'Nose', 'Tongue'], hint: 'We see with our eyes.', explanation: 'Eye.' };
  }
  if (stem.includes('opposite of ancient')) {
    return { correct: 'modern', distractors: ['old', 'aged', 'historic'], hint: 'Ancient means very old.', explanation: 'modern.' };
  }
  if (stem.includes('adjective')) {
    return { correct: 'bright', distractors: ['comet', 'zooms', 'the'], hint: 'Adjectives describe nouns.', explanation: 'bright.' };
  }
  if (stem.includes('travels fastest')) {
    return { correct: 'Vacuum', distractors: ['Glass', 'Water', 'Diamond'], hint: 'Light needs no medium.', explanation: 'Vacuum.' };
  }
  if (stem.includes('uncharged particle')) {
    return { correct: 'Neutron', distractors: ['Proton', 'Electron', 'Ion always'], hint: 'Neutrons are neutral.', explanation: 'Neutron.' };
  }
  if (stem.includes('acids have pH')) {
    return { correct: 'Below 7', distractors: ['Above 7', 'Exactly 14 always', 'Only 7'], hint: 'Acidic pH is under 7.', explanation: 'Below 7.' };
  }
  if (stem.includes('chlorophyll is found')) {
    return { correct: 'Chloroplasts', distractors: ['Mitochondria only', 'Nuclei only', 'Vacuoles only'], hint: 'Chloroplasts are green.', explanation: 'Chloroplasts.' };
  }
  if (stem.includes('condensation')) {
    return { correct: 'Liquid water', distractors: ['Ice only always', 'Oxygen', 'Salt'], hint: 'Vapour cools into droplets.', explanation: 'Liquid water.' };
  }
  if (stem.includes('conjunction')) {
    return { correct: 'because', distractors: ['waited', 'bus', 'late'], hint: 'Conjunctions join clauses.', explanation: 'because.' };
  }
  if (stem.includes('potential difference')) {
    return { correct: 'Volt', distractors: ['Ampere', 'Ohm', 'Coulomb'], hint: 'Voltage uses volts.', explanation: 'Volt.' };
  }
  if (stem.includes('formula of water')) {
    return { correct: 'H2O', distractors: ['CO2', 'NaCl', 'O2'], hint: 'Two hydrogens and one oxygen.', explanation: 'H2O.' };
  }
  if (stem.includes('oxidation')) {
    return { correct: 'Loss of electrons', distractors: ['Gain of neutrons only', 'Loss of protons always', 'Only a colour name'], hint: 'Oxidation is loss of electrons.', explanation: 'Loss of electrons.' };
  }
  if (stem.includes('meiosis')) {
    return { correct: 'Half the chromosome number', distractors: ['Double chromosomes always', 'No DNA', 'Only cell walls'], hint: 'Gametes are haploid.', explanation: 'Half the chromosome number.' };
  }
  if (stem.includes('path called an')) {
    return { correct: 'Orbit', distractors: ['Axis only', 'Eclipse name only', 'Tide'], hint: 'Planets orbit the Sun.', explanation: 'Orbit.' };
  }
  if (stem.includes('article before honest')) {
    return { correct: 'an', distractors: ['a', 'thee', 'no article'], hint: 'Honest starts with a vowel sound.', explanation: 'an.' };
  }
  if (stem.includes('vacuum, light')) {
    return { correct: 'At constant high speed', distractors: ['Only in circles', 'Not at all', 'Only through copper'], hint: 'Light needs no air.', explanation: 'At constant high speed.' };
  }
  if (stem.includes('one kind of atom')) {
    return { correct: 'Element', distractors: ['Mixture always', 'Solution always', 'Alloy only'], hint: 'Elements have one atom type.', explanation: 'Element.' };
  }
  if (stem.includes('brain and spinal')) {
    return { correct: 'Central nervous system', distractors: ['Digestive system only', 'Skeletal muscle only', 'Skin only'], hint: 'CNS is brain plus cord.', explanation: 'Central nervous system.' };
  }
  if (stem.includes('seasons on Earth')) {
    return { correct: "The tilt of Earth's axis", distractors: ['Moon colour', 'Daily clouds only', 'Ocean salt only'], hint: 'Axial tilt changes sunlight.', explanation: "Earth's axial tilt." };
  }
  if (stem.includes('past tense of write')) {
    return { correct: 'wrote', distractors: ['writed', 'writtened', 'writes'], hint: 'Write is irregular.', explanation: 'wrote.' };
  }
  return { correct: 'Photosynthesis', distractors: ['Digestion', 'Condensation', 'Rusting'], hint: 'Plants make food with light.', explanation: 'Photosynthesis.' };
}

function scienceDraft(bank: ExamBankId, query: PoolQuery, index: number, rng: () => number): Draft {
  const { a, b } = vals(index, 9);
  const stems = SCIENCE_STEMS[bank][query.subject] ?? SCIENCE_STEMS[bank].science;
  const stem = stems[index % stems.length] ?? SCIENCE_STEMS[bank].science[0];
  const prompt = fillStem(stem, index, a, b);
  const answer = scienceAnswer(bank, query.subject, prompt, a, b, index);
  const { options, correctIndex } = optionsFrom(rng, answer.correct, answer.distractors);
  return {
    prompt,
    formula: answer.formula,
    options,
    correctIndex,
    hint: answer.hint,
    explanation: answer.explanation,
  };
}

export function generateExamQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  const bank = examBankForTrack(query.track);
  if (!bank) return null;
  const rng = rngFor(poolKeyFor({ ...query, track: bank }), index);
  const draft = query.subject === 'math' ? mathDraft(bank, index, rng) : scienceDraft(bank, query, index, rng);
  return taggedExam(bank, query, index, draft);
}

export function examSubjectsForBank(bank: ExamBankId): SubjectId[] {
  if (bank === 'psle') return ['math', 'science', 'english'];
  if (bank === 'sat') return ['math', 'english', 'science'];
  if (bank === 'act') return ['math', 'english', 'science'];
  if (bank === 'neet') return ['biology', 'chemistry', 'physics'];
  if (bank === 'eamcet' || bank === 'jee' || bank === 'jee-main' || bank === 'jee-advanced' || bank === 'iit') {
    return ['math', 'physics', 'chemistry'];
  }
  return ['math', 'physics', 'chemistry', 'biology', 'english'];
}
