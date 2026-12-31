import type { CompletedSet, CurriculumTrackId, DifficultyId, PlayerProgress, SubjectId } from '../types/game';
import { playableTracks, resolveCurriculumSelection } from './curriculumSelection';
import { examSubjectsForBank } from './examGenerators';
import { examBankForTrack, isExamTrack, isLegacyExamPrompt, isPlaceholderExamPrompt } from './examBanks';
import {
  FAR_ALONG_ANSWERED,
  FAR_ALONG_READY_SIZE,
  PERFECT_READY_SIZE,
  POOL_CAPACITY,
  STARTER_READY_SIZE,
  clampDifficulty,
  conceptsForPool,
  defaultConceptId,
  newQuestionSeed,
  poolKeyFor,
  sharedQuestionId,
  type PoolQuery,
} from './questionPools';
import { questionContentKey } from './questionContent';
import {
  dropPlaceholderExamQuestions,
  ensureSharedQuestion,
  getSharedQuestion,
  hydrateSharedQuestionPool,
} from './sharedQuestionPool';
import './generators';

export { newQuestionSeed };

export interface KidQuestionState {
  questionSeed: number;
  readyQuestionIds: string[];
  curriculumMode: PlayerProgress['curriculumMode'];
  curriculumTracks: CurriculumTrackId[];
  board: PlayerProgress['board'];
  curriculumBound: boolean;
  grade: PlayerProgress['grade'];
  difficulty: DifficultyId;
  focusSubjects: SubjectId[];
}

let kidQuestionState: KidQuestionState = {
  questionSeed: 0,
  readyQuestionIds: [],
  curriculumMode: 'all-india',
  curriculumTracks: ['cbse', 'icse', 'telangana'],
  board: 'combined',
  curriculumBound: false,
  grade: 8,
  difficulty: 1,
  focusSubjects: ['math', 'science', 'english'],
};

export function bindKidQuestionState(
  state: Partial<KidQuestionState> & Partial<Pick<PlayerProgress, 'board' | 'curriculumMode' | 'curriculumTracks'>>
): void {
  const selection = resolveCurriculumSelection(state);
  kidQuestionState = {
    questionSeed: state.questionSeed && state.questionSeed > 0 ? state.questionSeed : kidQuestionState.questionSeed,
    readyQuestionIds: state.readyQuestionIds ?? kidQuestionState.readyQuestionIds,
    curriculumMode: selection.mode,
    curriculumTracks: selection.tracks,
    board: selection.board,
    curriculumBound: true,
    grade: state.grade ?? kidQuestionState.grade,
    difficulty: state.difficulty ?? kidQuestionState.difficulty,
    focusSubjects: state.focusSubjects?.length ? state.focusSubjects : kidQuestionState.focusSubjects,
  };
}

export function resetKidQuestionStateForTests(): void {
  kidQuestionState = {
    questionSeed: 0,
    readyQuestionIds: [],
    curriculumMode: 'all-india',
    curriculumTracks: ['cbse', 'icse', 'telangana'],
    board: 'combined',
    curriculumBound: false,
    grade: 8,
    difficulty: 1,
    focusSubjects: ['math', 'science', 'english'],
  };
}

export function currentKidQuestionState(): KidQuestionState {
  return kidQuestionState;
}

export function readyPoolTargetSize(progress: Pick<PlayerProgress, 'totalAnswered' | 'seenQuestionKeys' | 'rankId' | 'perfectReadyBoost' | 'completedSets'>): number {
  if (progress.perfectReadyBoost || latestSetIsPerfectAdaptive(progress.completedSets)) return PERFECT_READY_SIZE;
  const farAlong =
    (progress.totalAnswered ?? 0) >= FAR_ALONG_ANSWERED ||
    (progress.seenQuestionKeys?.length ?? 0) >= FAR_ALONG_ANSWERED ||
    (progress.rankId && progress.rankId !== 'spark');
  return farAlong ? FAR_ALONG_READY_SIZE : STARTER_READY_SIZE;
}

export function isAdaptivePerfectSet(mode: CompletedSet['mode'], correct: number, attempted: number): boolean {
  return attempted > 0 && correct === attempted && (mode === 'exam' || mode === 'revise');
}

function latestSetIsPerfectAdaptive(sets: CompletedSet[] | undefined): boolean {
  const latest = sets?.[0];
  if (!latest) return false;
  return isAdaptivePerfectSet(latest.mode, latest.score.correct, latest.score.attempted);
}

function subjectsForReady(progress: PlayerProgress): SubjectId[] {
  if (progress.focusSubjects?.length) return progress.focusSubjects;
  return progress.grade <= 5 ? ['math', 'science', 'english'] : ['math', 'physics', 'chemistry', 'biology', 'english'];
}

function queriesForProgress(progress: PlayerProgress): PoolQuery[] {
  const selection = resolveCurriculumSelection(progress);
  const difficulty = clampDifficulty(progress.difficulty);
  const queries: PoolQuery[] = [];
  const examTracks = selection.tracks.filter((track) => isExamTrack(track));
  const tracks = examTracks.length > 0 ? playableTracks(examTracks) : playableTracks(selection.tracks);
  for (const track of tracks) {
    const bank = examBankForTrack(track);
    const subjects = bank ? examSubjectsForBank(bank) : subjectsForReady(progress);
    for (const subject of subjects) {
      const concepts = conceptsForPool(subject, progress.grade);
      const conceptId = concepts[0] ?? defaultConceptId(subject, progress.grade);
      queries.push({
        conceptId,
        subject,
        grade: progress.grade,
        difficulty,
        track,
      });
    }
  }
  return queries;
}

export function prepareReadyPool(progress: PlayerProgress): PlayerProgress {
  hydrateSharedQuestionPool();
  dropPlaceholderExamQuestions();
  const seed = progress.questionSeed > 0 ? progress.questionSeed : newQuestionSeed();
  const seen = new Set(progress.seenQuestionKeys ?? []);
  const target = readyPoolTargetSize(progress);
  const existing = (progress.readyQuestionIds ?? []).filter((id) => {
    if (seen.has(id)) return false;
    const question = getSharedQuestion(id);
    if (!question || isPlaceholderExamPrompt(question.prompt)) return false;
    if (question.boards.some((board) => isExamTrack(board)) && isLegacyExamPrompt(question.prompt)) return false;
    return true;
  });
  const ready = [...existing];
  const queries = queriesForProgress({ ...progress, questionSeed: seed });
  let cursor = progress.readyPoolCursor ?? 0;
  let guard = 0;
  while (ready.length < target && queries.length > 0 && guard < target * 8) {
    const query = queries[guard % queries.length];
    const index = (seed + cursor) % POOL_CAPACITY;
    const id = sharedQuestionId(query, index);
    cursor += 1;
    guard += 1;
    if (seen.has(id) || ready.includes(id)) continue;
    const question = ensureSharedQuestion(query, index);
    if (!question) continue;
    if (seen.has(questionContentKey(question))) continue;
    ready.push(question.id);
  }
  const next: PlayerProgress = {
    ...progress,
    questionSeed: seed,
    readyQuestionIds: ready.slice(0, target),
    readyPoolCursor: cursor,
    perfectReadyBoost: Boolean(progress.perfectReadyBoost || latestSetIsPerfectAdaptive(progress.completedSets)),
  };
  bindKidQuestionState(next);
  return next;
}

export function takeReadyQuestions(
  readyIds: string[],
  blocked: string[],
  count: number,
  predicate: (question: NonNullable<ReturnType<typeof getSharedQuestion>>) => boolean
) {
  const taken = [];
  const blockedSet = new Set(blocked);
  for (const id of readyIds) {
    if (taken.length >= count) break;
    if (blockedSet.has(id)) continue;
    const question = getSharedQuestion(id);
    if (!question || !predicate(question)) continue;
    taken.push(question);
    blockedSet.add(id);
  }
  return taken;
}

export function poolKeysForProgress(progress: PlayerProgress): string[] {
  return queriesForProgress(progress).map((query) => poolKeyFor(query));
}
