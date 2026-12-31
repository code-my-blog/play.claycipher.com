import { describe, expect, it } from 'vitest';
import type { QuizQuestion } from '../types/game';
import { CURATED_QUESTIONS } from './questionBank';
import { pickQuestionDeck, questionKey } from './questionPicker';
import { createDefaultProgress, recordAnswer, recordAttempt } from './storage';

function sampleQuestion(overrides: Partial<QuizQuestion> = {}): QuizQuestion {
  return {
    id: 'q-e-phy-test',
    subject: 'physics',
    chapterId: 'ch-e-force',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    prompt: 'The SI unit of force is:',
    options: ['newton (N)', 'joule (J)', 'pascal (Pa)', 'watt (W)'],
    correctIndex: 0,
    hint: 'Named after Isaac Newton.',
    explanation: 'Force is measured in newtons.',
    difficulty: 1,
    ...overrides,
  };
}

describe('AstroBubby hard scoring and retakes', () => {
  it('keeps a larger curated bank than the original 29 questions', () => {
    expect(CURATED_QUESTIONS.length).toBeGreaterThanOrEqual(139);
  });

  it('serves unseen chapter questions on a retake instead of the same set', () => {
    const first = pickQuestionDeck(8, 'combined', {
      subject: 'physics',
      chapterId: 'ch-e-force',
      count: 5,
      hardUnseen: true,
    });
    expect(first.deck).toHaveLength(5);
    const firstKeys = first.deck.map(questionKey);

    const retake = pickQuestionDeck(8, 'combined', {
      subject: 'physics',
      chapterId: 'ch-e-force',
      count: 5,
      seenKeys: first.seenKeys,
      lastKey: first.lastKey,
      hardUnseen: true,
    });
    expect(retake.deck.length).toBeGreaterThan(0);
    const retakeKeys = retake.deck.map(questionKey);
    expect(retakeKeys.some((key) => firstKeys.includes(key))).toBe(false);
  });

  it('adds retake points to chapter, subject, and overall totals instead of replacing them', () => {
    let state = createDefaultProgress();
    const first = sampleQuestion({ id: 'q-force-a', prompt: 'Force unit A' });
    const second = sampleQuestion({ id: 'q-force-b', prompt: 'Force unit B' });

    state = recordAnswer(state, 'physics', true, 0, first, questionKey(first), 'sprint');
    state = recordAnswer(state, 'physics', true, 0, first, questionKey(first), 'sprint');
    state = recordAttempt(state, { subject: 'physics', chapterId: 'ch-e-force', mode: 'sprint' });

    expect(state.overallScore.correct).toBe(1);
    expect(state.chapterScores['chapter:ch-e-force']?.correct).toBe(1);
    expect(state.subjectScores.physics?.correct).toBe(1);

    state = recordAnswer(state, 'physics', true, 0, second, questionKey(second), 'sprint');
    state = recordAttempt(state, { subject: 'physics', chapterId: 'ch-e-force', mode: 'sprint' });

    expect(state.overallScore.correct).toBe(2);
    expect(state.overallScore.attempted).toBe(2);
    expect(state.overallScore.attempts).toBe(2);
    expect(state.chapterScores['chapter:ch-e-force']?.correct).toBe(2);
    expect(state.subjectScores.physics?.correct).toBe(2);
    expect(state.subjectScores['subject:physics']?.correct).toBe(2);
    expect(state.stars).toBeGreaterThanOrEqual(2);
  });

  it('raises and lowers adaptive difficulty from the starting preference', () => {
    let state = createDefaultProgress();
    state = { ...state, difficulty: 2 };
    const first = sampleQuestion({ id: 'q-adapt-a', prompt: 'Adaptive force A' });
    state = recordAnswer(state, 'physics', true, 0, first, questionKey(first), 'sprint');
    expect(state.adaptiveLevels['subject:physics']).toBe(3);
    expect(state.adaptiveLevels['chapter:ch-e-force']).toBe(3);

    const second = sampleQuestion({ id: 'q-adapt-b', prompt: 'Adaptive force B' });
    state = recordAnswer(state, 'physics', false, 0, second, questionKey(second), 'sprint');
    expect(state.adaptiveLevels['subject:physics']).toBe(2);
    expect(state.adaptiveLevels['chapter:ch-e-force']).toBe(2);
  });

  it('keeps negative marking off by default and subtracts a point only when enabled', () => {
    let plain = createDefaultProgress();
    expect(plain.negativeMarking).toBe(false);
    const miss = sampleQuestion({ id: 'q-neg-a', prompt: 'Negative mark A' });
    plain = recordAnswer(plain, 'physics', false, 0, miss, questionKey(miss), 'sprint');
    expect(plain.overallScore.points).toBe(0);
    expect(plain.chapterScores['chapter:ch-e-force']?.points).toBe(0);

    let marked = { ...createDefaultProgress(), negativeMarking: true };
    const hit = sampleQuestion({ id: 'q-neg-b', prompt: 'Negative mark B' });
    const missAgain = sampleQuestion({ id: 'q-neg-c', prompt: 'Negative mark C' });
    marked = recordAnswer(marked, 'physics', true, 0, hit, questionKey(hit), 'sprint');
    marked = recordAnswer(marked, 'physics', false, 0, missAgain, questionKey(missAgain), 'sprint');
    expect(marked.overallScore.points).toBe(0);
    expect(marked.overallScore.correct).toBe(1);
    expect(marked.subjectScores.physics?.points).toBe(0);
  });

  it('raises mastery from scored play without requiring locks', () => {
    let state = createDefaultProgress();
    for (let i = 0; i < 3; i += 1) {
      const question = sampleQuestion({
        id: `q-force-${i}`,
        prompt: `Kinetic motion question ${i}`,
        explanation: 'Speed and force describe motion.',
      });
      state = recordAnswer(state, 'physics', true, 0, question, questionKey(question), 'sprint');
    }
    expect(state.mastery['kinetic-energy']?.level).toBeGreaterThanOrEqual(1);
    expect(state.mastery['chapter:ch-e-force']?.level).toBeGreaterThanOrEqual(1);
    expect(state.fire).toBeGreaterThan(0);
  });
});
