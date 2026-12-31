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

export function labContentKey(lab: {
  kind: string;
  title?: string;
  scenario?: string;
  subtitle?: string;
  sourceSentence?: string;
  targetRupees?: number;
  leftForce?: number;
  rightForce?: number;
  targetNet?: number;
  expectedTokens?: string[];
  solution?: number[];
  grades?: number[];
}): string {
  const parts = [
    lab.kind,
    lab.title ?? '',
    lab.scenario ?? '',
    lab.subtitle ?? '',
    lab.sourceSentence ?? '',
    lab.targetRupees ?? '',
    lab.leftForce ?? '',
    lab.rightForce ?? '',
    lab.targetNet ?? '',
    (lab.expectedTokens ?? []).join(' '),
    (lab.solution ?? []).join(','),
    (lab.grades ?? []).join('-'),
  ];
  return `lc:${parts.map((part) => normalizeQuestionText(String(part))).join('|')}`;
}

export function questionSeen(
  question: QuizQuestion,
  seen: Set<string>,
  idKey: string
): boolean {
  return seen.has(idKey) || seen.has(question.id) || seen.has(questionContentKey(question));
}
