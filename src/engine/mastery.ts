import type { QuizQuestion, SubjectId } from '../types/game';

export interface ConceptDef {
  id: string;
  label: string;
  subject: SubjectId;
  chapterIds?: string[];
  keywords: string[];
}

export const CONCEPTS: ConceptDef[] = [
  { id: 'number-sense', label: 'Number sense', subject: 'math', chapterIds: ['ch-j-numbers'], keywords: ['lakh', 'crore', '₹', 'add'] },
  { id: 'fractions', label: 'Fractions and shapes', subject: 'math', chapterIds: ['ch-j-fractions'], keywords: ['fraction', 'perimeter', 'metre'] },
  { id: 'algebra', label: 'Algebra', subject: 'math', chapterIds: ['ch-e-algebra', 'ch-s-quadratics'], keywords: ['solve', 'quadratic', 'root'] },
  { id: 'kinetic-energy', label: 'Kinetic energy and motion', subject: 'physics', chapterIds: ['ch-e-force', 'ch-s-optics'], keywords: ['force', 'speed', 'velocity', 'motion', 'kinetic', 'newton'] },
  { id: 'living-world', label: 'Living world', subject: 'science', chapterIds: ['ch-j-evs'], keywords: ['plant', 'habitat', 'planet'] },
  { id: 'periodic-table', label: 'Periodic table', subject: 'chemistry', chapterIds: ['ch-e-matter', 'ch-s-reactions'], keywords: ['symbol', 'sodium', 'atomic', 'element', 'valency'] },
  { id: 'organic-equations', label: 'Organic equations', subject: 'chemistry', chapterIds: ['ch-s-reactions'], keywords: ['ethanol', 'alcohol', 'ethene', 'functional', 'organic'] },
  { id: 'cells', label: 'Cells and life processes', subject: 'biology', chapterIds: ['ch-e-cells', 'ch-s-genetics'], keywords: ['cell', 'photosynthesis', 'nucleus'] },
  { id: 'verbs', label: 'Verbs', subject: 'english', chapterIds: ['ch-j-words', 'ch-e-grammar', 'ch-s-rhetoric'], keywords: ['verb', 'tense', 'past', 'passive', 'zooms'] },
];

export type MasteryMap = Record<string, { correct: number; level: number }>;

export function masteryLevelFor(correct: number): number {
  if (correct >= 10) return 3;
  if (correct >= 6) return 2;
  if (correct >= 3) return 1;
  return 0;
}

export function masteryLabel(level: number): string {
  if (level >= 3) return 'Streak master';
  if (level === 2) return 'Fire';
  if (level === 1) return 'Star';
  return 'Learning';
}

export function conceptsForQuestion(question: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>): ConceptDef[] {
  const haystack = `${question.prompt} ${question.explanation}`.toLowerCase();
  return CONCEPTS.filter((concept) => {
    if (concept.subject !== question.subject) return false;
    const chapterHit = Boolean(question.chapterId && concept.chapterIds?.includes(question.chapterId));
    const keywordHit = concept.keywords.some((word) => haystack.includes(word));
    return chapterHit || keywordHit;
  });
}

export function applyMastery(
  mastery: MasteryMap,
  keys: string[],
  isCorrect: boolean
): { mastery: MasteryMap; leveledUp: string[] } {
  if (!isCorrect || keys.length === 0) return { mastery, leveledUp: [] };
  const next: MasteryMap = { ...mastery };
  const leveledUp: string[] = [];
  for (const key of keys) {
    const prev = next[key] ?? { correct: 0, level: 0 };
    const correct = prev.correct + 1;
    const level = masteryLevelFor(correct);
    next[key] = { correct, level };
    if (level > prev.level) leveledUp.push(key);
  }
  return { mastery: next, leveledUp };
}
