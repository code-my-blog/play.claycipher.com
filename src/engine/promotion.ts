import type { CompletedSet, DifficultyId, PlayerProgress } from '../types/game';
import { clampDifficulty } from './adaptive';
import { setPercent } from './ranks';

export const DEFAULT_PROMOTION_BAR = 80;
export const MAX_PLAY_LEVEL = 12;
export const PROMOTION_BAR_CHOICES = [80, 85, 90, 95, 100] as const;

export function normalizePromotionBar(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_PROMOTION_BAR;
  return Math.max(1, Math.min(100, Math.round(value)));
}

export function normalizePlayLevel(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(MAX_PLAY_LEVEL, Math.round(value)));
}

export function meetsPromotionBar(
  score: { correct: number; attempted: number } | null | undefined,
  bar: number
): boolean {
  if (!score) return false;
  const percent = setPercent(score);
  if (percent === null) return false;
  return percent >= normalizePromotionBar(bar);
}

export function canOfferLevelUp(
  set: Pick<CompletedSet, 'score'> | null | undefined,
  progress: Pick<PlayerProgress, 'promotionBarPercent' | 'playLevel'>
): boolean {
  if (!set) return false;
  if (normalizePlayLevel(progress.playLevel) >= MAX_PLAY_LEVEL) return false;
  return meetsPromotionBar(set.score, progress.promotionBarPercent);
}

export function difficultyForPlayLevel(start: DifficultyId, playLevel: number): DifficultyId {
  const fromLevel = playLevel >= 3 ? 3 : playLevel === 2 ? 2 : 1;
  return clampDifficulty(Math.max(start, fromLevel));
}

export function nextPlayLevel(playLevel: number): number {
  return Math.min(MAX_PLAY_LEVEL, normalizePlayLevel(playLevel) + 1);
}

export function promotionCopy(bar: number, met: boolean): string {
  const standard = normalizePromotionBar(bar);
  if (met) {
    return `This set met your ${standard}% bar. You can Level up, or Master this more with a newer set at this level.`;
  }
  return `This set is below your ${standard}% bar, so I will keep you at this level. Master this more starts a newer set. Every class, lab, chapter, and boss stays open.`;
}
