import type { BoardTrack, DifficultyId, Grade, QuizQuestion, SubjectId } from '../types/game';
import { targetDifficultyForQuestion, type AdaptiveMap } from './adaptive';
import { generateProceduralQuestion } from './generators';
import { CONCEPTS, conceptsForQuestion } from './mastery';

let curatedQuestions: QuizQuestion[] = [];

export function registerCuratedQuestions(questions: QuizQuestion[]): void {
  curatedQuestions = questions;
}


export interface QuestionPickOptions {
  subject?: SubjectId;
  chapterId?: string;
  count?: number;
  seenKeys?: string[];
  lastKey?: string | null;
  focusSubjects?: SubjectId[];
  difficulty?: 1 | 2 | 3;
  adaptiveLevels?: AdaptiveMap;
  conceptId?: string;
  /** Retakes must draw unseen items first and must not refill with already scored questions. */
  hardUnseen?: boolean;
}

export function questionMatchesConcept(question: QuizQuestion, conceptId: string): boolean {
  const concept = CONCEPTS.find((item) => item.id === conceptId);
  if (!concept) return false;
  if (question.subject !== concept.subject) return false;
  if (question.chapterId && concept.chapterIds?.includes(question.chapterId)) return true;
  return conceptsForQuestion(question).some((item) => item.id === conceptId);
}

export function questionKey(question: QuizQuestion): string {
  if (!question.id.startsWith('proc-')) return question.id;
  const answer = question.options[question.correctIndex] ?? '';
  return `proc:${question.subject}:${question.prompt}:${question.formula ?? ''}:${answer}`;
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function shuffleOptions(question: QuizQuestion): QuizQuestion {
  const indexed = question.options.map((option, index) => ({ option, index }));
  const mixed = shuffle(indexed);
  return {
    ...question,
    options: mixed.map((item) => item.option),
    correctIndex: mixed.findIndex((item) => item.index === question.correctIndex),
  };
}

function matchesFilters(
  question: QuizQuestion,
  grade: Grade,
  board: BoardTrack,
  subject?: SubjectId,
  chapterId?: string
): boolean {
  const inGrade = grade >= question.grades[0] && grade <= question.grades[1];
  const inBoard = board === 'combined' || question.boards.includes(board);
  const inSub = !subject || question.subject === subject;
  const inChap = !chapterId || question.chapterId === chapterId;
  return inGrade && inBoard && inSub && inChap;
}

function rankQuestion(
  question: QuizQuestion,
  focusSubjects: SubjectId[] | undefined,
  difficulty: 1 | 2 | 3 | undefined,
  adaptiveLevels?: AdaptiveMap
): number {
  let score = 0;
  if (focusSubjects && focusSubjects.length > 0) {
    const focusIndex = focusSubjects.indexOf(question.subject);
    score += focusIndex === -1 ? 20 : focusIndex;
  }
  const target = targetDifficultyForQuestion(question, adaptiveLevels, difficulty ?? 1);
  score += Math.abs(question.difficulty - target) * 4;
  return score;
}

function proceduralSubjects(grade: Grade, subject?: SubjectId, focusSubjects?: SubjectId[]): SubjectId[] {
  if (subject) return [subject];
  if (focusSubjects && focusSubjects.length > 0) return focusSubjects;
  if (grade <= 5) return ['math', 'science', 'english'];
  return ['math', 'physics', 'chemistry', 'biology', 'english'];
}

export function pickQuestionDeck(
  grade: Grade,
  board: BoardTrack,
  options: QuestionPickOptions = {}
): { deck: QuizQuestion[]; seenKeys: string[]; lastKey: string | null } {
  const count = options.count ?? 6;
  const seen = new Set(options.seenKeys ?? []);
  const lastKey = options.lastKey ?? null;
  const concept = options.conceptId ? CONCEPTS.find((item) => item.id === options.conceptId) : undefined;
  const matchesConcept = (question: QuizQuestion) =>
    !options.conceptId || questionMatchesConcept(question, options.conceptId);
  const matchesSubjects = (question: QuizQuestion) =>
    !options.focusSubjects?.length || Boolean(options.subject) || options.focusSubjects.includes(question.subject);
  const curated = curatedQuestions.filter(
    (question) =>
      matchesFilters(question, grade, board, options.subject ?? concept?.subject, options.chapterId) &&
      matchesConcept(question) &&
      matchesSubjects(question)
  );
  const pool =
    curated.length >= 2
      ? curated
      : curatedQuestions.filter((question) => {
          const nearGrade = Math.abs(grade - question.grades[0]) <= 3 || Math.abs(grade - question.grades[1]) <= 3;
          const inSub = !(options.subject ?? concept?.subject) || question.subject === (options.subject ?? concept?.subject);
          return nearGrade && inSub && matchesConcept(question) && matchesSubjects(question);
        });

  const hardUnseen = options.hardUnseen !== false;
  const unseen = pool.filter((question) => !seen.has(questionKey(question)));
  const source = unseen.length > 0 ? unseen : hardUnseen ? [] : pool;
  const ranked = shuffle(source).sort(
    (a, b) =>
      rankQuestion(a, options.focusSubjects, options.difficulty, options.adaptiveLevels) -
      rankQuestion(b, options.focusSubjects, options.difficulty, options.adaptiveLevels)
  );

  const deck: QuizQuestion[] = [];
  const used = new Set<string>();

  const tryPush = (question: QuizQuestion | null, allowSeen = false) => {
    if (!question || deck.length >= count) return;
    const tagged = options.chapterId && !question.chapterId ? { ...question, chapterId: options.chapterId } : question;
    const key = questionKey(tagged);
    if (used.has(key)) return;
    if (!allowSeen && seen.has(key)) return;
    if (lastKey && key === lastKey && (unseen.length > 1 || pool.length > 1 || deck.length > 0)) return;
    deck.push(shuffleOptions(tagged));
    used.add(key);
  };

  for (const question of ranked) tryPush(question);

  const subjects = proceduralSubjects(grade, options.subject ?? concept?.subject, options.focusSubjects);
  let guard = 0;
  while (deck.length < count && guard < 80) {
    const subject = subjects[guard % subjects.length];
    const preferred = (options.chapterId
      ? options.adaptiveLevels?.[`chapter:${options.chapterId}`]
      : undefined) ??
      options.adaptiveLevels?.[`subject:${subject}`] ??
      options.difficulty;
    tryPush(generateProceduralQuestion(grade, subject, guard + 11, preferred as DifficultyId | undefined));
    guard += 1;
  }

  // Practice-only fallback after every unseen curated and generated item is used.
  if (deck.length === 0 && pool.length > 0) {
    const fallback = pool.find((question) => questionKey(question) !== lastKey) ?? pool[0];
    tryPush(fallback, true);
  }

  const nextSeen = [...seen];
  for (const question of deck) nextSeen.push(questionKey(question));

  return {
    deck,
    seenKeys: nextSeen,
    lastKey: deck.length > 0 ? questionKey(deck[deck.length - 1]) : lastKey,
  };
}
