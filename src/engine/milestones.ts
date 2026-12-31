import type { DifficultyId, MilestoneReason, PlayMilestone, PlayerProgress, SubjectId } from '../types/game';
import { SUBJECT_META } from './curriculum';
import { CONCEPTS, masteryLabel } from './mastery';

export const MAX_MILESTONES = 12;

const DIFFICULTY_LABEL: Record<DifficultyId, string> = {
  1: 'Easy',
  2: 'Medium',
  3: 'Challenge',
};

export function preferenceSummary(progress: Pick<PlayerProgress, 'grade' | 'focusSubjects' | 'difficulty' | 'negativeMarking' | 'timedSets' | 'sessionLength' | 'promotionBarPercent' | 'rankId' | 'rankSetPercents'>): string {
  const subjects = progress.focusSubjects.map((subject) => SUBJECT_META[subject]?.label ?? subject).join(', ');
  const marking = progress.negativeMarking ? 'marking on' : 'marking off';
  const timing = progress.timedSets ? 'timed sets' : 'untimed sets';
  const length = progress.sessionLength === 'perpetual'
    ? 'keep going until I stop'
    : progress.sessionLength === '50'
      ? '50 questions'
      : progress.sessionLength === '100'
        ? '100 questions'
        : 'short set';
  const bar = typeof progress.promotionBarPercent === 'number' ? progress.promotionBarPercent : 80;
  return `Class ${progress.grade} • ${subjects || 'all subjects'} • ${DIFFICULTY_LABEL[progress.difficulty]} • ${marking} • ${timing} • ${length} • Level up at ${bar}%`;
}

export function snapshotProgress(progress: PlayerProgress): Omit<PlayerProgress, 'milestones'> {
  const { milestones: _milestones, ...snapshot } = progress;
  return structuredClone(snapshot);
}

export function normalizeMilestones(value: unknown): PlayMilestone[] {
  if (!Array.isArray(value)) return [];
  const next: PlayMilestone[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const milestone = item as Partial<PlayMilestone>;
    if (!milestone.id || !milestone.label || !milestone.snapshot || typeof milestone.savedAt !== 'number') continue;
    next.push({
      id: String(milestone.id),
      savedAt: milestone.savedAt,
      reason: milestone.reason === 'game' || milestone.reason === 'mastery' || milestone.reason === 'reset' ? milestone.reason : 'preferences',
      label: String(milestone.label),
      snapshot: milestone.snapshot,
    });
  }
  return next.sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_MILESTONES);
}

export function mergeMilestones(local: PlayMilestone[] | undefined, remote: PlayMilestone[] | undefined): PlayMilestone[] {
  const byId = new Map<string, PlayMilestone>();
  for (const milestone of [...normalizeMilestones(local), ...normalizeMilestones(remote)]) {
    const current = byId.get(milestone.id);
    if (!current || milestone.savedAt > current.savedAt) byId.set(milestone.id, milestone);
  }
  return [...byId.values()].sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_MILESTONES);
}

export function appendMilestone(progress: PlayerProgress, reason: MilestoneReason, label: string, savedAt = Date.now()): PlayerProgress {
  const milestone: PlayMilestone = {
    id: `${savedAt}-${reason}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt,
    reason,
    label,
    snapshot: snapshotProgress(progress),
  };
  return {
    ...progress,
    milestones: [milestone, ...(progress.milestones ?? [])].slice(0, MAX_MILESTONES),
  };
}

export function restoreMilestone(progress: PlayerProgress, milestoneId: string): PlayerProgress | null {
  const milestone = (progress.milestones ?? []).find((item) => item.id === milestoneId);
  if (!milestone) return null;
  return {
    ...structuredClone(milestone.snapshot),
    landingSeen: true,
    milestones: progress.milestones ?? [],
    completedSets: progress.completedSets ?? [],
  };
}

export function preferencesChanged(
  prev: PlayerProgress,
  next: PlayerProgress
): boolean {
  return (
    prev.grade !== next.grade ||
    prev.difficulty !== next.difficulty ||
    prev.negativeMarking !== next.negativeMarking ||
    prev.timedSets !== next.timedSets ||
    prev.promotionBarPercent !== next.promotionBarPercent ||
    prev.sessionLength !== next.sessionLength ||
    prev.focusSubjects.join(',') !== next.focusSubjects.join(',')
  );
}

export function masteredConceptLabels(
  prev: PlayerProgress['mastery'],
  next: PlayerProgress['mastery']
): string[] {
  const labels: string[] = [];
  for (const concept of CONCEPTS) {
    const before = prev?.[concept.id]?.level ?? 0;
    const after = next?.[concept.id]?.level ?? 0;
    if (after > before && after >= 3) {
      labels.push(`${concept.label} reached ${masteryLabel(after)}`);
    }
  }
  return labels;
}

export function subjectList(subjects: SubjectId[]): string {
  return subjects.map((subject) => SUBJECT_META[subject]?.label ?? subject).join(', ');
}
