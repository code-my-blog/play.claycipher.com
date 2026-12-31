import type { BoardTrack, CurriculumMode, CurriculumTrackId, PlayerProgress, QuizQuestion } from '../types/game';
import { canonicalExamTrack, isExamTrack } from './examBanks';

export const INDIAN_SCHOOL_TRACKS: CurriculumTrackId[] = ['cbse', 'icse', 'telangana'];
export const SCHOOL_TRACK_IDS: CurriculumTrackId[] = [
  'cbse',
  'icse',
  'telangana',
  'usa',
  'uk',
  'japan',
  'china',
  'singapore',
];
export const EXAM_TRACK_IDS: CurriculumTrackId[] = [
  'eamcet',
  'jee',
  'iit',
  'jee-main',
  'jee-advanced',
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
];
export const CURRICULUM_TRACK_IDS: CurriculumTrackId[] = [...SCHOOL_TRACK_IDS, ...EXAM_TRACK_IDS];
export const ALL_INDIA_TRACKS: CurriculumTrackId[] = [...INDIAN_SCHOOL_TRACKS];
export const MIX_ALL_TRACKS: CurriculumTrackId[] = [...SCHOOL_TRACK_IDS];

/** Tracks that already have questions tagged for that track. */
export const TRACKS_WITH_QUESTIONS: CurriculumTrackId[] = [
  'cbse',
  'icse',
  'telangana',
  'japan',
  'china',
  'singapore',
  'eamcet',
  'jee',
  'iit',
  'jee-main',
  'jee-advanced',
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
];

export interface CurriculumSelection {
  mode: CurriculumMode;
  tracks: CurriculumTrackId[];
  board: BoardTrack;
}

export function isCurriculumTrackId(value: unknown): value is CurriculumTrackId {
  return typeof value === 'string' && (CURRICULUM_TRACK_IDS as string[]).includes(value);
}

export function uniqueTracks(tracks: unknown): CurriculumTrackId[] {
  if (!Array.isArray(tracks)) return [];
  const next: CurriculumTrackId[] = [];
  for (const item of tracks) {
    if (isCurriculumTrackId(item) && !next.includes(item)) next.push(item);
  }
  return next;
}

export function tracksForMode(mode: CurriculumMode, customTracks?: CurriculumTrackId[]): CurriculumTrackId[] {
  if (mode === 'mix-all') return [...MIX_ALL_TRACKS];
  if (mode === 'all-india') return [...ALL_INDIA_TRACKS];
  const custom = uniqueTracks(customTracks);
  return custom.length > 0 ? custom : [...ALL_INDIA_TRACKS];
}

export function boardFromCurriculum(mode: CurriculumMode, tracks: CurriculumTrackId[]): BoardTrack {
  if (mode === 'custom' && tracks.length === 1 && (tracks[0] === 'cbse' || tracks[0] === 'icse' || tracks[0] === 'telangana')) {
    return tracks[0];
  }
  return 'combined';
}

export function selectionFromBoard(board: BoardTrack | undefined): CurriculumSelection {
  if (!board || board === 'combined') {
    return { mode: 'all-india', tracks: [...ALL_INDIA_TRACKS], board: 'combined' };
  }
  if (board === 'cbse' || board === 'icse' || board === 'telangana') {
    return { mode: 'custom', tracks: [board], board };
  }
  return { mode: 'all-india', tracks: [...ALL_INDIA_TRACKS], board: 'combined' };
}

export function resolveCurriculumSelection(
  progress: Pick<PlayerProgress, 'board' | 'curriculumMode' | 'curriculumTracks'> | Partial<PlayerProgress> | null | undefined
): CurriculumSelection {
  const mode = progress?.curriculumMode;
  if (mode === 'all-india' || mode === 'mix-all' || mode === 'custom') {
    const tracks = tracksForMode(mode, progress?.curriculumTracks);
    const expectedBoard = boardFromCurriculum(mode, tracks);
    // Older settings screens still write only `board`. Honour that change when it disagrees with the saved mode.
    if (progress?.board && progress.board !== expectedBoard) {
      if (progress.board !== 'combined' || (mode === 'custom' && expectedBoard !== 'combined')) {
        return selectionFromBoard(progress.board);
      }
    }
    return { mode, tracks, board: expectedBoard };
  }
  return selectionFromBoard(progress?.board);
}

export function normalizeCurriculumFields(
  progress: Partial<PlayerProgress> | null | undefined
): Pick<PlayerProgress, 'board' | 'curriculumMode' | 'curriculumTracks'> {
  const selection = resolveCurriculumSelection(progress);
  return {
    board: selection.board,
    curriculumMode: selection.mode,
    curriculumTracks: selection.tracks,
  };
}

export function applyCurriculumSelection(
  progress: PlayerProgress,
  mode: CurriculumMode,
  tracks?: CurriculumTrackId[]
): PlayerProgress {
  const nextTracks = tracksForMode(mode, tracks ?? progress.curriculumTracks);
  return {
    ...progress,
    curriculumMode: mode,
    curriculumTracks: nextTracks,
    board: boardFromCurriculum(mode, nextTracks),
    readyQuestionIds: [],
    readyPoolCursor: 0,
  };
}

export function questionMatchesTracks(question: QuizQuestion, tracks: CurriculumTrackId[]): boolean {
  if (tracks.length === 0) return true;
  return question.boards.some(
    (board) =>
      tracks.includes(board) ||
      tracks.some((track) => isExamTrack(track) && isExamTrack(board) && canonicalExamTrack(track) === canonicalExamTrack(board))
  );
}

export function isIndianTrack(track: CurriculumTrackId): boolean {
  return track === 'cbse' || track === 'icse' || track === 'telangana';
}

export function trackHasQuestions(track: CurriculumTrackId): boolean {
  return TRACKS_WITH_QUESTIONS.includes(track);
}

export function playableTracks(tracks: readonly CurriculumTrackId[]): CurriculumTrackId[] {
  return tracks.filter((track) => trackHasQuestions(track));
}

export function notReadyTracks(tracks: readonly CurriculumTrackId[]): CurriculumTrackId[] {
  return tracks.filter((track) => !trackHasQuestions(track));
}
