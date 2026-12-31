import type { QuizQuestion } from '../types/game';
import {
  POOL_CAPACITY,
  parseSharedQuestionId,
  poolKeyFor,
  sharedQuestionId,
  type PoolQuery,
} from './questionPools';
import { questionContentKey } from './questionContent';
import { isExamTrack, isLegacyExamPrompt, isPlaceholderExamPrompt } from './examBanks';

export interface SharedQuestionRecord {
  id: string;
  poolKey: string;
  question: QuizQuestion;
}

type PoolFactory = (query: PoolQuery, index: number) => QuizQuestion | null;

const STORAGE_KEY = 'astrobubby_shared_questions_v1';

const records = new Map<string, SharedQuestionRecord>();
const pendingUploadIds = new Set<string>();
let factory: PoolFactory | null = null;
let generatedCount = 0;
let hydrated = false;

function browserStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function persist(): void {
  const storage = browserStorage();
  if (!storage) return;
  try {
    const payload: Record<string, SharedQuestionRecord> = {};
    for (const [id, record] of records) payload[id] = record;
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Quota or private mode: keep the in-memory pool for this session.
  }
}

function isUnplayableExamRecord(record: SharedQuestionRecord | undefined): boolean {
  if (!record?.question) return false;
  if (isPlaceholderExamPrompt(record.question.prompt)) return true;
  const examTagged = record.question.boards.some((board) => isExamTrack(board));
  return examTagged && isLegacyExamPrompt(record.question.prompt);
}

export function dropExamTrackQuestions(track: string): void {
  hydrateSharedQuestionPool();
  let changed = false;
  for (const [id, record] of records) {
    if (!record.question.boards.some((board) => board === track)) continue;
    records.delete(id);
    pendingUploadIds.delete(id);
    changed = true;
  }
  if (changed) persist();
}

export function dropPlaceholderExamQuestions(): void {
  let changed = false;
  for (const [id, record] of records) {
    if (!isUnplayableExamRecord(record)) continue;
    records.delete(id);
    pendingUploadIds.delete(id);
    changed = true;
  }
  if (changed) persist();
}

export function setPoolQuestionFactory(next: PoolFactory): void {
  factory = next;
}

export function hydrateSharedQuestionPool(): void {
  if (hydrated) return;
  hydrated = true;
  const storage = browserStorage();
  if (!storage) return;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, SharedQuestionRecord>;
    let skippedPlaceholder = false;
    for (const [id, record] of Object.entries(parsed ?? {})) {
      if (!record?.question || records.has(id)) continue;
      if (isUnplayableExamRecord({ id, poolKey: record.poolKey, question: record.question })) {
        skippedPlaceholder = true;
        continue;
      }
      records.set(id, {
        id,
        poolKey: record.poolKey,
        question: record.question,
      });
    }
    dropPlaceholderExamQuestions();
    if (skippedPlaceholder) persist();
  } catch {
    // Ignore a corrupt local cache and rebuild questions as they are needed.
  }
}

export function resetSharedQuestionPoolForTests(): void {
  records.clear();
  pendingUploadIds.clear();
  generatedCount = 0;
  hydrated = true;
  const storage = browserStorage();
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures in tests.
  }
}

export function sharedPoolGeneratedCount(): number {
  return generatedCount;
}

export function sharedPoolSize(poolKey?: string): number {
  if (!poolKey) return records.size;
  let count = 0;
  for (const record of records.values()) {
    if (record.poolKey === poolKey) count += 1;
  }
  return count;
}

export function getSharedQuestion(id: string): QuizQuestion | null {
  hydrateSharedQuestionPool();
  return records.get(id)?.question ?? null;
}

export function listSharedQuestions(poolKey: string): SharedQuestionRecord[] {
  hydrateSharedQuestionPool();
  return [...records.values()].filter((record) => record.poolKey === poolKey);
}

export function listSharedQuestionsForTracks(tracks: readonly string[]): QuizQuestion[] {
  hydrateSharedQuestionPool();
  return [...records.values()]
    .filter((record) => record.question.boards.some((board) => tracks.includes(board)))
    .filter((record) => !isUnplayableExamRecord(record))
    .map((record) => record.question);
}

export function mergeSharedQuestions(rows: SharedQuestionRecord[]): void {
  hydrateSharedQuestionPool();
  let changed = false;
  for (const row of rows) {
    if (!row?.id || !row.question || records.has(row.id)) continue;
    if (isUnplayableExamRecord(row)) continue;
    records.set(row.id, { id: row.id, poolKey: row.poolKey, question: row.question });
    changed = true;
  }
  if (changed) persist();
}

export function pendingSharedUploads(): SharedQuestionRecord[] {
  hydrateSharedQuestionPool();
  return [...pendingUploadIds].map((id) => records.get(id)).filter((row): row is SharedQuestionRecord => Boolean(row));
}

export function markSharedUploaded(ids: string[]): void {
  for (const id of ids) pendingUploadIds.delete(id);
}

export function ensureSharedQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  hydrateSharedQuestionPool();
  if (!factory) return null;
  const wrapped = ((index % POOL_CAPACITY) + POOL_CAPACITY) % POOL_CAPACITY;
  const id = sharedQuestionId(query, wrapped);
  const existing = records.get(id);
  if (existing) return existing.question;
  const question = factory(query, wrapped);
  if (!question) return null;
  const stored: QuizQuestion = { ...question, id };
  records.set(id, { id, poolKey: poolKeyFor(query), question: stored });
  pendingUploadIds.add(id);
  generatedCount += 1;
  persist();
  return stored;
}

export function ensurePoolHas(query: PoolQuery, count: number): QuizQuestion[] {
  const needed = Math.max(0, Math.min(count, POOL_CAPACITY));
  const questions: QuizQuestion[] = [];
  for (let index = 0; index < needed; index += 1) {
    const question = ensureSharedQuestion(query, index);
    if (question) questions.push(question);
  }
  return questions;
}

export function poolKeysForReadyIds(ids: string[]): string[] {
  const keys: string[] = [];
  for (const id of ids) {
    const parsed = parseSharedQuestionId(id);
    if (parsed && !keys.includes(parsed.poolKey)) keys.push(parsed.poolKey);
  }
  return keys;
}

export function takeUnseenFromPool(
  query: PoolQuery,
  seenKeys: string[],
  kidSeed: number,
  seedOffset: number
): QuizQuestion | null {
  const seen = new Set(seenKeys);
  const start = Math.abs(kidSeed + seedOffset) % POOL_CAPACITY;
  for (let offset = 0; offset < POOL_CAPACITY; offset += 1) {
    const index = (start + offset) % POOL_CAPACITY;
    const id = sharedQuestionId(query, index);
    if (seen.has(id)) continue;
    const question = ensureSharedQuestion(query, index);
    if (!question) continue;
    if (seen.has(question.id) || seen.has(questionContentKey(question))) continue;
    return question;
  }
  return null;
}
