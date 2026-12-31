import { describe, expect, it } from 'vitest';
import { buildCompletedSet, reviewFromQuestion } from './setHistory';
import { buildProgressReport, questionsForChapter, questionsForConcept, questionsForSubject } from './progressReport';
import { createDefaultProgress } from './storage';
import type { QuizQuestion } from '../types/game';

const question: QuizQuestion = {
  id: 'q-progress-force',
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
};

describe('achievements progress report', () => {
  it('lets a kid drill from subject and chapter to right and wrong answers', () => {
    const set = buildCompletedSet({
      mode: 'sprint',
      title: 'Orbit Sprint • Forces & Newton’s Laws',
      items: [reviewFromQuestion(question, 0), reviewFromQuestion(question, 1)],
    });
    const progress = {
      ...createDefaultProgress(),
      grade: 8 as const,
      completedSets: [set],
      subjectScores: { 'subject:physics': { correct: 1, attempted: 2, attempts: 1, points: 1 } },
      chapterScores: { 'chapter:ch-e-force': { correct: 1, attempted: 2, attempts: 1, points: 1 } },
    };
    const report = buildProgressReport(progress);
    expect(report.rankName).toBe('Spark');
    expect(report.subjects.some((subject) => subject.subject === 'physics')).toBe(true);
    expect(questionsForSubject(progress, 'physics')).toHaveLength(2);
    expect(questionsForChapter(progress, 'ch-e-force').map((row) => row.item.isCorrect)).toEqual([true, false]);
    expect(questionsForConcept(progress, 'kinetic-energy').length).toBeGreaterThan(0);
    expect(questionsForChapter(progress, 'ch-e-force')[1]?.item.kidAnswer).toBe('joule (J)');
    expect(questionsForChapter(progress, 'ch-e-force')[1]?.item.correctAnswer).toBe('newton (N)');
  });
});
