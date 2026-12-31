import type { CurriculumTrackId, DifficultyId, Grade, QuizQuestion, SubjectId } from '../types/game';
import { isIndianTrack } from './curriculumSelection';
import {
  clampDifficulty,
  defaultConceptId,
  pickItem,
  randInt,
  type PoolQuery,
} from './questionPools';
import { setPoolQuestionFactory, takeUnseenFromPool } from './sharedQuestionPool';
import { currentKidQuestionState } from './readyPool';
import { generateInternationalQuestion } from './trackGenerators';
import { stampQuestionTags } from './questionTags';
import { buildUniqueQuestion } from './uniqueQuestions';
import { generateExamQuestion } from './examGenerators';
import { isExamTrack } from './examBanks';

export function generatePoolQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  if (isExamTrack(query.track)) {
    const exam = generateExamQuestion(query, index);
    return exam ? stampQuestionTags({ ...exam, conceptId: query.conceptId }) : null;
  }
  if (!isIndianTrack(query.track)) {
    const international = generateInternationalQuestion(query, index);
    return international ? stampQuestionTags({ ...international, conceptId: query.conceptId }) : null;
  }
  return buildUniqueQuestion(query, index);
}

setPoolQuestionFactory(generatePoolQuestion);

export function resolvePoolQuery(
  grade: Grade,
  subject: SubjectId,
  preferredDifficulty?: DifficultyId,
  conceptId?: string,
  chapterId?: string,
  track?: CurriculumTrackId
): PoolQuery {
  const kid = currentKidQuestionState();
  return {
    grade,
    subject,
    difficulty: clampDifficulty(preferredDifficulty),
    conceptId: conceptId ?? defaultConceptId(subject, grade, chapterId),
    chapterId,
    track: track ?? kid.curriculumTracks[0] ?? 'cbse',
  };
}

/**
 * Serves a generated question from the shared pool keyed by concept, subject, class, and difficulty.
 * A question is generated only when that pool slot is still empty.
 */
export function generateProceduralQuestion(
  grade: Grade,
  subject: SubjectId,
  seedOffset = 0,
  preferredDifficulty?: DifficultyId,
  conceptId?: string,
  chapterId?: string,
  seenKeys: string[] = [],
  kidSeed?: number,
  track?: CurriculumTrackId
): QuizQuestion | null {
  const query = resolvePoolQuery(grade, subject, preferredDifficulty ?? 1, conceptId, chapterId, track);
  const kid = currentKidQuestionState();
  return takeUnseenFromPool(query, seenKeys, kidSeed ?? kid.questionSeed, seedOffset);
}

export { pickItem, randInt };
