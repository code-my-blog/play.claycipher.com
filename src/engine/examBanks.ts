import type { CurriculumTrackId } from '../types/game';

/** Stored Neon bank ids. JEE Main, JEE Advanced, and IIT are separate banks. */
export const EXAM_BANK_IDS = [
  'eamcet',
  'jee',
  'jee-main',
  'jee-advanced',
  'iit',
  'neet',
  'sat',
  'act',
  'ap',
  'gcse',
  'a-level',
  'psle',
  'o-level',
  'gaokao',
  'japan-common-test',
] as const;

export type ExamBankId = (typeof EXAM_BANK_IDS)[number];

const EXAM_BANK_SET = new Set<string>(EXAM_BANK_IDS);

export const EXAM_BANK_LABELS: Record<ExamBankId, string> = {
  eamcet: 'EAMCET',
  jee: 'JEE',
  'jee-main': 'JEE Main',
  'jee-advanced': 'JEE Advanced',
  iit: 'IIT',
  neet: 'NEET',
  sat: 'SAT',
  act: 'ACT',
  ap: 'AP',
  gcse: 'GCSE',
  'a-level': 'A-level',
  psle: 'PSLE',
  'o-level': 'O-level',
  gaokao: 'Gaokao',
  'japan-common-test': 'Common Test',
};

export function isExamBankId(value: unknown): value is ExamBankId {
  return typeof value === 'string' && EXAM_BANK_SET.has(value);
}

export function isExamTrack(track: CurriculumTrackId | string): boolean {
  return isExamBankId(track);
}

export function canonicalExamTrack(track: CurriculumTrackId): CurriculumTrackId {
  return isExamBankId(track) ? track : track;
}

export function examBankForTrack(track: CurriculumTrackId | string): ExamBankId | null {
  return isExamBankId(track) ? track : null;
}

/** Boards stored on a question. Each exam bank tags only its own chip. */
export function boardsForExamBank(bank: ExamBankId): CurriculumTrackId[] {
  return [bank];
}

export function questionBelongsToExamBank(
  boards: readonly string[] | undefined,
  bank: ExamBankId
): boolean {
  if (!boards?.length) return false;
  return boards.length === 1 && boards[0] === bank;
}

export function isPlaceholderExamPrompt(prompt: string | undefined): boolean {
  if (!prompt) return false;
  return /\bitem \d{5,}:/i.test(prompt) || /drill set has \d+ practice cards/i.test(prompt);
}

/** Older shared catalogs and numbered drills are not playable exam questions. */
export function isLegacyExamPrompt(prompt: string | undefined): boolean {
  if (!prompt) return true;
  if (isPlaceholderExamPrompt(prompt)) return true;
  if (/^On a /i.test(prompt.trim())) return true;
  if (/\b(?:item|set|unit check)\s*\d+\s*:/i.test(prompt)) return true;
  return false;
}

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

/** Question text after dropping exam labels, scenes, and learner tags. */
export function examQuestionBodyKey(prompt: string | undefined): string {
  if (!prompt) return '';
  return prompt
    .trim()
    .replace(EXAM_SCENE_PATTERN, '')
    .replace(EXAM_LEARNER_PATTERN, ' ')
    .replace(EXAM_LABEL_PATTERN, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Same sentence after swapping labels, elements, formulas, or numbers is one template. */
export function distinctExamPromptKey(prompt: string | undefined): string {
  if (!prompt) return '';
  const body = prompt
    .trim()
    .replace(EXAM_SCENE_PATTERN, '')
    .replace(EXAM_LEARNER_PATTERN, ' ')
    .replace(EXAM_LABEL_PATTERN, ' ');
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
