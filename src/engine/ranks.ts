import type { CompletedSet, PlayerProgress, RankId } from '../types/game';

export type { RankId };
export type SetGrade = 'A+++' | 'A++' | 'A+' | 'A' | 'B' | 'C';

export interface RankAdvanceRule {
  setsRequired: number;
  gradeNeeded: SetGrade;
}

export interface PlayRank {
  id: RankId;
  name: string;
  questionCount: number;
  advance: RankAdvanceRule | null;
}

export interface RankPlayState {
  rankId: RankId;
  rankSetPercents: number[];
}

export const GRADE_MINIMUM: Record<SetGrade, number> = {
  'A+++': 98,
  'A++': 95,
  'A+': 90,
  A: 80,
  B: 60,
  C: 0,
};

export const GRADE_BAND_COPY = 'I count A+ as 90% to 94%, A++ as 95% to 97%, and A+++ as 98% to 100%.';

export const PLAY_RANKS: PlayRank[] = [
  { id: 'spark', name: 'Spark', questionCount: 15, advance: { setsRequired: 2, gradeNeeded: 'A+' } },
  { id: 'comet', name: 'Comet', questionCount: 16, advance: { setsRequired: 3, gradeNeeded: 'A++' } },
  { id: 'nebula', name: 'Nebula', questionCount: 18, advance: { setsRequired: 3, gradeNeeded: 'A++' } },
  { id: 'galaxy', name: 'Galaxy', questionCount: 19, advance: { setsRequired: 4, gradeNeeded: 'A+++' } },
  { id: 'cosmos', name: 'Cosmos', questionCount: 20, advance: null },
];

const RANK_IDS = new Set(PLAY_RANKS.map((rank) => rank.id));

export function rankById(id: string | undefined): PlayRank {
  return PLAY_RANKS.find((rank) => rank.id === id) ?? PLAY_RANKS[0];
}

export function nextRank(rank: PlayRank): PlayRank | null {
  const index = PLAY_RANKS.findIndex((item) => item.id === rank.id);
  return index >= 0 ? (PLAY_RANKS[index + 1] ?? null) : null;
}

export function setPercent(score: { correct: number; attempted: number }): number | null {
  if (!score.attempted) return null;
  return Math.max(0, Math.min(100, (score.correct / score.attempted) * 100));
}

export function gradeFromPercent(percent: number): SetGrade {
  if (percent >= GRADE_MINIMUM['A+++']) return 'A+++';
  if (percent >= GRADE_MINIMUM['A++']) return 'A++';
  if (percent >= GRADE_MINIMUM['A+']) return 'A+';
  if (percent >= GRADE_MINIMUM.A) return 'A';
  if (percent >= GRADE_MINIMUM.B) return 'B';
  return 'C';
}

export function averagePercent(percents: number[]): number | null {
  if (percents.length === 0) return null;
  return percents.reduce((sum, value) => sum + value, 0) / percents.length;
}

export function defaultRankState(): RankPlayState {
  return { rankId: 'spark', rankSetPercents: [] };
}

export function normalizeRankState(value: Partial<PlayerProgress> | null | undefined): RankPlayState {
  const rankId = RANK_IDS.has(value?.rankId as RankId) ? (value?.rankId as RankId) : 'spark';
  const rankSetPercents = Array.isArray(value?.rankSetPercents)
    ? value.rankSetPercents.filter((item) => typeof item === 'number' && Number.isFinite(item)).map((item) => Math.max(0, Math.min(100, item)))
    : [];
  return { rankId, rankSetPercents: rankSetPercents.slice(-40) };
}

export function rankIndex(id: RankId): number {
  return PLAY_RANKS.findIndex((rank) => rank.id === id);
}

export function mergeRankState(local: RankPlayState, remote: Partial<RankPlayState> | null | undefined): RankPlayState {
  const right = normalizeRankState(remote ?? undefined);
  if (rankIndex(right.rankId) > rankIndex(local.rankId)) return right;
  if (rankIndex(right.rankId) < rankIndex(local.rankId)) return local;
  return right.rankSetPercents.length > local.rankSetPercents.length ? right : local;
}

function canAdvance(rank: PlayRank, percents: number[]): boolean {
  if (!rank.advance) return false;
  if (percents.length < rank.advance.setsRequired) return false;
  const average = averagePercent(percents);
  return average !== null && average >= GRADE_MINIMUM[rank.advance.gradeNeeded];
}

export function applyRankFromSet(progress: PlayerProgress, set: CompletedSet): PlayerProgress {
  const percent = setPercent(set.score);
  if (percent === null) return progress;
  let rankId = normalizeRankState(progress).rankId;
  let rankSetPercents = [...normalizeRankState(progress).rankSetPercents, percent];
  let rank = rankById(rankId);
  while (canAdvance(rank, rankSetPercents)) {
    const upcoming = nextRank(rank);
    if (!upcoming) break;
    rank = upcoming;
    rankId = upcoming.id;
    rankSetPercents = [];
  }
  return { ...progress, rankId, rankSetPercents };
}

export function hydrateRankFromSets(progress: PlayerProgress): PlayerProgress {
  if (progress.rankId && Array.isArray(progress.rankSetPercents)) {
    return { ...progress, ...normalizeRankState(progress) };
  }
  let next: PlayerProgress = { ...progress, ...defaultRankState() };
  for (const set of [...(progress.completedSets ?? [])].reverse()) {
    next = applyRankFromSet(next, set);
  }
  return next;
}

export function rankProgress(progress: Pick<PlayerProgress, 'rankId' | 'rankSetPercents'>): {
  current: PlayRank;
  next: PlayRank | null;
  questionCount: number;
  setsCleared: number;
  setsRequired: number;
  gradeNeeded: SetGrade | null;
  averagePercent: number | null;
  averageGrade: SetGrade | null;
} {
  const state = normalizeRankState(progress);
  const current = rankById(state.rankId);
  const next = nextRank(current);
  const average = averagePercent(state.rankSetPercents);
  return {
    current,
    next,
    questionCount: current.questionCount,
    setsCleared: state.rankSetPercents.length,
    setsRequired: current.advance?.setsRequired ?? 0,
    gradeNeeded: current.advance?.gradeNeeded ?? null,
    averagePercent: average,
    averageGrade: average === null ? null : gradeFromPercent(average),
  };
}

export function rankHudLabel(progress: Pick<PlayerProgress, 'rankId' | 'rankSetPercents'>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next || !ranks.gradeNeeded) {
    return `${ranks.current.name} • ${ranks.questionCount} questions in a short set • I'm at the top with you`;
  }
  return `${ranks.current.name} • ${ranks.questionCount} questions in a short set • I'll raise you to ${ranks.next.name} at ${ranks.gradeNeeded}`;
}

export function rankGrowthCopy(progress: Pick<PlayerProgress, 'rankId' | 'rankSetPercents'>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next || !ranks.gradeNeeded) {
    return `You're with me at ${ranks.current.name}. I give you ${ranks.questionCount} questions in a short set. This is my top rank. Every class, lab, chapter, and boss still stays open for you.`;
  }
  const average = ranks.averageGrade ? ` Your average at this rank is ${ranks.averageGrade}.` : " You haven't cleared a set with me at this rank yet.";
  return `You're with me at ${ranks.current.name}. I give you ${ranks.questionCount} questions in a short set. Next I'll move you to ${ranks.next.name}, with ${ranks.next.questionCount} questions in a short set. Clear ${ranks.setsRequired} sets at ${ranks.current.name} with average grade ${ranks.gradeNeeded} and I'll raise your rank. ${GRADE_BAND_COPY} You've cleared ${ranks.setsCleared} of ${ranks.setsRequired}.${average} Every class, lab, chapter, and boss stays open. Your scores keep adding up.`;
}
