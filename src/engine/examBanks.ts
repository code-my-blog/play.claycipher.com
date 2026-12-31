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
