import type { DifficultyId, QuizQuestion, SubjectId } from '../types/game';
import { conceptsForQuestion } from './mastery';

export type AdaptiveMap = Record<string, DifficultyId>;

export function clampDifficulty(value: number): DifficultyId {
  if (value <= 1) return 1;
  if (value >= 3) return 3;
  return 2;
}

export function adaptDifficulty(current: DifficultyId, isCorrect: boolean): DifficultyId {
  return clampDifficulty(current + (isCorrect ? 1 : -1));
}

export function adaptiveKeysForQuestion(
  question: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>
): string[] {
  const keys = [`subject:${question.subject}`];
  if (question.chapterId) keys.push(`chapter:${question.chapterId}`);
  for (const concept of conceptsForQuestion(question)) keys.push(`concept:${concept.id}`);
  return keys;
}

export function resolveAdaptiveDifficulty(
  adaptiveLevels: AdaptiveMap | undefined,
  fallback: DifficultyId,
  options: { subject?: SubjectId; chapterId?: string; conceptId?: string }
): DifficultyId {
  if (options.conceptId && adaptiveLevels?.[`concept:${options.conceptId}`]) {
    return adaptiveLevels[`concept:${options.conceptId}`];
  }
  if (options.chapterId && adaptiveLevels?.[`chapter:${options.chapterId}`]) {
    return adaptiveLevels[`chapter:${options.chapterId}`];
  }
  if (options.subject && adaptiveLevels?.[`subject:${options.subject}`]) {
    return adaptiveLevels[`subject:${options.subject}`];
  }
  return fallback;
}

export function targetDifficultyForQuestion(
  question: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
  adaptiveLevels: AdaptiveMap | undefined,
  fallback: DifficultyId
): DifficultyId {
  const concept = conceptsForQuestion(question)[0];
  return resolveAdaptiveDifficulty(adaptiveLevels, fallback, {
    subject: question.subject,
    chapterId: question.chapterId,
    conceptId: concept?.id,
  });
}

export function applyAdaptiveResult(
  adaptiveLevels: AdaptiveMap | undefined,
  question: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
  isCorrect: boolean,
  fallback: DifficultyId
): AdaptiveMap {
  const next = { ...(adaptiveLevels ?? {}) };
  for (const key of adaptiveKeysForQuestion(question)) {
    const current = next[key] ?? fallback;
    next[key] = adaptDifficulty(current, isCorrect);
  }
  return next;
}

export function difficultyLabel(level: DifficultyId): string {
  if (level === 3) return 'Challenge';
  if (level === 2) return 'Medium';
  return 'Easy';
}
