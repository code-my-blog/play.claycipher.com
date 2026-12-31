import type { PlayerProgress } from '../types/game';
import { rankProgress } from './ranks';

export type SessionLengthId = 'short' | '50' | '100' | 'perpetual';

export const SESSION_LENGTH_OPTIONS: { id: SessionLengthId; label: string; detail: string }[] = [
  { id: 'short', label: 'Short set', detail: '15 to 20 questions, based on my rank' },
  { id: '50', label: '50 questions', detail: 'A longer practice set' },
  { id: '100', label: '100 questions', detail: 'A full practice set' },
  { id: 'perpetual', label: 'Keep going', detail: 'I play until I tap Stop' },
];

export function normalizeSessionLength(value: unknown): SessionLengthId {
  if (value === '50' || value === 50) return '50';
  if (value === '100' || value === 100) return '100';
  if (value === 'perpetual') return 'perpetual';
  return 'short';
}

export function isPerpetualSession(length: SessionLengthId | unknown): boolean {
  return normalizeSessionLength(length) === 'perpetual';
}

export function resolveSessionQuestionCount(
  progress: Pick<PlayerProgress, 'sessionLength' | 'rankId' | 'rankSetPercents'>
): number {
  const length = normalizeSessionLength(progress.sessionLength);
  if (length === '50') return 50;
  if (length === '100') return 100;
  if (length === 'perpetual') return Number.POSITIVE_INFINITY;
  return rankProgress(progress).questionCount;
}

export function sessionLengthLabel(
  progress: Pick<PlayerProgress, 'sessionLength' | 'rankId' | 'rankSetPercents'>
): string {
  const length = normalizeSessionLength(progress.sessionLength);
  if (length === 'perpetual') return 'until I stop';
  if (length === '50') return '50 questions';
  if (length === '100') return '100 questions';
  return `${rankProgress(progress).questionCount} questions`;
}

export function sessionProgressLabel(index: number, questionCount: number, perpetual: boolean): string {
  if (perpetual) return `${index + 1} • until I stop`;
  return `${index + 1}/${questionCount}`;
}

export function sessionRankCopy(
  progress: Pick<PlayerProgress, 'sessionLength' | 'rankId' | 'rankSetPercents'>,
  voice: 'kid' | 'panel' | 'growth' = 'kid'
): string {
  const ranks = rankProgress(progress);
  const length = sessionLengthLabel(progress);
  const shortNote =
    normalizeSessionLength(progress.sessionLength) === 'short'
      ? ''
      : ` My short sets stay ${ranks.questionCount} questions at ${ranks.current.name}.`;
  if (voice === 'panel') {
    if (!ranks.next || !ranks.gradeNeeded) {
      return `I'm ${ranks.current.name}. I get ${length} in a set.${shortNote} This is my top rank. Every class, lab, chapter, and boss stays open for me. My scores keep adding up.`;
    }
    const average = ranks.averageGrade
      ? ` My average at this rank is ${ranks.averageGrade}.`
      : ' I have not finished a set at this rank yet.';
    return `I'm ${ranks.current.name}. I get ${length} in a set.${shortNote} Next I can climb to ${ranks.next.name}. If I clear ${ranks.setsRequired} sets at ${ranks.current.name} with average grade ${ranks.gradeNeeded}, I rank up. I've cleared ${ranks.setsCleared} of ${ranks.setsRequired}.${average} Every class, lab, chapter, and boss stays open for me. My scores keep adding up.`;
  }
  if (!ranks.next || !ranks.gradeNeeded) {
    return voice === 'growth'
      ? `You're with me at ${ranks.current.name}. I give you ${length} in a set.${shortNote} This is my top rank. Every class, lab, chapter, and boss still stays open for you.`
      : `I reached ${ranks.current.name}, my top rank. I still get ${length} in a set.${shortNote}`;
  }
  if (voice === 'growth') {
    const average = ranks.averageGrade ? ` Your average at this rank is ${ranks.averageGrade}.` : " You haven't cleared a set with me at this rank yet.";
    return `You're with me at ${ranks.current.name}. I give you ${length} in a set.${shortNote} Next I'll move you to ${ranks.next.name}. Clear ${ranks.setsRequired} sets at ${ranks.current.name} with average grade ${ranks.gradeNeeded} and I'll raise your rank. You've cleared ${ranks.setsCleared} of ${ranks.setsRequired}.${average} Every class, lab, chapter, and boss stays open. Your scores keep adding up.`;
  }
  const average = ranks.averageGrade ? ` My average at this rank is ${ranks.averageGrade}.` : ' I have not finished a scored set at this rank yet.';
  return `I am ${ranks.current.name}. I get ${length} in a set.${shortNote} Next I can reach ${ranks.next.name}. I need ${ranks.setsRequired} sets at ${ranks.current.name} with average grade ${ranks.gradeNeeded}. I have finished ${ranks.setsCleared} of ${ranks.setsRequired}.${average}`;
}

export function sessionHudLabel(progress: Pick<PlayerProgress, 'sessionLength' | 'rankId' | 'rankSetPercents'>): string {
  const ranks = rankProgress(progress);
  const length = sessionLengthLabel(progress);
  if (!ranks.next || !ranks.gradeNeeded) {
    return `${ranks.current.name} • ${length} • I'm at the top with you`;
  }
  return `${ranks.current.name} • ${length} • I'll raise you to ${ranks.next.name} at ${ranks.gradeNeeded}`;
}
