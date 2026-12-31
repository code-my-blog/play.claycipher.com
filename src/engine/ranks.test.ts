import { describe, expect, it } from 'vitest';
import { createDefaultProgress, resetPreferences } from './storage';
import { applyRankFromSet, gradeFromPercent, PLAY_RANKS, rankProgress } from './ranks';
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

function finishSet(state: PlayerProgress, correct: number, attempted: number, id: string): PlayerProgress {
  const set = buildCompletedSet({
    id,
    mode: 'sprint',
    title: 'Orbit Sprint • Random Mix',
    items: items(correct, attempted),
  });
  return applyRankFromSet({ ...state, completedSets: [set, ...(state.completedSets ?? [])] }, set);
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
    expect(gradeFromPercent(90)).toBe('A+');
    expect(gradeFromPercent(94)).toBe('A+');
    expect(gradeFromPercent(95)).toBe('A++');
    expect(gradeFromPercent(97)).toBe('A++');
    expect(gradeFromPercent(98)).toBe('A+++');
    expect(gradeFromPercent(100)).toBe('A+++');
  });

  it('advances only after the required sets at that rank meet the average grade', () => {
    let state = createDefaultProgress();
    state = finishSet(state, 4, 5, 'spark-1');
    expect(rankProgress(state).current.name).toBe('Spark');
    expect(rankProgress(state).setsCleared).toBe(1);
    expect(rankProgress(state).averageGrade).toBe('A');

    state = finishSet(state, 4, 5, 'spark-low');
    expect(rankProgress(state).current.name).toBe('Spark');
    expect(rankProgress(state).averageGrade).toBe('A');

    state = finishSet(state, 5, 5, 'spark-high-1');
    state = finishSet(state, 5, 5, 'spark-high-2');
    expect(rankProgress(state).current.name).toBe('Comet');
    expect(rankProgress(state).questionCount).toBe(16);
    expect(rankProgress(state).gradeNeeded).toBe('A++');
    expect(state.overallScore.points).toBe(0);
    expect(state.completedSets).toHaveLength(4);
  });

  it('keeps rank and cumulative scores after a preference reset', () => {
    let state = createDefaultProgress();
    state = finishSet(state, 5, 5, 'keep-1');
    state = finishSet(state, 5, 5, 'keep-2');
    expect(rankProgress(state).current.name).toBe('Comet');
    const reset = resetPreferences({ ...state, preferencesSet: true, timedSets: true, overallScore: { correct: 9, attempted: 10, attempts: 2, points: 9 } });
    expect(reset.preferencesSet).toBe(false);
    expect(rankProgress(reset).current.name).toBe('Comet');
    expect(reset.overallScore.points).toBe(9);
  });
});
