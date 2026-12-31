import type { QuizQuestion } from '../types/game';

export function normalizeQuestionText(value: string): string {
  return value
    .toLowerCase()
    .replace(/\\\(|\\\)|\$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Stable content identity so the same wording is not treated as a new question. */
export function questionContentKey(
  question: Pick<QuizQuestion, 'prompt' | 'formula' | 'options' | 'correctIndex'>
): string {
  const answer = question.options[question.correctIndex] ?? '';
  return `qc:${normalizeQuestionText(question.prompt)}|${normalizeQuestionText(question.formula ?? '')}|${normalizeQuestionText(answer)}`;
}

export function questionSeen(
  question: QuizQuestion,
  seen: Set<string>,
  idKey: string
): boolean {
  return seen.has(idKey) || seen.has(question.id) || seen.has(questionContentKey(question));
}
