import { describe, expect, it } from 'vitest';
import { buildCompletedSet, reviewFromQuestion } from './setHistory';
import {
  OPEN_PLAY_COPY,
  RANK_GRADE_COPY,
  REVIEW_SCORE_COPY,
  allReportQuestions,
  buildProgressReport,
  findReportQuestion,
  kidRankCopy,
  questionsForChapter,
  questionsForConcept,
  questionsForSet,
  questionsForSubject,
} from './progressReport';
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

const opticsQuestion: QuizQuestion = {
  ...question,
  id: 'q-progress-optics',
  chapterId: 'ch-s-optics',
  prompt: 'A plane mirror forms an image that is:',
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
    expect(report.subjects.find((subject) => subject.subject === 'physics')?.chapters.some((chapter) => chapter.id === 'ch-e-force')).toBe(true);
    expect(report.subjects.find((subject) => subject.subject === 'physics')?.chapters.find((chapter) => chapter.id === 'ch-e-force')?.concepts.some((concept) => concept.id === 'kinetic-energy')).toBe(true);
    expect(questionsForSubject(progress, 'physics')).toHaveLength(2);
    expect(questionsForChapter(progress, 'ch-e-force').map((row) => row.item.isCorrect)).toEqual([true, false]);
    expect(questionsForConcept(progress, 'kinetic-energy').length).toBeGreaterThan(0);
    expect(questionsForChapter(progress, 'ch-e-force')[1]?.item.kidAnswer).toBe('joule (J)');
    expect(questionsForChapter(progress, 'ch-e-force')[1]?.item.correctAnswer).toBe('newton (N)');
    expect(questionsForSet(progress, set.id)).toHaveLength(2);
    expect(findReportQuestion(progress, set.id, 1)?.item.kidAnswer).toBe('joule (J)');
    expect(allReportQuestions(progress)[0]?.item.correctAnswer).toBe('newton (N)');
    expect(report.sets[0]?.right).toBe(1);
    expect(report.sets[0]?.wrong).toBe(1);
  });

  it('keeps concept drill-down on saved concept ids instead of every question in the chapter', () => {
    const force = reviewFromQuestion(question, 0);
    const optics = reviewFromQuestion(opticsQuestion, 0);
    const set = buildCompletedSet({
      id: 'set-concepts',
      mode: 'revise',
      title: 'Revise set',
      items: [
        { ...force, conceptIds: ['kinetic-energy'] },
        { ...optics, conceptIds: ['kinetic-energy'] },
        { ...force, id: 'cells-only', chapterId: 'ch-e-force', conceptIds: ['cells'] },
      ],
    });
    const progress = { ...createDefaultProgress(), grade: 8 as const, completedSets: [set] };
    expect(questionsForConcept(progress, 'kinetic-energy').map((row) => row.item.id)).toEqual([force.id, optics.id]);
    expect(questionsForConcept(progress, 'cells')).toHaveLength(1);
  });

  it('keeps rank, open play, and review-score meaning in kid voice', () => {
    const progress = createDefaultProgress();
    const copy = kidRankCopy(progress);
    expect(copy).toContain(RANK_GRADE_COPY);
    expect(copy).toContain(OPEN_PLAY_COPY);
    expect(OPEN_PLAY_COPY).toBe('You can play any class, lab, or boss. Nothing is locked.');
    expect(copy).not.toContain('stays open');
    expect(buildProgressReport(progress).rankCopy).toBe(copy);
    expect(REVIEW_SCORE_COPY).toMatch(/does not change my score/);
  });
});
