import type { CurriculumTrackId } from '../types/game';

/** Stored Neon/local bank ids. JEE Main and JEE Advanced share the JEE bank. */
export const EXAM_BANK_IDS = [
  'eamcet',
  'jee',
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

const EXAM_ALIASES: Record<string, ExamBankId> = {
  eamcet: 'eamcet',
  jee: 'jee',
  'jee-main': 'jee',
  'jee-advanced': 'jee',
  iit: 'iit',
  neet: 'neet',
  sat: 'sat',
  act: 'act',
  ap: 'ap',
  gcse: 'gcse',
  'a-level': 'a-level',
  psle: 'psle',
  'o-level': 'o-level',
  gaokao: 'gaokao',
  'japan-common-test': 'japan-common-test',
};

export const EXAM_BANK_LABELS: Record<ExamBankId, string> = {
  eamcet: 'EAMCET',
  jee: 'JEE',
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
  return typeof track === 'string' && track in EXAM_ALIASES;
}

export function canonicalExamTrack(track: CurriculumTrackId): CurriculumTrackId {
  return EXAM_ALIASES[track] ?? track;
}

export function examBankForTrack(track: CurriculumTrackId | string): ExamBankId | null {
  if (typeof track !== 'string') return null;
  return EXAM_ALIASES[track] ?? null;
}

/** Boards stored on a question so every chip that shares this bank can match. */
export function boardsForExamBank(bank: ExamBankId): CurriculumTrackId[] {
  if (bank === 'jee') return ['jee', 'jee-main', 'jee-advanced'];
  return [bank];
}

export function questionBelongsToExamBank(
  boards: readonly string[] | undefined,
  bank: ExamBankId
): boolean {
  if (!boards?.length) return false;
  const aliases = new Set(boardsForExamBank(bank));
  return boards.some((board) => aliases.has(board as CurriculumTrackId)) && boards.every((board) => aliases.has(board as CurriculumTrackId));
}
