import { describe, expect, it } from 'vitest';
import {
  celebrationSoundAllowed,
  constellationLitCount,
  isStreakCelebration,
  streakReachedCelebration,
} from './streakCelebration';

describe('streak celebrations', () => {
  it('fires on every tenth correct answer in a row', () => {
    expect(isStreakCelebration(9)).toBe(false);
    expect(isStreakCelebration(10)).toBe(true);
    expect(isStreakCelebration(20)).toBe(true);
    expect(streakReachedCelebration(9, 10)).toBe(true);
    expect(streakReachedCelebration(10, 10)).toBe(false);
    expect(streakReachedCelebration(10, 0)).toBe(false);
  });

  it('lights one constellation star per correct answer and fills the shape on the tenth', () => {
    expect(constellationLitCount(0)).toBe(0);
    expect(constellationLitCount(1)).toBe(1);
    expect(constellationLitCount(9)).toBe(9);
    expect(constellationLitCount(10)).toBe(10);
    expect(constellationLitCount(11)).toBe(1);
  });

  it('keeps celebration sound off in focus mode', () => {
    expect(celebrationSoundAllowed({ focusMode: false, soundEnabled: true })).toBe(true);
    expect(celebrationSoundAllowed({ focusMode: true, soundEnabled: true })).toBe(false);
    expect(celebrationSoundAllowed({ focusMode: false, soundEnabled: false })).toBe(false);
  });
});
