export const STREAK_CELEBRATION_LENGTH = 10;

export const CONSTELLATION_POINTS: ReadonlyArray<readonly [number, number]> = [
  [18, 62],
  [34, 38],
  [52, 54],
  [70, 28],
  [88, 46],
  [104, 22],
  [122, 44],
  [140, 26],
  [158, 50],
  [176, 32],
];

export function isStreakCelebration(streak: number): boolean {
  return Number.isFinite(streak) && streak > 0 && streak % STREAK_CELEBRATION_LENGTH === 0;
}

export function streakReachedCelebration(previousStreak: number, nextStreak: number): boolean {
  return nextStreak > previousStreak && isStreakCelebration(nextStreak);
}

export function constellationLitCount(streak: number): number {
  if (!Number.isFinite(streak) || streak <= 0) return 0;
  const remainder = streak % STREAK_CELEBRATION_LENGTH;
  return remainder === 0 ? STREAK_CELEBRATION_LENGTH : remainder;
}

export function celebrationSoundAllowed(options: { focusMode: boolean; soundEnabled: boolean }): boolean {
  return Boolean(options.soundEnabled) && !options.focusMode;
}
