import { describe, expect, it } from 'vitest';
import { createDefaultProgress, resetPreferences } from './storage';
import {
  applyRankFromSet,
  defaultRankState,
  gradeFromPercent,
  PLAY_RANKS,
  rankBannerPathCopy,
  rankHowToCopy,
  rankHudLabel,
  rankProgress,
  startRankTest,
} from './ranks';
import { buildCompletedSet } from './setHistory';
import type { PlayerProgress, SetReviewItem } from '../types/game';

function items(correct: number, attempted: number): SetReviewItem[] {
  return Array.from({ length: attempted }, (_, index) => ({
    id: `q-${index}`,
    prompt: `Question ${index + 1}`,
    kidAnswer: index < correct ? 'yes' : 'no',
    correctAnswer: 'yes',
    isCorrect: index < correct,
  }));
}

function finishSet(
  state: PlayerProgress,
  correct: number,
  attempted: number,
  id: string,
  finishedAt: number,
  asTest = false
): PlayerProgress {
  const set = buildCompletedSet({
    id,
    mode: 'sprint',
    title: asTest ? 'Rank test' : 'Orbit Sprint • Random Mix',
    items: items(correct, attempted),
    finishedAt,
  });
  const ready = asTest ? startRankTest({ ...state, completedSets: [set, ...(state.completedSets ?? [])] }) : { ...state, completedSets: [set, ...(state.completedSets ?? [])] };
  return applyRankFromSet(ready, set, { asTest, timeZone: 'America/New_York' });
}

function dayStamp(day: number): number {
  return Date.UTC(2026, 0, day, 17, 0, 0);
}

describe('play ranks', () => {
  it('starts a new kid at Spark with 15 questions and names the grade for the next rank', () => {
    const ranks = rankProgress(createDefaultProgress());
    expect(ranks.current.name).toBe('Spark');
    expect(ranks.questionCount).toBe(15);
    expect(ranks.next?.name).toBe('Comet');
    expect(ranks.gradeNeeded).toBe('A+');
    expect(PLAY_RANKS.map((rank) => rank.name)).toEqual(['Spark', 'Comet', 'Nebula', 'Galaxy', 'Cosmos']);
    expect(PLAY_RANKS.map((rank) => rank.questionCount)).toEqual([15, 16, 18, 19, 20]);
    expect(PLAY_RANKS.map((rank) => rank.advance?.gradeNeeded ?? null)).toEqual(['A+', 'A++', 'A++', 'A+++', null]);
    expect(PLAY_RANKS.map((rank) => rank.advance?.setsRequired ?? 0)).toEqual([40, 40, 40, 40, 0]);
    expect(PLAY_RANKS.map((rank) => rank.advance?.daysRequired ?? 0)).toEqual([15, 15, 15, 15, 0]);
    expect(PLAY_RANKS.map((rank) => rank.advance?.testsRequired ?? 0)).toEqual([4, 4, 4, 4, 0]);
    expect(gradeFromPercent(90)).toBe('A+');
    expect(gradeFromPercent(94)).toBe('A+');
    expect(gradeFromPercent(95)).toBe('A++');
    expect(gradeFromPercent(97)).toBe('A++');
    expect(gradeFromPercent(98)).toBe('A+++');
    expect(gradeFromPercent(100)).toBe('A+++');
    expect(rankHowToCopy(createDefaultProgress())).toBe(
      'To reach Comet, finish 40 strong sets on 15 different days, and pass 4 tests.'
    );
    expect(rankBannerPathCopy(createDefaultProgress())).toBe(
      'To reach Comet, finish 40 strong sets on 15 different days, and pass 4 tests'
    );
    expect(rankHudLabel(createDefaultProgress())).toContain(
      'To reach Comet, finish 40 strong sets on 15 different days, and pass 4 tests'
    );
    expect(rankHudLabel(createDefaultProgress())).not.toContain('raise you to');
  });

  it('does not rank a kid up after 40 strong sets on one day', () => {
    let state = createDefaultProgress();
    for (let index = 0; index < 40; index += 1) {
      state = finishSet(state, 5, 5, `same-day-${index}`, dayStamp(2) + index * 60_000);
    }
    for (let index = 0; index < 4; index += 1) {
      state = finishSet(state, 5, 5, `same-day-test-${index}`, dayStamp(2) + 3_600_000 + index * 60_000, true);
    }
    expect(rankProgress(state).current.name).toBe('Spark');
    expect(rankProgress(state).setsCleared).toBe(40);
    expect(rankProgress(state).daysCleared).toBe(1);
    expect(rankProgress(state).testsPassed).toBe(4);
  });

  it('advances only after 40 strong sets, 15 days, and 4 passed tests', () => {
    let state = createDefaultProgress();
    state = finishSet(state, 4, 5, 'spark-low', dayStamp(1));
    expect(rankProgress(state).current.name).toBe('Spark');
    expect(rankProgress(state).setsCleared).toBe(0);

    for (let day = 1; day <= 15; day += 1) {
      const setsToday = day <= 10 ? 3 : 2;
      for (let index = 0; index < setsToday; index += 1) {
        state = finishSet(state, 5, 5, `spark-${day}-${index}`, dayStamp(day) + index * 60_000);
      }
    }
    expect(rankProgress(state).setsCleared).toBe(40);
    expect(rankProgress(state).daysCleared).toBe(15);
    expect(rankProgress(state).current.name).toBe('Spark');

    for (let index = 0; index < 3; index += 1) {
      state = finishSet(state, 5, 5, `spark-test-${index}`, dayStamp(15) + 3_600_000 + index * 60_000, true);
    }
    expect(rankProgress(state).testsPassed).toBe(3);
    expect(rankProgress(state).current.name).toBe('Spark');

    state = finishSet(state, 5, 5, 'spark-test-4', dayStamp(16), true);
    expect(rankProgress(state).current.name).toBe('Comet');
    expect(rankProgress(state).questionCount).toBe(16);
    expect(rankProgress(state).gradeNeeded).toBe('A++');
    expect(rankProgress(state).setsCleared).toBe(0);
    expect(state.overallScore.points).toBe(0);
  });

  it('keeps an existing rank and starts the next rank on the new path', () => {
    const comet = {
      ...createDefaultProgress(),
      rankId: 'comet' as const,
      rankSetPercents: [96, 97],
    };
    expect(rankProgress(comet).current.name).toBe('Comet');
    expect(rankProgress(comet).setsCleared).toBe(0);
    expect(rankHowToCopy(comet)).toBe('To reach Nebula, finish 40 strong sets on 15 different days, and pass 4 tests.');
  });

  it('keeps rank and cumulative scores after a preference reset', () => {
    let state: PlayerProgress = {
      ...createDefaultProgress(),
      ...defaultRankState(),
      rankId: 'comet',
      rankQualifyingSets: 4,
      rankPracticeDays: ['2026-01-02'],
      rankPassedTests: 1,
    };
    const reset = resetPreferences({ ...state, preferencesSet: true, timedSets: true, overallScore: { correct: 9, attempted: 10, attempts: 2, points: 9 } });
    expect(reset.preferencesSet).toBe(false);
    expect(rankProgress(reset).current.name).toBe('Comet');
    expect(reset.overallScore.points).toBe(9);
  });
});
