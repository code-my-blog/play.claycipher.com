import { describe, expect, it } from 'vitest';
import { createDefaultProgress, mergeProgress, recordAnswer } from './storage';
import { appendCompletedSet, buildCompletedSet, mergeCompletedSets, reviewFromQuestion } from './setHistory';
import { restoreMilestone, appendMilestone } from './milestones';
import type { QuizQuestion } from '../types/game';

const question: QuizQuestion = {
  id: 'q-history',
  subject: 'physics',
  prompt: 'The SI unit of force is:',
  options: ['newton (N)', 'joule (J)', 'pascal (Pa)', 'watt (W)'],
  correctIndex: 0,
  hint: 'Named after Isaac Newton.',
  explanation: 'Force is measured in newtons.',
  difficulty: 1,
  grades: [6, 8],
  boards: ['cbse'],
};

describe('finished set archive', () => {
  it('stores each question with the kid answer, the correct answer, and right or wrong', () => {
    const right = reviewFromQuestion(question, 0);
    const wrong = reviewFromQuestion(question, 1);
    expect(right.isCorrect).toBe(true);
    expect(right.kidAnswer).toBe('newton (N)');
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.kidAnswer).toBe('joule (J)');
    expect(wrong.correctAnswer).toBe('newton (N)');
  });

  it('keeps a finished set on the device save and merges cloud history without dropping either set', () => {
    const localSet = buildCompletedSet({
      id: 'set-local',
      mode: 'sprint',
      title: 'Orbit Sprint • Random Mix',
      items: [reviewFromQuestion(question, 0), reviewFromQuestion(question, 1)],
      finishedAt: 20,
    });
    const remoteSet = buildCompletedSet({
      id: 'set-remote',
      mode: 'exam',
      title: 'Exam Prep set',
      items: [reviewFromQuestion(question, 0)],
      finishedAt: 10,
    });
    let state = appendCompletedSet(createDefaultProgress(), localSet);
    expect(state.completedSets).toHaveLength(1);
    expect(state.completedSets[0].score).toEqual({ correct: 1, attempted: 2, points: 1 });

    const merged = mergeProgress(state, { completedSets: [remoteSet] });
    expect(merged.completedSets.map((set) => set.id)).toEqual(['set-local', 'set-remote']);
    expect(mergeCompletedSets([localSet], [remoteSet])).toHaveLength(2);
  });

  it('does not change the cumulative score when a saved set is only reviewed', () => {
    let state = createDefaultProgress();
    state = recordAnswer(state, 'physics', true, 0, question, 'q-history', 'sprint');
    const before = state.overallScore.points;
    const archived = buildCompletedSet({
      id: 'set-review',
      mode: 'sprint',
      title: 'Orbit Sprint • Random Mix',
      items: [reviewFromQuestion(question, 0)],
    });
    state = appendCompletedSet(state, archived);
    const reopened = state.completedSets.find((set) => set.id === 'set-review');
    expect(reopened?.items[0].kidAnswer).toBe('newton (N)');
    expect(state.overallScore.points).toBe(before);
  });

  it('keeps the finished-set archive when a milestone is restored', () => {
    let state = createDefaultProgress();
    state = appendMilestone({ ...state, grade: 6 }, 'preferences', 'Preferences saved');
    const milestoneId = state.milestones[0].id;
    const archived = buildCompletedSet({
      id: 'set-keep',
      mode: 'lab',
      title: 'Lab Deck • Voice Transformer',
      items: [
        {
          id: 'lab-1',
          prompt: 'Voice Transformer',
          kidAnswer: 'Pi was calculated by Aryabhata.',
          correctAnswer: 'Pi was calculated by Aryabhata.',
          isCorrect: true,
        },
      ],
    });
    state = appendCompletedSet({ ...state, grade: 10 }, archived);
    const restored = restoreMilestone(state, milestoneId);
    expect(restored?.grade).toBe(6);
    expect(restored?.completedSets[0]?.id).toBe('set-keep');
  });
});
