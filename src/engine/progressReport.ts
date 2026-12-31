import type { CompletedSet, PlayerProgress, SetReviewItem, SubjectId } from '../types/game';
import { CHAPTER_MAP, getSubjectsForGrade, SUBJECT_META } from './curriculum';
import { CONCEPTS, conceptsForQuestion, masteryLabel } from './mastery';
import { gradeFromPercent, rankProgress, setPercent } from './ranks';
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

export const REVIEW_SCORE_COPY = 'Looking at a saved set does not change my score.';
export const OPEN_PLAY_COPY = 'Every class, lab, chapter, and boss stays open for me.';
export const RANK_GRADE_COPY = 'My rank goes up when my set grades are high enough.';

export function kidRankCopy(progress: Pick<PlayerProgress, 'rankId' | 'rankSetPercents'>): string {
  const ranks = rankProgress(progress);
  if (!ranks.next || !ranks.gradeNeeded) {
    return `I reached ${ranks.current.name}, my top rank. I still get ${ranks.questionCount} questions in a set. ${OPEN_PLAY_COPY}`;
  }
  const average = ranks.averageGrade ? ` My average at this rank is ${ranks.averageGrade}.` : ' I have not finished a scored set at this rank yet.';
  return `I am ${ranks.current.name}. I get ${ranks.questionCount} questions in a set. ${RANK_GRADE_COPY} Next I can reach ${ranks.next.name}, with ${ranks.next.questionCount} questions. I need ${ranks.setsRequired} sets at ${ranks.current.name} with average grade ${ranks.gradeNeeded}. A+ is 90% to 94%, A++ is 95% to 97%, and A+++ is 98% to 100%. I have finished ${ranks.setsCleared} of ${ranks.setsRequired}.${average} ${OPEN_PLAY_COPY} My scores keep adding up.`;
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
    prompt: `${item.prompt} ${item.formula ?? ''}`.trim(),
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
    return Boolean(
      chapter &&
        (row.setTitle.includes(chapter.title) ||
          itemConcepts(row.item).some((id) => CONCEPTS.find((concept) => concept.id === id)?.chapterIds?.includes(chapterId)))
    );
  });
}

export function questionsForConcept(progress: Pick<PlayerProgress, 'completedSets'>, conceptId: string): ReportQuestion[] {
  return allReportQuestions(progress).filter((row) => {
    if (row.item.conceptIds?.length) return row.item.conceptIds.includes(conceptId);
    return itemConcepts(row.item).includes(conceptId);
  });
}

export function questionsForSet(progress: Pick<PlayerProgress, 'completedSets'>, setId: string): ReportQuestion[] {
  return allReportQuestions(progress).filter((row) => row.setId === setId);
}

export function findReportQuestion(
  progress: Pick<PlayerProgress, 'completedSets'>,
  setId: string,
  index: number
): ReportQuestion | undefined {
  return questionsForSet(progress, setId).find((row) => row.index === index);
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
        summary: chapter.summary,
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

  const concepts = subjects.flatMap((subject) =>
    subject.chapters.flatMap((chapter) =>
      chapter.concepts.map((concept) => ({
        ...concept,
        subject: subject.subject,
        subjectLabel: subject.label,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
      }))
    )
  );

  return {
    rankName: ranks.current.name,
    nextRankName: ranks.next?.name ?? null,
    questionCount: ranks.questionCount,
    setsCleared: ranks.setsCleared,
    setsRequired: ranks.setsRequired,
    gradeNeeded: ranks.gradeNeeded,
    averageGrade: ranks.averageGrade,
    rankCopy: kidRankCopy(progress),
    stars: progress.stars,
    streak: progress.streak,
    bestStreak: progress.bestStreak,
    fire: progress.fire ?? 0,
    overall: formatScore(progress.overallScore),
    answered: progress.overallScore?.attempted ?? progress.totalAnswered,
    correct: progress.overallScore?.correct ?? progress.totalCorrect,
    subjects,
    concepts,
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
