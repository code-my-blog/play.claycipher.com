import type { GameModeId, SubjectId } from '../types/game';

export interface ScoreBucket {
  correct: number;
  attempted: number;
  attempts: number;
  points: number;
}

export type ScoreMap = Record<string, ScoreBucket>;

export function emptyScore(): ScoreBucket {
  return { correct: 0, attempted: 0, attempts: 0, points: 0 };
}

export function normalizeScore(bucket: ScoreBucket | undefined): ScoreBucket {
  const base = bucket ?? emptyScore();
  return {
    correct: base.correct ?? 0,
    attempted: base.attempted ?? 0,
    attempts: base.attempts ?? 0,
    points: typeof base.points === 'number' ? base.points : base.correct ?? 0,
  };
}

export function addAttemptResult(
  prev: ScoreBucket | undefined,
  isCorrect: boolean,
  negativeMarking = false
): ScoreBucket {
  const base = normalizeScore(prev);
  const delta = isCorrect ? 1 : negativeMarking ? -1 : 0;
  return {
    correct: base.correct + (isCorrect ? 1 : 0),
    attempted: base.attempted + 1,
    attempts: base.attempts,
    points: base.points + delta,
  };
}

export function addAttemptCount(prev: ScoreBucket | undefined): ScoreBucket {
  const base = normalizeScore(prev);
  return { ...base, attempts: base.attempts + 1 };
}

export function mergeScoreBucket(left: ScoreBucket | undefined, right: ScoreBucket | undefined): ScoreBucket {
  const a = normalizeScore(left);
  const b = normalizeScore(right);
  if (b.attempted > a.attempted) return b;
  if (a.attempted > b.attempted) return a;
  return {
    correct: Math.max(a.correct, b.correct),
    attempted: Math.max(a.attempted, b.attempted),
    attempts: Math.max(a.attempts, b.attempts),
    points: a.points,
  };
}

export function mergeScoreMaps(left: ScoreMap | undefined, right: ScoreMap | undefined): ScoreMap {
  const keys = new Set([...Object.keys(left ?? {}), ...Object.keys(right ?? {})]);
  const next: ScoreMap = {};
  for (const key of keys) {
    next[key] = mergeScoreBucket(left?.[key], right?.[key]);
  }
  return next;
}

export function scoreScopeKeys(options: {
  subject: SubjectId;
  chapterId?: string;
  mode?: GameModeId;
}): string[] {
  const keys = ['overall', `subject:${options.subject}`];
  if (options.chapterId) keys.push(`chapter:${options.chapterId}`);
  else keys.push(`topic:${options.subject}`);
  if (options.mode) keys.push(`mode:${options.mode}`);
  return keys;
}

export function formatScore(bucket: ScoreBucket | undefined): string {
  const score = normalizeScore(bucket);
  return `${score.points} pts`;
}
