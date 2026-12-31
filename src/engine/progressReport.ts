import type { CompletedSet, PlayerProgress, SetReviewItem, SubjectId } from '../types/game';
import { CHAPTER_MAP, getSubjectsForGrade, SUBJECT_META } from './curriculum';
import { CONCEPTS, conceptsForQuestion, masteryLabel } from './mastery';
import { gradeFromPercent, rankGrowthCopy, rankProgress, setPercent } from './ranks';
import { formatScore, normalizeScore } from './scoring';
import { formatSetDate, formatSetScore, MODE_LABELS } from './setHistory';

export interface ReportQuestion {
  setId: string;
  setTitle: string;
  finishedAt: number;
  mode: CompletedSet['mode'];
  item: SetReviewItem;
  index: number;
}

export function allReportQuestions(progress: Pick<PlayerProgress, 'completedSets'>): ReportQuestion[] {
  const rows: ReportQuestion[] = [];
  for (const set of progress.completedSets ?? []) {
    set.items.forEach((item, index) => {
      rows.push({ setId: set.id, setTitle: set.title, finishedAt: set.finishedAt, mode: set.mode, item, index });
    });
  }
  return rows;
}

function itemConcepts(item: SetReviewItem): string[] {
  if (item.conceptIds?.length) return item.conceptIds;
  if (!item.subject) return [];
  return conceptsForQuestion({
    subject: item.subject,
    chapterId: item.chapterId,
    prompt: item.prompt,
    explanation: '',
  }).map((concept) => concept.id);
}

export function questionsForSubject(progress: Pick<PlayerProgress, 'completedSets'>, subject: SubjectId): ReportQuestion[] {
  return allReportQuestions(progress).filter((row) => row.item.subject === subject || (!row.item.subject && row.setTitle.toLowerCase().includes(SUBJECT_META[subject].label.toLowerCase())));
}

export function questionsForChapter(progress: Pick<PlayerProgress, 'completedSets'>, chapterId: string): ReportQuestion[] {
  const chapter = CHAPTER_MAP.find((item) => item.id === chapterId);
  return allReportQuestions(progress).filter((row) => {
    if (row.item.chapterId) return row.item.chapterId === chapterId;
    if (chapter && row.item.subject && row.item.subject !== chapter.subject) return false;
    return Boolean(chapter && (row.setTitle.includes(chapter.title) || itemConcepts(row.item).some((id) => CONCEPTS.find((concept) => concept.id === id)?.chapterIds?.includes(chapterId))));
  });
}

export function questionsForConcept(progress: Pick<PlayerProgress, 'completedSets'>, conceptId: string): ReportQuestion[] {
  const concept = CONCEPTS.find((item) => item.id === conceptId);
  return allReportQuestions(progress).filter((row) => {
    if (row.item.conceptIds?.includes(conceptId)) return true;
    if (concept && row.item.chapterId && concept.chapterIds?.includes(row.item.chapterId)) return true;
    return itemConcepts(row.item).includes(conceptId);
  });
}

export function buildProgressReport(progress: PlayerProgress) {
  const ranks = rankProgress(progress);
  const subjects = getSubjectsForGrade(progress.grade).map((subject) => {
    const score = normalizeScore(progress.subjectScores?.[`subject:${subject}`]);
    const chapters = CHAPTER_MAP.filter((chapter) => chapter.subject === subject && progress.grade >= chapter.grades[0] && progress.grade <= chapter.grades[1]);
    return {
      subject,
      label: SUBJECT_META[subject].label,
      score,
      scoreLabel: formatScore(score),
      chapters: chapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        score: normalizeScore(progress.chapterScores?.[`chapter:${chapter.id}`]),
        concepts: CONCEPTS.filter((concept) => concept.subject === subject && concept.chapterIds?.includes(chapter.id)).map((concept) => {
          const entry = progress.mastery?.[concept.id];
          return {
            id: concept.id,
            label: concept.label,
            correct: entry?.correct ?? 0,
            mastery: masteryLabel(entry?.level ?? 0),
          };
        }),
      })),
    };
  });

  return {
    rankName: ranks.current.name,
    nextRankName: ranks.next?.name ?? null,
    questionCount: ranks.questionCount,
    setsCleared: ranks.setsCleared,
    setsRequired: ranks.setsRequired,
    gradeNeeded: ranks.gradeNeeded,
    averageGrade: ranks.averageGrade,
    rankCopy: rankGrowthCopy(progress),
    stars: progress.stars,
    streak: progress.streak,
    bestStreak: progress.bestStreak,
    fire: progress.fire ?? 0,
    overall: formatScore(progress.overallScore),
    answered: progress.overallScore?.attempted ?? progress.totalAnswered,
    correct: progress.overallScore?.correct ?? progress.totalCorrect,
    subjects,
    sets: (progress.completedSets ?? []).map((set) => ({
      id: set.id,
      title: set.title,
      mode: MODE_LABELS[set.mode],
      date: formatSetDate(set.finishedAt),
      score: formatSetScore(set.score),
      grade: setPercent(set.score) === null ? null : gradeFromPercent(setPercent(set.score) ?? 0),
      right: set.items.filter((item) => item.isCorrect).length,
      wrong: set.items.filter((item) => !item.isCorrect).length,
    })),
  };
}
