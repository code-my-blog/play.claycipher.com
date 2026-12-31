import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from './storage';
import { PLAY_RANKS } from './ranks';
import {
  isPerpetualSession,
  normalizeSessionLength,
  resolveSessionQuestionCount,
  sessionHudLabel,
  sessionLengthLabel,
} from './sessionLength';

describe('session length', () => {
  it('keeps short sets between 15 and 20 questions at every rank', () => {
    expect(PLAY_RANKS.map((rank) => rank.questionCount)).toEqual([15, 16, 18, 19, 20]);
    expect(PLAY_RANKS.every((rank) => rank.questionCount >= 15 && rank.questionCount <= 20)).toBe(true);
    expect(PLAY_RANKS.map((rank) => rank.advance?.gradeNeeded ?? null)).toEqual(['A+', 'A++', 'A++', 'A+++', null]);
    expect(PLAY_RANKS.map((rank) => rank.advance?.setsRequired ?? 0)).toEqual([40, 40, 40, 40, 0]);
  });

  it('uses the saved length for short, 50, 100, and perpetual play', () => {
    const spark = createDefaultProgress();
    expect(normalizeSessionLength(undefined)).toBe('short');
    expect(resolveSessionQuestionCount(spark)).toBe(15);
    expect(resolveSessionQuestionCount({ ...spark, sessionLength: '50' })).toBe(50);
    expect(resolveSessionQuestionCount({ ...spark, sessionLength: '100' })).toBe(100);
    expect(isPerpetualSession('perpetual')).toBe(true);
    expect(sessionLengthLabel({ ...spark, sessionLength: 'perpetual' })).toBe('until I stop');
    expect(sessionHudLabel({ ...spark, sessionLength: '50' })).toContain('50 questions');
    expect(sessionHudLabel(spark)).toBe(
      'Spark • 15 questions • To reach Comet, finish 40 strong sets on 15 different days, and pass 4 tests'
    );
    expect(sessionHudLabel(spark)).not.toContain('raise you to');
    expect(sessionHudLabel(spark)).not.toContain('at A+');
  });
});
