import type { CurriculumTrackId, DifficultyId, Grade, PlayerProgress, QuizQuestion, SubjectId } from '../types/game';
import { playableTracks, resolveCurriculumSelection } from './curriculumSelection';
import {
  distinctExamPromptKey,
  examBankForTrack,
  EXAM_DISTINCT_FLOOR,
  isExamTrack,
  isLegacyExamPrompt,
  isPlaceholderExamPrompt,
} from './examBanks';
import { generatePoolQuestion } from './generators';
import { getSubjectsForGrade } from './curriculum';
import { questionContentKey } from './questionContent';
import { conceptsForPool, poolKeyFor, sharedQuestionId, type PoolQuery } from './questionPools';
import { stampQuestionTags, hasRequiredQuestionTags } from './questionTags';
import {
  dropExamTrackQuestions,
  dropPlaceholderExamQuestions,
  mergeSharedQuestions,
  pendingSharedUploads,
  markSharedUploaded,
  type SharedQuestionRecord,
} from './sharedQuestionPool';

const LIVE_API_ORIGIN = 'https://play.claycipher.com';
const PAGE_SIZE = 200;
const FILL_TARGET = 40;
const EXAM_FETCH_CAP = 2000;

function isNativeApp(): boolean {
  const capacitor = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(capacitor?.isNativePlatform?.());
}

function apiUrl(path: string): string {
  return isNativeApp() ? `${LIVE_API_ORIGIN}${path}` : path;
}

function selectedPlayableTracks(progress: PlayerProgress): CurriculumTrackId[] {
  const selection = resolveCurriculumSelection(progress);
  const examTracks = selection.tracks.filter((track) => isExamTrack(track));
  if (examTracks.length > 0) return playableTracks(examTracks);
  return playableTracks(selection.tracks);
}

function queriesFor(progress: PlayerProgress): PoolQuery[] {
  const subjects = progress.focusSubjects?.length ? progress.focusSubjects : getSubjectsForGrade(progress.grade);
  const queries: PoolQuery[] = [];
  for (const track of selectedPlayableTracks(progress)) {
    if (isExamTrack(track)) continue;
    for (const subject of subjects) {
      for (const conceptId of conceptsForPool(subject, progress.grade)) {
        queries.push({
          conceptId,
          subject,
          grade: progress.grade,
          difficulty: progress.difficulty,
          track,
        });
      }
    }
  }
  return queries;
}

function toRecord(query: PoolQuery, index: number, question: QuizQuestion): SharedQuestionRecord {
  const id = question.id.startsWith('sq:') || question.id.startsWith('xq:') ? question.id : sharedQuestionId(query, index);
  return {
    id,
    poolKey: poolKeyFor(query),
    question: stampQuestionTags({ ...question, id }),
  };
}

async function fetchExamBank(track: string): Promise<{ configured: boolean; questions: SharedQuestionRecord[] }> {
  const questions: SharedQuestionRecord[] = [];
  let offset = 0;
  let configured = false;
  while (offset < EXAM_FETCH_CAP) {
    const params = new URLSearchParams({
      exam: track,
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    const response = await fetch(apiUrl(`/api/questions?${params.toString()}`));
    if (!response.ok) return { configured, questions };
    const body = (await response.json()) as {
      configured?: boolean;
      ready?: boolean;
      distinct?: number;
      total?: number;
      questions?: Array<{ id: string; poolKey: string; question: QuizQuestion }>;
    };
    if (!body.configured) return { configured: false, questions: [] };
    configured = true;
    if (body.ready === false) {
      dropExamTrackQuestions(track);
      return { configured: true, questions: [] };
    }
    const page = body.questions ?? [];
    const rows = page
      .filter((row) => row?.question && hasRequiredQuestionTags(stampQuestionTags(row.question)))
      .filter((row) => !isPlaceholderExamPrompt(row.question.prompt) && !isLegacyExamPrompt(row.question.prompt))
      .map((row) => ({ id: row.id, poolKey: row.poolKey, question: stampQuestionTags(row.question) }));
    questions.push(...rows);
    offset += PAGE_SIZE;
    if (page.length < PAGE_SIZE || (typeof body.total === 'number' && offset >= body.total)) break;
  }
  dropPlaceholderExamQuestions();
  const distinct = new Set(questions.map((row) => distinctExamPromptKey(row.question.prompt))).size;
  if (distinct < EXAM_DISTINCT_FLOOR) {
    dropExamTrackQuestions(track);
    return { configured, questions: [] };
  }
  dropExamTrackQuestions(track);
  return { configured, questions };
}

async function fetchPool(query: PoolQuery): Promise<{ configured: boolean; questions: SharedQuestionRecord[] }> {
  const questions: SharedQuestionRecord[] = [];
  let offset = 0;
  let configured = false;
  while (offset < 2000) {
    const params = new URLSearchParams({
      grade: String(query.grade),
      subject: query.subject,
      conceptId: query.conceptId,
      difficulty: String(query.difficulty),
      track: query.track,
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    const response = await fetch(apiUrl(`/api/questions?${params.toString()}`));
    if (!response.ok) return { configured, questions };
    const body = (await response.json()) as {
      configured?: boolean;
      total?: number;
      questions?: Array<{ id: string; poolKey: string; question: QuizQuestion }>;
    };
    if (!body.configured) return { configured: false, questions: [] };
    configured = true;
    const rows = (body.questions ?? [])
      .filter((row) => row?.question && hasRequiredQuestionTags(stampQuestionTags(row.question)))
      .map((row) => ({ id: row.id, poolKey: row.poolKey, question: stampQuestionTags(row.question) }));
    questions.push(...rows);
    offset += PAGE_SIZE;
    if (rows.length < PAGE_SIZE || (typeof body.total === 'number' && offset >= body.total)) break;
  }
  return { configured, questions };
}

export async function syncQuestionBank(progress: PlayerProgress): Promise<{ configured: boolean; fetched: number; stored: number }> {
  if (typeof window === 'undefined') return { configured: false, fetched: 0, stored: 0 };
  const tracks = selectedPlayableTracks(progress);
  const examTracks = tracks.filter((track) => examBankForTrack(track));
  let configured = false;
  let fetched = 0;

  if (examTracks.length > 0) {
    for (const track of examTracks) {
      try {
        const page = await fetchExamBank(track);
        if (!page.configured) return { configured: false, fetched: 0, stored: 0 };
        configured = true;
        mergeSharedQuestions(page.questions);
        fetched += page.questions.length;
      } catch {
        // Guest play continues from the local generator when the bank cannot be reached.
      }
    }
    return { configured, fetched, stored: 0 };
  }

  const queries = queriesFor(progress);
  for (const query of queries) {
    try {
      const page = await fetchPool(query);
      if (!page.configured) return { configured: false, fetched: 0, stored: 0 };
      configured = true;
      mergeSharedQuestions(page.questions);
      fetched += page.questions.length;
    } catch {
      // Guest play continues from the local generator when the bank cannot be reached.
    }
  }

  if (!configured) return { configured: false, fetched: 0, stored: 0 };

  const uploads: Array<Record<string, unknown>> = [];
  for (const query of queries) {
    for (let index = 0; index < FILL_TARGET; index += 1) {
      const generated = generatePoolQuestion(query, index);
      if (!generated) continue;
      const record = toRecord(query, index, generated);
      mergeSharedQuestions([record]);
      uploads.push({
        id: record.id,
        contentKey: questionContentKey(record.question),
        poolKey: record.poolKey,
        grade: query.grade,
        subject: query.subject,
        conceptId: query.conceptId,
        difficulty: query.difficulty,
        track: query.track,
        question: record.question,
      });
    }
  }

  for (const pending of pendingSharedUploads()) {
    const parsed = pending.question;
    if (!parsed.conceptId) continue;
    if (isExamTrack(parsed.boards[0])) continue;
    uploads.push({
      id: pending.id,
      contentKey: questionContentKey(parsed),
      poolKey: pending.poolKey,
      grade: parsed.grades[0],
      subject: parsed.subject,
      conceptId: parsed.conceptId,
      difficulty: parsed.difficulty,
      track: parsed.boards[0],
      question: parsed,
    });
  }

  let stored = 0;
  for (let offset = 0; offset < uploads.length; offset += 40) {
    const batch = uploads.slice(offset, offset + 40);
    try {
      const response = await fetch(apiUrl('/api/questions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: batch }),
      });
      if (!response.ok) continue;
      const body = (await response.json()) as { stored?: number };
      stored += body.stored ?? 0;
      markSharedUploaded(batch.map((row) => String(row.id)));
    } catch {
      // Keep the local pool if the upload fails.
    }
  }

  return { configured: true, fetched, stored };
}

export type { CurriculumTrackId, DifficultyId, Grade, SubjectId };
