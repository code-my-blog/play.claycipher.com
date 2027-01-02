import type { CurriculumMode, CurriculumTrackId, GameModeId, PlayerProgress, QuizQuestion, SubjectId } from '../types/game';
import { applyAdaptiveResult, clampDifficulty } from './adaptive';
import {
  ALL_INDIA_TRACKS,
  applyCurriculumSelection,
  normalizeCurriculumFields,
  resolveCurriculumSelection,
} from './curriculumSelection';
import { applyMastery, conceptsForQuestion } from './mastery';
import { bindKidQuestionState, newQuestionSeed, prepareReadyPool } from './readyPool';
import { hydrateSharedQuestionPool } from './sharedQuestionPool';
import './generators';
import { mergeMilestones, normalizeMilestones } from './milestones';
import { defaultRankState, hydrateRankFromSets, mergeRankState, normalizeRankState } from './ranks';
import { DEFAULT_PROMOTION_BAR, normalizePlayLevel, normalizePromotionBar } from './promotion';
import { normalizeSessionLength } from './sessionLength';
import { mergeCompletedSets, normalizeCompletedSets } from './setHistory';
import {
  addAttemptCount,
  addAttemptResult,
  emptyScore,
  mergeScoreBucket,
  mergeScoreMaps,
  normalizeScore,
  scoreScopeKeys,
} from './scoring';

const STORAGE_KEY = 'astrobubby_player_v1';

const EMPTY_SUBJECT_STATS: Record<SubjectId, { answered: number; correct: number }> = {
  math: { answered: 0, correct: 0 },
  science: { answered: 0, correct: 0 },
  physics: { answered: 0, correct: 0 },
  chemistry: { answered: 0, correct: 0 },
  biology: { answered: 0, correct: 0 },
  english: { answered: 0, correct: 0 },
};

export function createDefaultProgress(): PlayerProgress {
  return {
    onboarded: false,
    playerName: 'Astro Explorer',
    grade: 8,
    board: 'combined',
    curriculumMode: 'all-india',
    curriculumTracks: [...ALL_INDIA_TRACKS],
    theme: 'cosmic',
    mode: 'lab',
    xp: 0,
    stars: 0,
    streak: 0,
    bestStreak: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    completedChapters: [],
    completedLabs: [],
    defeatedBosses: [],
    subjectStats: structuredClone(EMPTY_SUBJECT_STATS),
    soundEnabled: true,
    landingSeen: false,
    preferencesSet: false,
    preferencesCleared: false,
    modeChosen: false,
    focusSubjects: ['math', 'science', 'english'],
    difficulty: 1,
    negativeMarking: false,
    focusMode: false,
    timedSets: false,
    promotionBarPercent: DEFAULT_PROMOTION_BAR,
    playLevel: 1,
    sessionLength: 'short',
    adaptiveLevels: {},
    seenQuestionKeys: [],
    lastQuestionKey: null,
    fire: 0,
    mastery: {},
    scoredQuestionKeys: [],
    overallScore: emptyScore(),
    subjectScores: {},
    chapterScores: {},
    modeScores: {},
    milestones: [],
    completedSets: [],
    ...defaultRankState(),
    questionSeed: 0,
    readyQuestionIds: [],
    readyPoolCursor: 0,
    perfectReadyBoost: false,
  };
}

function withQuestionBankState(progress: PlayerProgress, prepareReady = false): PlayerProgress {
  hydrateSharedQuestionPool();
  const curriculum = normalizeCurriculumFields(progress);
  const next: PlayerProgress = {
    ...progress,
    ...curriculum,
    questionSeed: progress.questionSeed > 0 ? progress.questionSeed : newQuestionSeed(),
    readyQuestionIds: Array.isArray(progress.readyQuestionIds) ? progress.readyQuestionIds : [],
    readyPoolCursor: typeof progress.readyPoolCursor === 'number' ? progress.readyPoolCursor : 0,
    perfectReadyBoost: Boolean(progress.perfectReadyBoost),
    seenQuestionKeys: Array.isArray(progress.seenQuestionKeys) ? progress.seenQuestionKeys.slice(-10000) : [],
  };
  const prepared = prepareReady ? prepareReadyPool(next) : next;
  bindKidQuestionState(prepared);
  return prepared;
}

export function updateCurriculumSelection(
  progress: PlayerProgress,
  mode: CurriculumMode,
  tracks?: CurriculumTrackId[]
): PlayerProgress {
  return withQuestionBankState(applyCurriculumSelection(progress, mode, tracks), true);
}

export { applyCurriculumSelection, normalizeCurriculumFields, resolveCurriculumSelection };

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return withQuestionBankState(createDefaultProgress(), true);
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const defaults = createDefaultProgress();
    const loaded: PlayerProgress = {
      ...defaults,
      ...parsed,
      ...normalizeCurriculumFields(parsed),
      // Returning players who already have a save should not be forced through first-visit again.
      landingSeen: parsed.landingSeen ?? Boolean(parsed.preferencesSet ?? true),
      preferencesSet:
        parsed.preferencesCleared && parsed.preferencesSet !== true ? false : (parsed.preferencesSet ?? true),
      preferencesCleared: Boolean(parsed.preferencesCleared) && parsed.preferencesSet !== true,
      modeChosen:
        parsed.preferencesCleared && parsed.preferencesSet !== true
          ? false
          : (parsed.modeChosen ?? Boolean(parsed.preferencesSet ?? parsed.landingSeen)),
      focusSubjects: parsed.focusSubjects?.length ? parsed.focusSubjects : defaults.focusSubjects,
      difficulty: clampDifficulty(Number(parsed.difficulty ?? defaults.difficulty)),
      negativeMarking: Boolean(parsed.negativeMarking),
      focusMode: Boolean(parsed.focusMode),
      timedSets: Boolean(parsed.timedSets),
      promotionBarPercent: normalizePromotionBar(parsed.promotionBarPercent),
      playLevel: normalizePlayLevel(parsed.playLevel),
      sessionLength: normalizeSessionLength(parsed.sessionLength),
      adaptiveLevels: parsed.adaptiveLevels ?? {},
      seenQuestionKeys: Array.isArray(parsed.seenQuestionKeys) ? parsed.seenQuestionKeys.slice(-10000) : [],
      lastQuestionKey: parsed.lastQuestionKey ?? null,
      fire: typeof parsed.fire === 'number' ? parsed.fire : 0,
      mastery: parsed.mastery ?? {},
      scoredQuestionKeys: Array.isArray(parsed.scoredQuestionKeys) ? parsed.scoredQuestionKeys.slice(-2000) : [],
      overallScore: normalizeScore(parsed.overallScore),
      subjectScores: Object.fromEntries(
        Object.entries(parsed.subjectScores ?? {}).map(([key, value]) => [key, normalizeScore(value)])
      ),
      chapterScores: Object.fromEntries(
        Object.entries(parsed.chapterScores ?? {}).map(([key, value]) => [key, normalizeScore(value)])
      ),
      modeScores: Object.fromEntries(
        Object.entries(parsed.modeScores ?? {}).map(([key, value]) => [key, normalizeScore(value)])
      ),
      subjectStats: {
        ...structuredClone(EMPTY_SUBJECT_STATS),
        ...(parsed.subjectStats ?? {}),
      },
      milestones: normalizeMilestones(parsed.milestones),
      completedSets: normalizeCompletedSets(parsed.completedSets),
      ...normalizeRankState(parsed),
    };
    if (parsed.rankId == null) {
      return withQuestionBankState(
        hydrateRankFromSets({
          ...loaded,
          rankId: undefined as unknown as PlayerProgress['rankId'],
          rankSetPercents: [],
          rankQualifyingSets: 0,
          rankPracticeDays: [],
          rankPassedTests: 0,
          rankTestPending: false,
        }),
        true
      );
    }
    return withQuestionBankState(loaded, true);
  } catch {
    return withQuestionBankState(createDefaultProgress(), true);
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    const next = withQuestionBankState(progress, (progress.readyQuestionIds?.length ?? 0) === 0);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in private browsing modes
  }
}

export function resetProgress(): PlayerProgress {
  const fresh = withQuestionBankState(createDefaultProgress(), true);
  saveProgress(fresh);
  return fresh;
}

export function resetPreferences(progress: PlayerProgress): PlayerProgress {
  const defaults = createDefaultProgress();
  return {
    ...progress,
    grade: defaults.grade,
    focusSubjects: [...defaults.focusSubjects],
    difficulty: defaults.difficulty,
    negativeMarking: defaults.negativeMarking,
    timedSets: defaults.timedSets,
    promotionBarPercent: defaults.promotionBarPercent,
    sessionLength: defaults.sessionLength,
    adaptiveLevels: {},
    preferencesSet: false,
    preferencesCleared: true,
    modeChosen: false,
    landingSeen: false,
  };
}

export function rememberQuestions(prev: PlayerProgress, keys: string[], lastKey: string | null): PlayerProgress {
  const merged = [...prev.seenQuestionKeys];
  for (const key of keys) {
    if (!merged.includes(key)) merged.push(key);
  }
  const served = new Set(keys);
  return {
    ...prev,
    seenQuestionKeys: merged.slice(-10000),
    lastQuestionKey: lastKey,
    readyQuestionIds: (prev.readyQuestionIds ?? []).filter((id) => !served.has(id)),
  };
}

export function hasScoredQuestion(progress: PlayerProgress, scoreKey: string | undefined): boolean {
  return Boolean(scoreKey && (progress.scoredQuestionKeys ?? []).includes(scoreKey));
}

export function recordAnswer(
  prev: PlayerProgress,
  subject: SubjectId,
  isCorrect: boolean,
  bonusXp = 0,
  question?: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
  scoreKey?: string,
  mode?: GameModeId
): PlayerProgress {
  if (hasScoredQuestion(prev, scoreKey)) {
    return prev;
  }

  const nextStreak = isCorrect ? prev.streak + 1 : 0;
  const gainedXp = isCorrect ? 20 + Math.min(nextStreak, 5) * 5 + bonusXp : 0;
  const gainedStars = isCorrect ? 1 : 0;
  const prevSub = prev.subjectStats[subject] ?? { answered: 0, correct: 0 };
  const conceptKeys = question ? conceptsForQuestion(question).map((concept) => concept.id) : [];
  if (question?.chapterId) conceptKeys.push(`chapter:${question.chapterId}`);
  conceptKeys.push(`subject:${subject}`);
  const masteryResult = applyMastery(prev.mastery ?? {}, conceptKeys, isCorrect);
  const masteryStars = masteryResult.leveledUp.length * 2;
  const nextFire = isCorrect ? Math.min(100, (prev.fire ?? 0) + 12 + masteryResult.leveledUp.length * 8) : Math.max(0, (prev.fire ?? 0) - 18);
  const negativeMarking = Boolean(prev.negativeMarking);
  const scopes = scoreScopeKeys({ subject, chapterId: question?.chapterId, mode });
  const nextSubjectScores = { ...(prev.subjectScores ?? {}) };
  const nextChapterScores = { ...(prev.chapterScores ?? {}) };
  const nextModeScores = { ...(prev.modeScores ?? {}) };
  for (const scope of scopes) {
    if (scope.startsWith('subject:') || scope.startsWith('topic:')) {
      nextSubjectScores[scope] = addAttemptResult(nextSubjectScores[scope], isCorrect, negativeMarking);
    } else if (scope.startsWith('chapter:')) {
      nextChapterScores[scope] = addAttemptResult(nextChapterScores[scope], isCorrect, negativeMarking);
    } else if (scope.startsWith('mode:')) {
      nextModeScores[scope] = addAttemptResult(nextModeScores[scope], isCorrect, negativeMarking);
    }
  }
  nextSubjectScores[subject] = addAttemptResult(
    nextSubjectScores[subject] ?? prev.subjectScores?.[subject],
    isCorrect,
    negativeMarking
  );
  const adaptiveQuestion = question ?? { subject, prompt: '', explanation: '' };
  const nextAdaptive = applyAdaptiveResult(prev.adaptiveLevels, adaptiveQuestion, isCorrect, prev.difficulty ?? 1);

  return {
    ...prev,
    xp: prev.xp + gainedXp,
    stars: prev.stars + gainedStars + masteryStars,
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    totalAnswered: prev.totalAnswered + 1,
    totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
    fire: nextFire,
    mastery: masteryResult.mastery,
    scoredQuestionKeys: scoreKey
      ? [...(prev.scoredQuestionKeys ?? []), scoreKey].slice(-2000)
      : prev.scoredQuestionKeys ?? [],
    overallScore: addAttemptResult(prev.overallScore, isCorrect, negativeMarking),
    subjectScores: nextSubjectScores,
    chapterScores: nextChapterScores,
    modeScores: nextModeScores,
    adaptiveLevels: nextAdaptive,
    subjectStats: {
      ...prev.subjectStats,
      [subject]: {
        answered: prevSub.answered + 1,
        correct: prevSub.correct + (isCorrect ? 1 : 0),
      },
    },
  };
}

export function recordAttempt(
  prev: PlayerProgress,
  options: { subject?: SubjectId; chapterId?: string | null; mode: GameModeId }
): PlayerProgress {
  const nextChapterScores = { ...(prev.chapterScores ?? {}) };
  const nextModeScores = { ...(prev.modeScores ?? {}) };
  const nextSubjectScores = { ...(prev.subjectScores ?? {}) };
  if (options.chapterId) {
    nextChapterScores[`chapter:${options.chapterId}`] = addAttemptCount(nextChapterScores[`chapter:${options.chapterId}`]);
  } else if (options.subject) {
    nextSubjectScores[`topic:${options.subject}`] = addAttemptCount(nextSubjectScores[`topic:${options.subject}`]);
  }
  nextModeScores[`mode:${options.mode}`] = addAttemptCount(nextModeScores[`mode:${options.mode}`]);
  return {
    ...prev,
    overallScore: addAttemptCount(prev.overallScore),
    chapterScores: nextChapterScores,
    modeScores: nextModeScores,
    subjectScores: nextSubjectScores,
  };
}

function mergeMastery(
  left: PlayerProgress['mastery'] | undefined,
  right: PlayerProgress['mastery'] | undefined
): PlayerProgress['mastery'] {
  const next = { ...(left ?? {}) };
  for (const [key, value] of Object.entries(right ?? {})) {
    const current = next[key];
    if (!current || value.correct > current.correct) next[key] = value;
  }
  return next;
}

function unionKeys(left: string[] | undefined, right: string[] | undefined, cap: number): string[] {
  const merged: string[] = [];
  for (const key of [...(left ?? []), ...(right ?? [])]) {
    if (!merged.includes(key)) merged.push(key);
  }
  return merged.slice(-cap);
}

export function mergeProgress(local: PlayerProgress, remote: Partial<PlayerProgress> | null | undefined): PlayerProgress {
  if (!remote) return local;
  const curriculum = normalizeCurriculumFields({
    board: local.curriculumMode ? local.board : (remote.board ?? local.board),
    curriculumMode: local.curriculumMode ?? remote.curriculumMode,
    curriculumTracks: local.curriculumTracks ?? remote.curriculumTracks,
  });
  return {
    ...local,
    ...remote,
    ...curriculum,
    questionSeed: local.questionSeed > 0 ? local.questionSeed : (remote.questionSeed ?? local.questionSeed),
    readyQuestionIds: unionKeys(local.readyQuestionIds, remote.readyQuestionIds, 72),
    readyPoolCursor: Math.max(local.readyPoolCursor ?? 0, remote.readyPoolCursor ?? 0),
    perfectReadyBoost: Boolean(local.perfectReadyBoost || remote.perfectReadyBoost),
    xp: Math.max(local.xp, remote.xp ?? 0),
    stars: Math.max(local.stars, remote.stars ?? 0),
    bestStreak: Math.max(local.bestStreak, remote.bestStreak ?? 0),
    totalAnswered: Math.max(local.totalAnswered, remote.totalAnswered ?? 0),
    totalCorrect: Math.max(local.totalCorrect, remote.totalCorrect ?? 0),
    fire: Math.max(local.fire ?? 0, remote.fire ?? 0),
    seenQuestionKeys: unionKeys(local.seenQuestionKeys, remote.seenQuestionKeys, 10000),
    scoredQuestionKeys: unionKeys(local.scoredQuestionKeys, remote.scoredQuestionKeys, 2000),
    overallScore: mergeScoreBucket(local.overallScore, remote.overallScore),
    subjectScores: mergeScoreMaps(local.subjectScores, remote.subjectScores),
    chapterScores: mergeScoreMaps(local.chapterScores, remote.chapterScores),
    modeScores: mergeScoreMaps(local.modeScores, remote.modeScores),
    mastery: mergeMastery(local.mastery, remote.mastery),
    completedChapters: unionKeys(local.completedChapters, remote.completedChapters, 200),
    completedLabs: unionKeys(local.completedLabs, remote.completedLabs, 200),
    defeatedBosses: unionKeys(local.defeatedBosses, remote.defeatedBosses, 50),
    landingSeen: Boolean(local.landingSeen || remote.landingSeen || local.preferencesSet || remote.preferencesSet),
    milestones: mergeMilestones(local.milestones, remote.milestones),
    completedSets: mergeCompletedSets(local.completedSets, remote.completedSets),
    ...mergeRankState(normalizeRankState(local), remote),
    playLevel: Math.max(normalizePlayLevel(local.playLevel), normalizePlayLevel(remote.playLevel)),
    ...mergedPreferences(local, remote),
    modeChosen:
      Boolean(local.preferencesCleared) && !local.preferencesSet
        ? false
        : Boolean(local.modeChosen || remote.modeChosen),
  };
}

function mergedPreferences(
  local: PlayerProgress,
  remote: Partial<PlayerProgress>
): Pick<PlayerProgress, 'preferencesSet' | 'preferencesCleared' | 'grade' | 'focusSubjects' | 'difficulty' | 'negativeMarking' | 'timedSets' | 'promotionBarPercent' | 'sessionLength' | 'adaptiveLevels'> {
  const localCleared = Boolean(local.preferencesCleared) && !local.preferencesSet;
  const remoteCleared = Boolean(remote.preferencesCleared) && !remote.preferencesSet;
  if (localCleared) {
    return {
      preferencesSet: false,
      preferencesCleared: true,
      grade: local.grade,
      focusSubjects: local.focusSubjects,
      difficulty: local.difficulty,
      negativeMarking: local.negativeMarking,
      timedSets: Boolean(local.timedSets),
      promotionBarPercent: normalizePromotionBar(local.promotionBarPercent),
      sessionLength: normalizeSessionLength(local.sessionLength),
      adaptiveLevels: local.adaptiveLevels ?? {},
    };
  }
  if (!local.preferencesSet && remote.preferencesSet) {
    return {
      preferencesSet: true,
      preferencesCleared: false,
      grade: remote.grade ?? local.grade,
      focusSubjects: remote.focusSubjects?.length ? remote.focusSubjects : local.focusSubjects,
      difficulty: remote.difficulty ?? local.difficulty,
      negativeMarking: Boolean(remote.negativeMarking),
      timedSets: Boolean(remote.timedSets),
      promotionBarPercent: normalizePromotionBar(remote.promotionBarPercent ?? local.promotionBarPercent),
      sessionLength: normalizeSessionLength(remote.sessionLength ?? local.sessionLength),
      adaptiveLevels: { ...(remote.adaptiveLevels ?? {}), ...(local.adaptiveLevels ?? {}) },
    };
  }
  return {
    preferencesSet: Boolean(local.preferencesSet || remote.preferencesSet) && !remoteCleared,
    preferencesCleared: remoteCleared,
    grade: local.preferencesSet ? local.grade : (remote.grade ?? local.grade),
    focusSubjects: local.preferencesSet ? local.focusSubjects : (remote.focusSubjects ?? local.focusSubjects),
    difficulty: local.preferencesSet ? local.difficulty : (remote.difficulty ?? local.difficulty),
    negativeMarking: local.preferencesSet ? local.negativeMarking : Boolean(remote.negativeMarking),
    timedSets: local.preferencesSet ? Boolean(local.timedSets) : Boolean(remote.timedSets),
    promotionBarPercent: local.preferencesSet
      ? normalizePromotionBar(local.promotionBarPercent)
      : normalizePromotionBar(remote.promotionBarPercent ?? local.promotionBarPercent),
    sessionLength: local.preferencesSet
      ? normalizeSessionLength(local.sessionLength)
      : normalizeSessionLength(remote.sessionLength ?? local.sessionLength),
    adaptiveLevels: { ...(remote.adaptiveLevels ?? {}), ...(local.adaptiveLevels ?? {}) },
  };
}

export function getLevelFromXp(xp: number): { level: number; currentXp: number; nextLevelXp: number } {
  const level = Math.floor(xp / 120) + 1;
  return {
    level,
    currentXp: xp % 120,
    nextLevelXp: 120,
  };
}
