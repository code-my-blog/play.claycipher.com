import type { BoardTrack, CurriculumMode, CurriculumTrackId, DifficultyId, Grade, QuizQuestion, SubjectId } from '../types/game';
import { targetDifficultyForQuestion, type AdaptiveMap } from './adaptive';
import {
  playableTracks,
  questionMatchesTracks,
  resolveCurriculumSelection,
  selectionFromBoard,
} from './curriculumSelection';
import { generateProceduralQuestion } from './generators';
import { isExamTrack, isLegacyExamPrompt, isPlaceholderExamPrompt } from './examBanks';
import { CONCEPTS, conceptsForQuestion } from './mastery';
import { currentKidQuestionState } from './readyPool';
import { getSharedQuestion, listSharedQuestions, listSharedQuestionsForTracks } from './sharedQuestionPool';
import { conceptsForPool, defaultConceptId, poolKeyFor } from './questionPools';
import { questionContentKey, questionSeen } from './questionContent';
import { stampQuestionTags } from './questionTags';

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
  curriculumMode?: CurriculumMode;
  curriculumTracks?: CurriculumTrackId[];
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

export function resolvePickTracks(
  board: BoardTrack,
  options: Pick<QuestionPickOptions, 'curriculumMode' | 'curriculumTracks'> = {}
): CurriculumTrackId[] {
  if (options.curriculumMode || options.curriculumTracks?.length) {
    return resolveCurriculumSelection({
      board,
      curriculumMode: options.curriculumMode,
      curriculumTracks: options.curriculumTracks,
    }).tracks;
  }
  const kid = currentKidQuestionState();
  if (kid.curriculumBound && (board === kid.board || board === 'combined')) {
    return kid.curriculumTracks;
  }
  return selectionFromBoard(board).tracks;
}

function matchesFilters(
  question: QuizQuestion,
  grade: Grade,
  tracks: CurriculumTrackId[],
  subject?: SubjectId,
  chapterId?: string
): boolean {
    const examQuestion = question.boards.some((board) => isExamTrack(board));
  const inGrade = examQuestion || (grade >= question.grades[0] && grade <= question.grades[1]);
  const inBoard = questionMatchesTracks(question, tracks);
  const inSub = examQuestion || !subject || question.subject === subject;
  const inChap = examQuestion || !chapterId || question.chapterId === chapterId;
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
  const count = options.count ?? 15;
  const seen = new Set(options.seenKeys ?? []);
  const lastKey = options.lastKey ?? null;
  const selected = resolvePickTracks(board, options);
  const examSelected = selected.filter((track) => isExamTrack(track));
  const tracks = examSelected.length > 0 ? playableTracks(examSelected) : playableTracks(selected);
  const examOnly = examSelected.length > 0;
  if (tracks.length === 0) {
    return { deck: [], seenKeys: [...seen], lastKey };
  }
  const concept = options.conceptId ? CONCEPTS.find((item) => item.id === options.conceptId) : undefined;
  const matchesConcept = (question: QuizQuestion) =>
    examOnly || !options.conceptId || questionMatchesConcept(question, options.conceptId);
  const matchesSubjects = (question: QuizQuestion) =>
    examOnly || !options.focusSubjects?.length || Boolean(options.subject) || options.focusSubjects.includes(question.subject);
  const curated = curatedQuestions.filter(
    (question) =>
      matchesFilters(question, grade, tracks, options.subject ?? concept?.subject, options.chapterId) &&
      matchesConcept(question) &&
      matchesSubjects(question)
  );
  const pool = curated;

  const hardUnseen = options.hardUnseen !== false;
  const unseen = pool.filter((question) => !questionSeen(question, seen, questionKey(question)));
  const source = unseen.length > 0 ? unseen : hardUnseen ? [] : pool;
  const ranked = shuffle(source).sort(
    (a, b) =>
      rankQuestion(a, options.focusSubjects, options.difficulty, options.adaptiveLevels) -
      rankQuestion(b, options.focusSubjects, options.difficulty, options.adaptiveLevels)
  );

  const deck: QuizQuestion[] = [];
  const used = new Set<string>();
  const kid = currentKidQuestionState();
  const subjects = proceduralSubjects(grade, options.subject ?? concept?.subject, options.focusSubjects);
  const preferredFor = (_subject: SubjectId) => options.difficulty;

  const tryPush = (question: QuizQuestion | null, allowSeen = false) => {
    if (!question || deck.length >= count) return;
    if (isPlaceholderExamPrompt(question.prompt)) return;
    if (question.boards.some((board) => isExamTrack(board)) && isLegacyExamPrompt(question.prompt)) return;
    if (!questionMatchesTracks(question, tracks)) return;
    const examQuestion = question.boards.some((board) => isExamTrack(board));
    if (!examQuestion && !(grade >= question.grades[0] && grade <= question.grades[1])) return;
    const withChapter = options.chapterId && !question.chapterId ? { ...question, chapterId: options.chapterId } : question;
    const tagged = stampQuestionTags(withChapter);
    const key = questionKey(tagged);
    const content = questionContentKey(tagged);
    const expected = preferredFor(tagged.subject);
    if (used.has(key) || used.has(content)) return;
    if (!allowSeen && questionSeen(tagged, seen, key)) return;
    if (expected != null && tagged.difficulty !== expected) return;
    if (lastKey && key === lastKey && (unseen.length > 1 || pool.length > 1 || deck.length > 0)) return;
    deck.push(shuffleOptions(tagged));
    used.add(key);
    used.add(content);
  };

  const takeForTrack = (track: CurriculumTrackId, subject: SubjectId, offset: number) => {
    const readyId = kid.readyQuestionIds.find((id) => {
      const ready = getSharedQuestion(id);
      return Boolean(
        ready &&
          !isPlaceholderExamPrompt(ready.prompt) &&
          !(ready.boards.some((board) => isExamTrack(board)) && isLegacyExamPrompt(ready.prompt)) &&
          ready.boards.includes(track) &&
          matchesFilters(ready, grade, tracks, options.subject ?? concept?.subject, options.chapterId) &&
          matchesConcept(ready) &&
          matchesSubjects(ready) &&
          !used.has(questionKey(ready))
      );
    });
    if (readyId) {
      tryPush(getSharedQuestion(readyId));
      return;
    }

    const preferred = (preferredFor(subject) ?? 1) as DifficultyId;
    const conceptIds = options.conceptId
      ? [options.conceptId]
      : concept?.id
        ? [concept.id]
        : conceptsForPool(subject, grade);
    for (const conceptId of conceptIds.length > 0 ? conceptIds : [defaultConceptId(subject, grade, options.chapterId)]) {
      const sharedPool = examOnly
        ? listSharedQuestionsForTracks([track]).map((question) => ({ question }))
        : listSharedQuestions(poolKeyFor({ conceptId, subject, grade, difficulty: preferred, track }));
      const shared = sharedPool.find((row) => {
        const question = row.question;
        return (
          matchesFilters(question, grade, tracks, options.subject ?? concept?.subject, options.chapterId) &&
          matchesConcept(question) &&
          matchesSubjects(question) &&
          !used.has(questionKey(question)) &&
          !questionSeen(question, seen, questionKey(question))
        );
      });
      if (shared) {
        tryPush(shared.question);
        return;
      }
    }

    const curatedForTrack = ranked.find(
      (question) => question.boards.includes(track) && !used.has(questionKey(question))
    );
    if (curatedForTrack) {
      tryPush(curatedForTrack);
      return;
    }

    tryPush(
      generateProceduralQuestion(
        grade,
        subject,
        offset + 11,
        preferredFor(subject) as DifficultyId | undefined,
        options.conceptId ?? concept?.id,
        options.chapterId,
        [...seen, ...used],
        kid.questionSeed || undefined,
        track
      )
    );
  };

  // Give every selected track a turn before leftover curated items fill the rest of the deck.
  for (let index = 0; index < tracks.length && deck.length < count; index += 1) {
    takeForTrack(tracks[index], subjects[index % subjects.length], index);
  }

  let guard = 0;
  while (deck.length < count && guard < Math.max(count * tracks.length * 2, 12)) {
    const track = tracks[guard % tracks.length] ?? 'cbse';
    const subject = subjects[guard % subjects.length];
    takeForTrack(track, subject, guard + tracks.length);
    guard += 1;
  }

  for (const id of kid.readyQuestionIds) {
    const ready = getSharedQuestion(id);
    if (!ready) continue;
    if (!matchesFilters(ready, grade, tracks, options.subject ?? concept?.subject, options.chapterId)) continue;
    if (!matchesConcept(ready) || !matchesSubjects(ready)) continue;
    tryPush(ready);
  }

  for (const question of ranked) tryPush(question);

  guard = 0;
  while (deck.length < count && guard < Math.max(count * 4, 80)) {
    const subject = subjects[guard % subjects.length];
    const track = tracks[guard % tracks.length] ?? 'cbse';
    tryPush(
      generateProceduralQuestion(
        grade,
        subject,
        guard + 11,
        preferredFor(subject) as DifficultyId | undefined,
        options.conceptId ?? concept?.id,
        options.chapterId,
        [...seen, ...used],
        kid.questionSeed || undefined,
        track
      )
    );
    guard += 1;
  }

  // Practice-only fallback after every unseen curated and generated item is used.
  if (deck.length === 0 && pool.length > 0) {
    const fallback = pool.find((question) => questionKey(question) !== lastKey) ?? pool[0];
    tryPush(fallback, true);
  }

  const nextSeen = [...seen];
  for (const question of deck) {
    nextSeen.push(questionKey(question));
    nextSeen.push(questionContentKey(question));
  }

  return {
    deck,
    seenKeys: nextSeen,
    lastKey: deck.length > 0 ? questionKey(deck[deck.length - 1]) : lastKey,
  };
}
