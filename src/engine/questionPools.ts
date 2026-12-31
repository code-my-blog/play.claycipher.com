import type { CurriculumTrackId, DifficultyId, Grade, SubjectId } from '../types/game';
import { isCurriculumTrackId } from './curriculumSelection';
import { canonicalExamTrack } from './examBanks';
import { CONCEPTS } from './mastery';

/** Distinct generated items a single pool key can hold. Items are created only when first needed. */
export const POOL_CAPACITY = 1600;

export const STARTER_READY_SIZE = 12;
export const FAR_ALONG_READY_SIZE = 36;
export const PERFECT_READY_SIZE = 72;
export const FAR_ALONG_ANSWERED = 24;

export interface PoolQuery {
  conceptId: string;
  subject: SubjectId;
  grade: Grade;
  difficulty: DifficultyId;
  track: CurriculumTrackId;
  chapterId?: string;
}

export function clampDifficulty(value: number | undefined): DifficultyId {
  if (value === 2 || value === 3) return value;
  return 1;
}

export function poolKeyFor(query: Pick<PoolQuery, 'conceptId' | 'subject' | 'grade' | 'difficulty' | 'track'>): string {
  return `${query.conceptId}|${query.subject}|${query.grade}|${query.difficulty}|${canonicalExamTrack(query.track)}`;
}

export function sharedQuestionId(
  query: Pick<PoolQuery, 'conceptId' | 'subject' | 'grade' | 'difficulty' | 'track'>,
  index: number
): string {
  return `sq:${poolKeyFor(query)}:${index}`;
}

export function parseSharedQuestionId(
  id: string
): {
  poolKey: string;
  index: number;
  conceptId: string;
  subject: SubjectId;
  grade: Grade;
  difficulty: DifficultyId;
  track: CurriculumTrackId;
} | null {
  if (!id.startsWith('sq:')) return null;
  const parts = id.slice(3).split(':');
  if (parts.length !== 2) return null;
  const poolKey = parts[0];
  const index = Number(parts[1]);
  const [conceptId, subject, gradeRaw, difficultyRaw, track] = poolKey.split('|');
  const grade = Number(gradeRaw) as Grade;
  const difficulty = Number(difficultyRaw) as DifficultyId;
  if (!conceptId || !subject || !isCurriculumTrackId(track) || !Number.isInteger(index) || index < 0) return null;
  if (grade < 1 || grade > 12 || (difficulty !== 1 && difficulty !== 2 && difficulty !== 3)) return null;
  return { poolKey, index, conceptId, subject: subject as SubjectId, grade, difficulty, track: track as CurriculumTrackId };
}

export function chapterIdForConcept(conceptId: string, grade: Grade, subject: SubjectId): string | undefined {
  const concept = CONCEPTS.find((item) => item.id === conceptId);
  if (concept?.chapterIds?.length) {
    if (grade <= 5) return concept.chapterIds.find((id) => id.startsWith('ch-j-')) ?? concept.chapterIds[0];
    if (grade <= 8) return concept.chapterIds.find((id) => id.startsWith('ch-e-')) ?? concept.chapterIds[0];
    return concept.chapterIds.find((id) => id.startsWith('ch-s-')) ?? concept.chapterIds[0];
  }
  if (subject === 'math') return grade <= 5 ? (grade <= 2 ? 'ch-j-numbers' : 'ch-j-fractions') : grade <= 8 ? 'ch-e-algebra' : 'ch-s-quadratics';
  if (subject === 'science') return 'ch-j-evs';
  if (subject === 'physics') return grade <= 8 ? 'ch-e-force' : 'ch-s-optics';
  if (subject === 'chemistry') return grade <= 8 ? 'ch-e-matter' : 'ch-s-reactions';
  if (subject === 'biology') return grade <= 8 ? 'ch-e-cells' : 'ch-s-genetics';
  if (subject === 'english') return grade <= 5 ? 'ch-j-words' : grade <= 8 ? 'ch-e-grammar' : 'ch-s-rhetoric';
  return undefined;
}

export function defaultConceptId(subject: SubjectId, grade: Grade, chapterId?: string): string {
  if (chapterId) {
    const byChapter = CONCEPTS.find((concept) => concept.subject === subject && concept.chapterIds?.includes(chapterId));
    if (byChapter) return byChapter.id;
  }
  if (subject === 'math') {
    if (grade <= 2) return 'number-sense';
    if (grade <= 5) return 'fractions';
    return 'algebra';
  }
  if (subject === 'science') return 'living-world';
  if (subject === 'physics') return 'kinetic-energy';
  if (subject === 'chemistry') return grade >= 11 ? 'organic-equations' : 'periodic-table';
  if (subject === 'biology') return 'cells';
  return 'verbs';
}

export function conceptsForPool(subject: SubjectId, grade: Grade): string[] {
  if (subject === 'math') {
    if (grade <= 2) return ['number-sense'];
    if (grade <= 5) return ['number-sense', 'fractions'];
    return ['algebra'];
  }
  if (subject === 'science') return grade <= 5 ? ['living-world'] : [];
  if (subject === 'physics') return grade >= 6 ? ['kinetic-energy'] : [];
  if (subject === 'chemistry') return grade >= 6 ? (grade >= 11 ? ['periodic-table', 'organic-equations'] : ['periodic-table']) : [];
  if (subject === 'biology') return grade >= 6 ? ['cells'] : [];
  return ['verbs'];
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next ^= next + Math.imul(next ^ (next >>> 7), 61 | next);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFor(poolKey: string, index: number): () => number {
  return mulberry32(hashString(`${poolKey}#${index}`));
}

export function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pickItem<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)] ?? items[0];
}

export function shuffleWithRng<T>(rng: () => number, items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function newQuestionSeed(): number {
  return (Math.floor(Math.random() * 1_000_000_000) + 1) >>> 0;
}
