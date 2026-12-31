import type { CompletedSet, PlayerProgress, RankId } from '../types/game';
import { playerDayKey } from './calendarDay';

export type { RankId };
export type SetGrade = 'A+++' | 'A++' | 'A+' | 'A' | 'B' | 'C';

export const QUALIFYING_SETS_REQUIRED = 40;
export const PRACTICE_DAYS_REQUIRED = 15;
export const PASSED_TESTS_REQUIRED = 4;

export interface RankAdvanceRule {
  setsRequired: number;
  daysRequired: number;
  testsRequired: number;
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
  rankQualifyingSets: number;
  rankPracticeDays: string[];
  rankPassedTests: number;
  rankTestPending: boolean;
}

export type RankPathProgress = Pick<
  PlayerProgress,
  'rankId' | 'rankSetPercents' | 'rankQualifyingSets' | 'rankPracticeDays' | 'rankPassedTests' | 'rankTestPending'
>;

const NEXT_RANK_RULE: RankAdvanceRule = {
  setsRequired: QUALIFYING_SETS_REQUIRED,
  daysRequired: PRACTICE_DAYS_REQUIRED,
  testsRequired: PASSED_TESTS_REQUIRED,
  gradeNeeded: 'A+',
};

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
  { id: 'spark', name: 'Spark', questionCount: 15, advance: { ...NEXT_RANK_RULE, gradeNeeded: 'A+' } },
  { id: 'comet', name: 'Comet', questionCount: 16, advance: { ...NEXT_RANK_RULE, gradeNeeded: 'A++' } },
  { id: 'nebula', name: 'Nebula', questionCount: 18, advance: { ...NEXT_RANK_RULE, gradeNeeded: 'A++' } },
  { id: 'galaxy', name: 'Galaxy', questionCount: 19, advance: { ...NEXT_RANK_RULE, gradeNeeded: 'A+++' } },
  { id: 'cosmos', name: 'Cosmos', questionCount: 20, advance: null },
];

const RANK_IDS = new Set(PLAY_RANKS.map((rank) => rank.id));
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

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
  return {
    rankId: 'spark',
    rankSetPercents: [],
    rankQualifyingSets: 0,
    rankPracticeDays: [],
    rankPassedTests: 0,
    rankTestPending: false,
  };
}

function normalizeDayKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const days = new Set<string>();
  for (const item of value) {
    if (typeof item === 'string' && DAY_KEY.test(item)) days.add(item);
  }
  return [...days].sort();
}

function normalizeCount(value: unknown, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.floor(value)));
}

export function normalizeRankState(value: Partial<PlayerProgress> | Partial<RankPlayState> | null | undefined): RankPlayState {
  const rankId = RANK_IDS.has(value?.rankId as RankId) ? (value?.rankId as RankId) : 'spark';
  const rankSetPercents = Array.isArray(value?.rankSetPercents)
    ? value.rankSetPercents.filter((item) => typeof item === 'number' && Number.isFinite(item)).map((item) => Math.max(0, Math.min(100, item)))
    : [];
  return {
    rankId,
    rankSetPercents: rankSetPercents.slice(-40),
    rankQualifyingSets: normalizeCount(value?.rankQualifyingSets, 400),
    rankPracticeDays: normalizeDayKeys(value?.rankPracticeDays).slice(-60),
    rankPassedTests: normalizeCount(value?.rankPassedTests, 40),
    rankTestPending: Boolean(value?.rankTestPending),
  };
}

export function rankIndex(id: RankId): number {
  return PLAY_RANKS.findIndex((rank) => rank.id === id);
}

function pathScore(state: RankPlayState): number {
  return state.rankQualifyingSets * 1000 + state.rankPracticeDays.length * 50 + state.rankPassedTests * 10 + state.rankSetPercents.length;
}

export function mergeRankState(local: RankPlayState, remote: Partial<RankPlayState> | Partial<PlayerProgress> | null | undefined): RankPlayState {
  const right = normalizeRankState(remote ?? undefined);
  if (rankIndex(right.rankId) > rankIndex(local.rankId)) return right;
  if (rankIndex(right.rankId) < rankIndex(local.rankId)) return local;
  const days = normalizeDayKeys([...local.rankPracticeDays, ...right.rankPracticeDays]);
  const preferred = pathScore(right) > pathScore(local) ? right : local;
  return {
    rankId: local.rankId,
    rankSetPercents: (right.rankSetPercents.length > local.rankSetPercents.length ? right : local).rankSetPercents,
    rankQualifyingSets: Math.max(local.rankQualifyingSets, right.rankQualifyingSets),
    rankPracticeDays: days,
    rankPassedTests: Math.max(local.rankPassedTests, right.rankPassedTests),
    rankTestPending: Boolean(local.rankTestPending || right.rankTestPending || preferred.rankTestPending),
  };
}

function meetsScoreBar(rank: PlayRank, percent: number): boolean {
  if (!rank.advance) return false;
  return percent >= GRADE_MINIMUM[rank.advance.gradeNeeded];
}

function canAdvance(rank: PlayRank, state: RankPlayState): boolean {
  if (!rank.advance) return false;
  return (
    state.rankQualifyingSets >= rank.advance.setsRequired &&
    state.rankPracticeDays.length >= rank.advance.daysRequired &&
    state.rankPassedTests >= rank.advance.testsRequired
  );
}

function addPracticeDay(days: string[], finishedAt: number, timeZone?: string): string[] {
  const key = playerDayKey(finishedAt, timeZone);
  if (days.includes(key)) return days;
  return [...days, key].sort();
}

export function startRankTest(progress: PlayerProgress): PlayerProgress {
  const state = normalizeRankState(progress);
  if (!rankById(state.rankId).advance) return { ...progress, ...state, rankTestPending: false };
  return { ...progress, ...state, rankTestPending: true };
}

export function applyRankFromSet(
  progress: PlayerProgress,
  set: CompletedSet,
  options: { asTest?: boolean; timeZone?: string } = {}
): PlayerProgress {
  const percent = setPercent(set.score);
  if (percent === null) return { ...progress, ...normalizeRankState(progress), rankTestPending: false };
  let state = normalizeRankState(progress);
  const asTest = options.asTest ?? state.rankTestPending;
  let rank = rankById(state.rankId);
  state = {
    ...state,
    rankSetPercents: [...state.rankSetPercents, percent].slice(-40),
    rankTestPending: false,
  };
  if (meetsScoreBar(rank, percent)) {
    if (asTest) {
      state = {
        ...state,
        rankPassedTests: state.rankPassedTests + 1,
        rankPracticeDays: addPracticeDay(state.rankPracticeDays, set.finishedAt, options.timeZone),
      };
    } else {
      state = {
        ...state,
        rankQualifyingSets: state.rankQualifyingSets + 1,
        rankPracticeDays: addPracticeDay(state.rankPracticeDays, set.finishedAt, options.timeZone),
      };
    }
  }
  if (canAdvance(rank, state)) {
    const upcoming = nextRank(rank);
    if (upcoming) {
      state = {
        ...defaultRankState(),
        rankId: upcoming.id,
      };
    }
  }
  return { ...progress, ...state };
}

export function hydrateRankFromSets(progress: PlayerProgress): PlayerProgress {
  if (progress.rankId && RANK_IDS.has(progress.rankId)) {
    return { ...progress, ...normalizeRankState(progress) };
  }
  let next: PlayerProgress = { ...progress, ...defaultRankState() };
  for (const set of [...(progress.completedSets ?? [])].reverse()) {
    next = applyRankFromSet(next, set);
  }
  return next;
}

export function rankProgress(progress: Partial<RankPathProgress> | Pick<PlayerProgress, 'rankId'>): {
  current: PlayRank;
  next: PlayRank | null;
  questionCount: number;
  setsCleared: number;
  setsRequired: number;
  daysCleared: number;
  daysRequired: number;
  testsPassed: number;
  testsRequired: number;
  gradeNeeded: SetGrade | null;
  scoreBar: number | null;
  averagePercent: number | null;
  averageGrade: SetGrade | null;
  testPending: boolean;
} {
  const state = normalizeRankState(progress);
  const current = rankById(state.rankId);
  const next = nextRank(current);
  const average = averagePercent(state.rankSetPercents);
  return {
    current,
    next,
    questionCount: current.questionCount,
    setsCleared: state.rankQualifyingSets,
    setsRequired: current.advance?.setsRequired ?? 0,
    daysCleared: state.rankPracticeDays.length,
    daysRequired: current.advance?.daysRequired ?? 0,
    testsPassed: state.rankPassedTests,
    testsRequired: current.advance?.testsRequired ?? 0,
    gradeNeeded: current.advance?.gradeNeeded ?? null,
    scoreBar: current.advance ? GRADE_MINIMUM[current.advance.gradeNeeded] : null,
    averagePercent: average,
    averageGrade: average === null ? null : gradeFromPercent(average),
    testPending: state.rankTestPending,
  };
}

export function rankHowToCopy(progress: Partial<RankPathProgress> | Pick<PlayerProgress, 'rankId'>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next) return `You're at ${ranks.current.name}, my top rank.`;
  return `To reach ${ranks.next.name}, finish 40 strong sets on 15 different days, and pass 4 tests.`;
}

export function rankPathProgressCopy(progress: Partial<RankPathProgress> | Pick<PlayerProgress, 'rankId'>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next || ranks.scoreBar === null) return rankHowToCopy(progress);
  return `${rankHowToCopy(progress)} A strong set or a passed test is ${ranks.scoreBar}% or better. You've finished ${ranks.setsCleared} of ${ranks.setsRequired} strong sets on ${ranks.daysCleared} of ${ranks.daysRequired} days, and passed ${ranks.testsPassed} of ${ranks.testsRequired} tests.`;
}

export function rankBannerPathCopy(progress: Partial<RankPathProgress> | Pick<PlayerProgress, 'rankId'>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next) return "I'm at the top with you";
  return `To reach ${ranks.next.name}, finish 40 strong sets on 15 different days, and pass 4 tests`;
}

export function rankHudLabel(progress: Partial<RankPathProgress>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next || !ranks.gradeNeeded) {
    return `${ranks.current.name} • ${ranks.questionCount} questions in a short set • I'm at the top with you`;
  }
  return `${ranks.current.name} • ${ranks.questionCount} questions in a short set • ${rankBannerPathCopy(progress)}`;
}

export function rankGrowthCopy(progress: Partial<RankPathProgress>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next || !ranks.gradeNeeded) {
    return `You're with me at ${ranks.current.name}. I give you ${ranks.questionCount} questions in a short set. This is my top rank.`;
  }
  return `You're with me at ${ranks.current.name}. I give you ${ranks.questionCount} questions in a short set. Next I'll move you to ${ranks.next.name}, with ${ranks.next.questionCount} questions in a short set. ${rankPathProgressCopy(progress)} ${GRADE_BAND_COPY} Your scores keep adding up.`;
}
