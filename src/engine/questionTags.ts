import type { CurriculumTrackId, DifficultyId, Grade, QuizQuestion, SubjectId } from '../types/game';
import { isCurriculumTrackId } from './curriculumSelection';
import { CONCEPTS } from './mastery';

export const REQUIRED_QUESTION_TAG_FIELDS = ['grades', 'subject', 'conceptId', 'boards', 'difficulty'] as const;

const SUBJECTS: SubjectId[] = ['math', 'science', 'physics', 'chemistry', 'biology', 'english'];
const CONCEPT_IDS = new Set(CONCEPTS.map((concept) => concept.id));

const CHAPTER_CONCEPTS: Record<string, string> = {
  'ch-j-numbers': 'number-sense',
  'ch-j-fractions': 'fractions',
  'ch-e-algebra': 'algebra',
  'ch-s-quadratics': 'algebra',
  'ch-j-evs': 'living-world',
  'ch-e-force': 'kinetic-energy',
  'ch-s-optics': 'kinetic-energy',
  'ch-e-matter': 'periodic-table',
  'ch-s-reactions': 'periodic-table',
  'ch-e-cells': 'cells',
  'ch-s-genetics': 'cells',
  'ch-j-words': 'verbs',
  'ch-e-grammar': 'verbs',
  'ch-s-rhetoric': 'verbs',
};

export function isGrade(value: unknown): value is Grade {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12;
}

export function isDifficulty(value: unknown): value is DifficultyId {
  return value === 1 || value === 2 || value === 3;
}

export function isSubjectId(value: unknown): value is SubjectId {
  return typeof value === 'string' && SUBJECTS.includes(value as SubjectId);
}

export function conceptIdForChapter(chapterId: string | undefined, subject: SubjectId, prompt = '', explanation = ''): string {
  const haystack = `${prompt} ${explanation}`.toLowerCase();
  if (subject === 'chemistry') {
    const organic = ['ethanol', 'alcohol', 'ethene', 'alkene', 'alkane', 'alkyne', 'functional', 'organic', 'homologous'];
    if (organic.some((word) => haystack.includes(word))) return 'organic-equations';
  }
  if (chapterId && CHAPTER_CONCEPTS[chapterId]) return CHAPTER_CONCEPTS[chapterId];
  if (subject === 'math') return 'algebra';
  if (subject === 'science') return 'living-world';
  if (subject === 'physics') return 'kinetic-energy';
  if (subject === 'chemistry') return 'periodic-table';
  if (subject === 'biology') return 'cells';
  return 'verbs';
}

export function hasRequiredQuestionTags(question: Partial<QuizQuestion> | null | undefined): question is QuizQuestion {
  if (!question) return false;
  if (!isSubjectId(question.subject)) return false;
  if (typeof question.conceptId !== 'string' || !CONCEPT_IDS.has(question.conceptId)) return false;
  const concept = CONCEPTS.find((item) => item.id === question.conceptId);
  if (!concept || concept.subject !== question.subject) return false;
  if (!Array.isArray(question.grades) || question.grades.length !== 2) return false;
  if (!isGrade(question.grades[0]) || !isGrade(question.grades[1]) || question.grades[0] > question.grades[1]) return false;
  if (!Array.isArray(question.boards) || question.boards.length === 0) return false;
  if (!question.boards.every((track) => isCurriculumTrackId(track))) return false;
  if (!isDifficulty(question.difficulty)) return false;
  return true;
}

export function stampQuestionTags(
  question: Omit<QuizQuestion, 'conceptId'> & { conceptId?: string }
): QuizQuestion {
  const conceptId =
    question.conceptId && CONCEPT_IDS.has(question.conceptId)
      ? question.conceptId
      : conceptIdForChapter(question.chapterId, question.subject, question.prompt, question.explanation);
  return { ...question, conceptId };
}

export function questionMatchesGrade(question: QuizQuestion, grade: Grade): boolean {
  return grade >= question.grades[0] && grade <= question.grades[1];
}

export function questionMatchesDifficulty(question: QuizQuestion, difficulty: DifficultyId): boolean {
  return question.difficulty === difficulty;
}

export function questionMatchesTrack(question: QuizQuestion, tracks: CurriculumTrackId[]): boolean {
  if (tracks.length === 0) return false;
  return question.boards.some((track) => tracks.includes(track));
}
