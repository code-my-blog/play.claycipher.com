import type { PlayerProgress, SubjectId } from '../types/game';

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
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...createDefaultProgress(),
      ...parsed,
      subjectStats: {
        ...structuredClone(EMPTY_SUBJECT_STATS),
        ...(parsed.subjectStats ?? {}),
      },
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in private browsing modes
  }
}

export function resetProgress(): PlayerProgress {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

export function recordAnswer(
  prev: PlayerProgress,
  subject: SubjectId,
  isCorrect: boolean,
  bonusXp = 0
): PlayerProgress {
  const nextStreak = isCorrect ? prev.streak + 1 : 0;
  const gainedXp = isCorrect ? 20 + Math.min(nextStreak, 5) * 5 + bonusXp : 0;
  const gainedStars = isCorrect ? 1 : 0;
  const prevSub = prev.subjectStats[subject] ?? { answered: 0, correct: 0 };

  return {
    ...prev,
    xp: prev.xp + gainedXp,
    stars: prev.stars + gainedStars,
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    totalAnswered: prev.totalAnswered + 1,
    totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
    subjectStats: {
      ...prev.subjectStats,
      [subject]: {
        answered: prevSub.answered + 1,
        correct: prevSub.correct + (isCorrect ? 1 : 0),
      },
    },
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
