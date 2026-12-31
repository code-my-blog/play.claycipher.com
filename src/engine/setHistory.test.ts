import { describe, expect, it } from 'vitest';
import { createDefaultProgress, mergeProgress, recordAnswer } from './storage';
import {
  appendCompletedSet,
  buildCompletedSet,
  mergeCompletedSets,
  normalizeCompletedSets,
  reviewFromLabCheck,
  reviewFromQuestion,
  reviewQuestionText,
} from './setHistory';
import type { ChemLabPuzzle, SentenceLabPuzzle } from '../types/game';
import { restoreMilestone, appendMilestone } from './milestones';
import type { QuizQuestion } from '../types/game';

const question: QuizQuestion = {
  id: 'q-history',
  subject: 'physics',
  chapterId: 'ch-e-force',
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
    expect(right.subject).toBe('physics');
    expect(right.chapterId).toBe('ch-e-force');
    expect(right.conceptIds).toContain('kinetic-energy');
  });

  it('keeps the full question text, including the formula, with the kid answer and the correct answer', () => {
    const algebra: QuizQuestion = {
      ...question,
      id: 'q-algebra',
      subject: 'math',
      prompt: 'Solve for x:',
      formula: '4x + 3 = 23',
      options: ['x = 5', 'x = 4', 'x = 6', 'x = 8'],
    };
    const review = reviewFromQuestion(algebra, 0);
    expect(review.prompt).toBe('Solve for x:');
    expect(review.formula).toBe('4x + 3 = 23');
    expect(review.kidAnswer).toBe('x = 5');
    expect(review.correctAnswer).toBe('x = 5');
    expect(reviewQuestionText(review)).toContain('Solve for x:');
    expect(reviewQuestionText(review)).toContain('4x + 3 = 23');
    const archived = buildCompletedSet({
      id: 'set-formula',
      mode: 'sprint',
      title: 'Orbit Sprint • Random Mix',
      items: [review],
    });
    expect(normalizeCompletedSets([archived])[0].items[0].formula).toBe('4x + 3 = 23');
  });

  it('stores the full lab question, not only the lab title', () => {
    const puzzle: SentenceLabPuzzle = {
      id: 'lab-voice',
      kind: 'english-forge',
      title: 'Voice Transformer',
      instruction: 'Tap the tiles in order to rewrite in Passive Voice:',
      sourceSentence: 'Aryabhata calculated pi.',
      wordBank: ['Pi', 'was', 'calculated', 'by', 'Aryabhata.'],
      expectedTokens: ['Pi', 'was', 'calculated', 'by', 'Aryabhata.'],
      grades: [6, 8],
      boards: ['cbse'],
      hint: 'Start with the object.',
      explanation: 'The object becomes the subject.',
    };
    const review = reviewFromLabCheck(puzzle, 'Pi was calculated by Aryabhata.', 'Pi was calculated by Aryabhata.', true);
    expect(review.prompt).toContain('Voice Transformer');
    expect(review.prompt).toContain('Passive Voice');
    expect(review.prompt).toContain('Aryabhata calculated pi.');
    expect(review.kidAnswer).toBe('Pi was calculated by Aryabhata.');
    expect(review.correctAnswer).toBe('Pi was calculated by Aryabhata.');
  });

  it('stores the chemistry lab equation with the lab title', () => {
    const puzzle: ChemLabPuzzle = {
      id: 'lab-chem-water',
      kind: 'chem-balance',
      title: 'Rocket Fuel Synthesis',
      subtitle: 'Balance Hydrogen + Oxygen to form Water',
      grades: [7, 12],
      boards: ['cbse'],
      terms: [
        { formula: 'H₂', name: 'Hydrogen', side: 'L', atoms: { H: 2 } },
        { formula: 'O₂', name: 'Oxygen', side: 'L', atoms: { O: 2 } },
        { formula: 'H₂O', name: 'Water', side: 'R', atoms: { H: 2, O: 1 } },
      ],
      solution: [2, 1, 2],
      hint: 'Balance oxygen first.',
      explanation: '2 H₂ + 1 O₂ → 2 H₂O',
    };
    const review = reviewFromLabCheck(puzzle, '2 H₂ + 1 O₂ → 2 H₂O', '2 H₂ + 1 O₂ → 2 H₂O', true);
    expect(review.prompt).toContain('Rocket Fuel Synthesis');
    expect(review.prompt).toContain('Balance Hydrogen + Oxygen to form Water');
    expect(review.prompt).toContain('H₂');
    expect(review.prompt).toContain('H₂O');
    expect(review.kidAnswer).toBe('2 H₂ + 1 O₂ → 2 H₂O');
    expect(review.correctAnswer).toBe('2 H₂ + 1 O₂ → 2 H₂O');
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
    expect(reopened?.items[0].correctAnswer).toBe('newton (N)');
    expect(reopened?.items[0].isCorrect).toBe(true);
    expect(state.overallScore.points).toBe(before);
  });

  it('keeps drill-down fields on saved review items after normalize', () => {
    const archived = buildCompletedSet({
      id: 'set-fields',
      mode: 'sprint',
      title: 'Orbit Sprint • Force, Motion & Light',
      items: [reviewFromQuestion(question, 1, true)],
      finishedAt: 30,
    });
    const [normalized] = normalizeCompletedSets([archived]);
    expect(normalized.items[0]).toMatchObject({
      kidAnswer: 'joule (J)',
      correctAnswer: 'newton (N)',
      isCorrect: false,
      practiceOnly: true,
      subject: 'physics',
      chapterId: 'ch-e-force',
    });
    expect(normalized.items[0].conceptIds).toContain('kinetic-energy');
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
