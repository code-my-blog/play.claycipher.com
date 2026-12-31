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

/** Older repeating banks used numbered templates instead of catalog scenes. */
export function isLegacyExamPrompt(prompt: string | undefined): boolean {
  if (!prompt) return true;
  if (isPlaceholderExamPrompt(prompt)) return true;
  if (/^On a /i.test(prompt.trim())) return false;
  return true;
}

const EXAM_LABEL_PATTERN =
  /\b(?:ts\s+)?(?:nta\s+)?(?:singapore-cambridge\s+)?(?:eamcet|jee main|jee advanced|jee|iit|neet|sat|act|ap|gcse|a-level|psle|o-level|gaokao|common test(?: for university admissions)?)\b[:\s-]*/gi;

/** Same sentence after dropping exam labels and swapping only numbers is one question. */
export function distinctExamPromptKey(prompt: string | undefined): string {
  if (!prompt) return '';
  return prompt
    .toLowerCase()
    .replace(EXAM_LABEL_PATTERN, '')
    .replace(/\b(?:item|set|unit check)\s*\d+\s*:/gi, '')
    .replace(/\d+(?:\.\d+)?/g, '#')
    .replace(/[^a-z#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const EXAM_DISTINCT_FLOOR = 1000;
