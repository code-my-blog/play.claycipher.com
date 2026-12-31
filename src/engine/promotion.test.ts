import { describe, expect, it } from 'vitest';
import { createDefaultProgress, resetPreferences } from './storage';
import {
  canOfferLevelUp,
  DEFAULT_PROMOTION_BAR,
  difficultyForPlayLevel,
  meetsPromotionBar,
  normalizePromotionBar,
} from './promotion';
import { buildCompletedSet } from './setHistory';
import type { SetReviewItem } from '../types/game';

function items(correct: number, attempted: number): SetReviewItem[] {
  return Array.from({ length: attempted }, (_, index) => ({
    id: `q-${index}`,
    prompt: `Question ${index + 1}`,
    kidAnswer: index < correct ? 'yes' : 'no',
    correctAnswer: 'yes',
    isCorrect: index < correct,
  }));
}

describe('post-set promotion bar', () => {
  it('defaults the personal bar to 80% and offers Level up at or above that bar', () => {
    const progress = createDefaultProgress();
    expect(progress.promotionBarPercent).toBe(DEFAULT_PROMOTION_BAR);
    expect(progress.playLevel).toBe(1);
    expect(meetsPromotionBar({ correct: 4, attempted: 5 }, 80)).toBe(true);
    expect(meetsPromotionBar({ correct: 3, attempted: 5 }, 80)).toBe(false);
    const high = buildCompletedSet({ mode: 'sprint', title: 'Orbit', items: items(4, 5) });
    const low = buildCompletedSet({ mode: 'sprint', title: 'Orbit', items: items(3, 5) });
    expect(canOfferLevelUp(high, progress)).toBe(true);
    expect(canOfferLevelUp(low, progress)).toBe(false);
  });

  it('lets a kid keep a 95% bar so 90% does not offer Level up', () => {
    expect(normalizePromotionBar(95)).toBe(95);
    expect(meetsPromotionBar({ correct: 9, attempted: 10 }, 95)).toBe(false);
    expect(meetsPromotionBar({ correct: 19, attempted: 20 }, 95)).toBe(true);
    const progress = { ...createDefaultProgress(), promotionBarPercent: 95 };
    const ninety = buildCompletedSet({ mode: 'exam', title: 'Exam Prep set', items: items(9, 10) });
    expect(canOfferLevelUp(ninety, progress)).toBe(false);
  });

  it('resets the personal bar with preferences and keeps scores', () => {
    const state = {
      ...createDefaultProgress(),
      promotionBarPercent: 95,
      playLevel: 4,
      preferencesSet: true,
      overallScore: { correct: 9, attempted: 10, attempts: 2, points: 9 },
    };
    const reset = resetPreferences(state);
    expect(reset.promotionBarPercent).toBe(80);
    expect(reset.playLevel).toBe(4);
    expect(reset.overallScore.points).toBe(9);
  });

  it('raises question difficulty with play level without dropping the starting choice', () => {
    expect(difficultyForPlayLevel(1, 1)).toBe(1);
    expect(difficultyForPlayLevel(1, 2)).toBe(2);
    expect(difficultyForPlayLevel(1, 3)).toBe(3);
    expect(difficultyForPlayLevel(3, 1)).toBe(3);
  });
});
