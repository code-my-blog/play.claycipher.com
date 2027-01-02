const EXAM_LABEL_PATTERN =
  /\b(?:ts\s+)?(?:nta\s+)?(?:singapore-cambridge\s+)?(?:eamcet|jee main|jee advanced|jee|iit|neet|sat|act|ap|gcse|a-level|psle|o-level|gaokao|common test(?: for university admissions)?)\b[:\s-]*/gi;

const EXAM_SCENE_PATTERN =
  /^on a (?:telangana engineering sheet|mixed jee revision card|nta jee main booklet|jee advanced paper|iit institute tutorial|neet clinic workbook|sat practice module|act reasoning booklet|ap course packet|gcse classroom sheet|a-level seminar sheet|psle revision card|singapore-cambridge o-level sheet|gaokao practice paper|common test drill book),\s*/i;

const EXAM_LEARNER_PATTERN =
  /\b(?:an eamcet aspirant|a jee candidate|a jee main candidate|a jee advanced candidate|an iit foundation student|a neet aspirant|an sat tester|an act tester|an ap student|a gcse pupil|an a-level student|a psle pupil|an o-level student|a gaokao candidate|a common test candidate)\b/gi;

const ELEMENT_NAMES = [
  'hydrogen', 'helium', 'lithium', 'beryllium', 'boron', 'carbon', 'nitrogen', 'oxygen', 'fluorine', 'neon',
  'sodium', 'magnesium', 'aluminium', 'aluminum', 'silicon', 'phosphorus', 'sulfur', 'sulphur', 'chlorine', 'argon',
  'potassium', 'calcium', 'scandium', 'titanium', 'vanadium', 'chromium', 'manganese', 'iron', 'cobalt', 'nickel',
  'copper', 'zinc', 'gallium', 'germanium', 'arsenic', 'selenium', 'bromine', 'krypton', 'rubidium', 'strontium',
  'yttrium', 'zirconium', 'niobium', 'molybdenum', 'technetium', 'ruthenium', 'rhodium', 'palladium', 'silver',
  'cadmium', 'indium', 'tin', 'antimony', 'tellurium', 'iodine', 'xenon', 'caesium', 'cesium', 'barium',
  'lanthanum', 'cerium', 'tungsten', 'platinum', 'gold', 'mercury', 'lead', 'bismuth', 'radon', 'radium', 'uranium',
];

const ELEMENT_SYMBOLS = [
  'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar',
  'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br',
  'Kr', 'Rb', 'Sr', 'Y', 'Zr', 'Nb', 'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn', 'Sb', 'Te',
  'I', 'Xe', 'Cs', 'Ba', 'La', 'Ce', 'W', 'Pt', 'Au', 'Hg', 'Pb', 'Bi', 'Rn', 'Ra', 'U',
];

const ELEMENT_NAME_PATTERN = new RegExp(`\\b(?:${ELEMENT_NAMES.join('|')})\\b`, 'gi');
const ELEMENT_SYMBOL_PATTERN = new RegExp(`\\b(?:${ELEMENT_SYMBOLS.join('|')})\\b`, 'g');
const FORMULA_PATTERN = /\b(?:[A-Z][a-z]?\d*){2,}(?:[·.][0-9A-Za-z½]+)?\b/g;

const EXAM_TASK_FRAME_PATTERN =
  /^(?:name the engineering result\.\s*|fill the blank in this entrance statement:\s*|which statement correctly explains\s+|pick the correct matched pair for this description:\s*|a clinic revision item asks the following\.\s*|solve or choose the best answer\.\s*|which reason correctly supports the item about\s+|which course statement is the right explanation of\s+|answer this classroom question\.\s*|which advanced reason matches\s+|secondary blank to complete:\s*|choose the entrance pair that fits this description:\s*|which description matches the term\s+|which admissions prompt is answered by\s+|which (?:engineering|combined entrance|single-correct|advanced|institute|medical|admissions|readiness|course|classroom|seminar|primary|secondary|entrance-course|university-test) explanation belongs with\s+)/i;

function stripExamTaskFrame(prompt: string): string {
  return prompt
    .trim()
    .replace(EXAM_TASK_FRAME_PATTERN, '')
    .replace(/\s+is\s+_{2,}\.?$/i, '')
    .trim();
}

export function examQuestionBodyKey(prompt: string | undefined): string {
  if (!prompt) return '';
  return stripExamTaskFrame(
    prompt
      .trim()
      .replace(EXAM_SCENE_PATTERN, '')
      .replace(EXAM_LEARNER_PATTERN, ' ')
      .replace(EXAM_LABEL_PATTERN, ' ')
  )
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^what is /, '')
    .replace(/ is$/, '')
    .trim();
}

export function distinctExamPromptKey(prompt: string | undefined): string {
  if (!prompt) return '';
  const body = stripExamTaskFrame(
    prompt
      .trim()
      .replace(EXAM_SCENE_PATTERN, '')
      .replace(EXAM_LEARNER_PATTERN, ' ')
      .replace(EXAM_LABEL_PATTERN, ' ')
  );
  FORMULA_PATTERN.lastIndex = 0;
  ELEMENT_SYMBOL_PATTERN.lastIndex = 0;
  ELEMENT_NAME_PATTERN.lastIndex = 0;
  return body
    .replace(FORMULA_PATTERN, ' FORMULA ')
    .replace(ELEMENT_SYMBOL_PATTERN, ' SYMBOL ')
    .toLowerCase()
    .replace(ELEMENT_NAME_PATTERN, ' ELEMENT ')
    .replace(/\b(?:item|set|unit check)\s*\d+\s*:/gi, '')
    .replace(/\d+(?:\.\d+)?/g, '#')
    .replace(/[^a-z#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const EXAM_DISTINCT_FLOOR = 1000;
export const EXAM_SHARED_BODY_LIMIT = 0;

export function countDistinctExamPrompts(prompts: Array<string | undefined>): number {
  const keys = new Set<string>();
  for (const prompt of prompts) {
    const key = distinctExamPromptKey(prompt);
    if (key) keys.add(key);
  }
  return keys.size;
}

export function examBodySet(prompts: Array<string | undefined>): Set<string> {
  const keys = new Set<string>();
  for (const prompt of prompts) {
    const key = examQuestionBodyKey(prompt);
    if (key) keys.add(key);
  }
  return keys;
}

export function sharedBodyCount(left: Set<string>, right: Set<string>): number {
  let shared = 0;
  for (const key of left) {
    if (right.has(key)) shared += 1;
  }
  return shared;
}
