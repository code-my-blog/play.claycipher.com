import { useMemo, useState } from 'react';
import { dayKey, itemsOnDay } from '../engine/calendarDay';
import { DayCalendar } from './DayCalendar';
import { CHAPTER_MAP, SUBJECT_META } from '../engine/curriculum';
import { CONCEPTS } from '../engine/mastery';
import {
  allReportQuestions,
  buildProgressReport,
  findReportQuestion,
  OPEN_PLAY_COPY,
  questionsForChapter,
  questionsForConcept,
  questionsForSet,
  questionsForSubject,
  REVIEW_SCORE_COPY,
  type ReportQuestion,
} from '../engine/progressReport';
import { GRADE_MINIMUM, gradeFromPercent } from '../engine/ranks';
import { formatScore } from '../engine/scoring';
import { formatSetDate, formatSetScore, MODE_LABELS, reviewQuestionText } from '../engine/setHistory';
import { formatElapsed } from '../engine/setTimer';
import type { PlayerProgress, SubjectId } from '../types/game';
import { ReviewQuestion } from './ReviewQuestion';

export type AchievementsView =
  | { kind: 'overview' }
  | { kind: 'rank' }
  | { kind: 'stars' }
  | { kind: 'streak' }
  | { kind: 'fire' }
  | { kind: 'score' }
  | { kind: 'subject'; subject: SubjectId }
  | { kind: 'chapter'; chapterId: string }
  | { kind: 'concept'; conceptId: string }
  | { kind: 'history' }
  | { kind: 'set'; setId: string }
  | { kind: 'question'; setId: string; index: number };

interface AchievementsScreenProps {
  progress: PlayerProgress;
  startAt?: AchievementsView;
  onClose: () => void;
  onOpenFinishedSets?: () => void;
}

export function AchievementsScreen({ progress, startAt, onClose, onOpenFinishedSets }: AchievementsScreenProps) {
  const report = useMemo(() => buildProgressReport(progress), [progress]);
  const [view, setView] = useState<AchievementsView>(startAt ?? { kind: 'overview' });
  const [trail, setTrail] = useState<AchievementsView[]>([]);
  const [historyDay, setHistoryDay] = useState<string | null>(null);
  const historySets = itemsOnDay(progress.completedSets ?? [], (set) => set.finishedAt, historyDay);
  const historyMarkedDays = [...new Set((progress.completedSets ?? []).map((set) => dayKey(set.finishedAt)))];

  function open(next: AchievementsView) {
    setTrail((current) => [...current, view]);
    setView(next);
  }

  function back() {
    const previous = trail[trail.length - 1];
    if (!previous) {
      onClose();
      return;
    }
    setTrail((current) => current.slice(0, -1));
    setView(previous);
  }

  const set = view.kind === 'set' || view.kind === 'question' ? progress.completedSets?.find((item) => item.id === view.setId) : undefined;
  const questionRow = view.kind === 'question' ? findReportQuestion(progress, view.setId, view.index) : undefined;
  const question = questionRow?.item ?? (view.kind === 'question' ? set?.items[view.index] : undefined);

  return (
    <div className="preference-screen achievements-overlay" role="dialog" aria-modal="true" aria-label="My achievements and progress">
      <div className="achievements-card">
        <div className="achievements-top">
          <button type="button" className="btn btn-sm" onClick={back}>
            {trail.length === 0 ? 'Close' : 'Back'}
          </button>
          <p className="preference-kicker">My achievements and progress</p>
        </div>

        {view.kind === 'overview' && (
          <>
            <h2>My progress report</h2>
            <p className="achievements-copy">{report.rankCopy}</p>
            <div className="achievements-stats">
              <button type="button" className="achievements-stat" onClick={() => open({ kind: 'rank' })}>
                <strong>{report.rankName}</strong>
                <span>My rank • {report.questionCount} questions in a short set</span>
              </button>
              <button type="button" className="achievements-stat" onClick={() => open({ kind: 'stars' })}>
                <strong>{report.stars}</strong>
                <span>My stars</span>
              </button>
              <button type="button" className="achievements-stat" onClick={() => open({ kind: 'streak' })}>
                <strong>{report.streak}</strong>
                <span>My streak • best {report.bestStreak}</span>
              </button>
              <button type="button" className="achievements-stat" onClick={() => open({ kind: 'fire' })}>
                <strong>{report.fire}</strong>
                <span>My fire</span>
              </button>
              <button type="button" className="achievements-stat" onClick={() => open({ kind: 'score' })}>
                <strong>{report.overall}</strong>
                <span>
                  I got {report.correct} of {report.answered} right
                </span>
              </button>
            </div>
            <p className="achievements-copy">
              {report.nextRankName
                ? `To reach ${report.nextRankName}, finish ${report.setsRequired} sets with an average of ${report.gradeNeeded ? GRADE_MINIMUM[report.gradeNeeded] : 90}% or better. You've finished ${report.setsCleared} of ${report.setsRequired} sets${report.averageGrade ? ` • my average is ${report.averageGrade}` : ''}.`
                : `I reached my top rank. ${OPEN_PLAY_COPY}`}
            </p>
            <p className="achievements-copy">{REVIEW_SCORE_COPY}</p>
            <h3>My subjects</h3>
            <div className="achievements-list">
              {report.subjects.map((subject) => (
                <button key={subject.subject} type="button" className="achievements-row" onClick={() => open({ kind: 'subject', subject: subject.subject })}>
                  <strong>{subject.label}</strong>
                  <span>
                    {subject.scoreLabel} • I got {subject.score.correct} of {subject.score.attempted} right
                  </span>
                </button>
              ))}
            </div>
            <h3>My set history</h3>
            <button type="button" className="btn btn-sm" onClick={() => open({ kind: 'history' })}>
              Open my finished sets
            </button>
            <QuestionList
              title="My recent questions"
              rows={allReportQuestions(progress).slice(0, 6)}
              onOpen={(row) => open({ kind: 'question', setId: row.setId, index: row.index })}
            />
          </>
        )}

        {view.kind === 'rank' && (
          <>
            <h2>My rank: {report.rankName}</h2>
            <p className="achievements-copy">{report.rankCopy}</p>
            <h3>Sets I finished at this rank</h3>
            {(progress.rankSetPercents ?? []).length === 0 ? (
              <p className="achievements-copy">I have not finished a scored set at this rank yet.</p>
            ) : (
              <ol className="achievements-plain">
                {(progress.rankSetPercents ?? []).map((percent, index) => (
                  <li key={`${percent}-${index}`}>
                    Set {index + 1}: I got {Math.round(percent)}% • grade {gradeFromPercent(percent)}
                  </li>
                ))}
              </ol>
            )}
            <h3>My finished sets</h3>
            <button type="button" className="btn btn-sm" onClick={() => (onOpenFinishedSets ? onOpenFinishedSets() : open({ kind: 'history' }))}>
              Open my finished sets
            </button>
          </>
        )}

        {view.kind === 'stars' && (
          <>
            <h2>My stars</h2>
            <p className="achievements-copy">I have {report.stars} stars. I can open a question I already answered and see if I got it right. {REVIEW_SCORE_COPY}</p>
            <QuestionList
              title="Questions I got right"
              rows={allReportQuestions(progress).filter((row) => row.item.isCorrect)}
              onOpen={(row) => open({ kind: 'question', setId: row.setId, index: row.index })}
            />
          </>
        )}

        {view.kind === 'streak' && (
          <>
            <h2>My streak</h2>
            <p className="achievements-copy">
              My streak is {report.streak}. My best streak is {report.bestStreak}. I can open a recent question and check my answer. {REVIEW_SCORE_COPY}
            </p>
            <QuestionList
              title="My recent questions"
              rows={allReportQuestions(progress).slice(0, 12)}
              onOpen={(row) => open({ kind: 'question', setId: row.setId, index: row.index })}
            />
          </>
        )}

        {view.kind === 'fire' && (
          <>
            <h2>My fire</h2>
            <p className="achievements-copy">My fire is {report.fire}. I can open a concept and see the questions I saved for it. {OPEN_PLAY_COPY}</p>
            <h3>My concepts</h3>
            <div className="achievements-list">
              {report.concepts.map((concept) => (
                <button key={`${concept.chapterId}-${concept.id}`} type="button" className="achievements-row" onClick={() => open({ kind: 'concept', conceptId: concept.id })}>
                  <strong>{concept.label}</strong>
                  <span>
                    {concept.subjectLabel} • {concept.chapterTitle} • {concept.mastery} • {concept.correct} scored
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {view.kind === 'score' && (
          <>
            <h2>My score</h2>
            <p className="achievements-copy">
              My total is {report.overall}. I got {report.correct} of {report.answered} right. {REVIEW_SCORE_COPY} {OPEN_PLAY_COPY}
            </p>
            <h3>My subjects</h3>
            <div className="achievements-list">
              {report.subjects.map((subject) => (
                <button key={subject.subject} type="button" className="achievements-row" onClick={() => open({ kind: 'subject', subject: subject.subject })}>
                  <strong>{subject.label}</strong>
                  <span>
                    {subject.scoreLabel} • I got {subject.score.correct} of {subject.score.attempted} right
                  </span>
                </button>
              ))}
            </div>
            <h3>My set history</h3>
            <button type="button" className="btn btn-sm" onClick={() => (onOpenFinishedSets ? onOpenFinishedSets() : open({ kind: 'history' }))}>
              Open my finished sets
            </button>
          </>
        )}

        {view.kind === 'subject' && (
          <SubjectView progress={progress} subject={view.subject} onChapter={(chapterId) => open({ kind: 'chapter', chapterId })} onQuestion={(row) => open({ kind: 'question', setId: row.setId, index: row.index })} />
        )}

        {view.kind === 'chapter' && (
          <ChapterView progress={progress} chapterId={view.chapterId} onConcept={(conceptId) => open({ kind: 'concept', conceptId })} onQuestion={(row) => open({ kind: 'question', setId: row.setId, index: row.index })} />
        )}

        {view.kind === 'concept' && (
          <ConceptView progress={progress} conceptId={view.conceptId} onQuestion={(row) => open({ kind: 'question', setId: row.setId, index: row.index })} />
        )}

        {view.kind === 'history' && (
          <>
            <h2>My set history</h2>
            <p className="achievements-copy">I can open a finished set and see every question, my answer, and the right answer. {REVIEW_SCORE_COPY}</p>
            <DayCalendar markedDays={historyMarkedDays} selectedDay={historyDay} onSelectDay={setHistoryDay} />
            <SetList
              sets={report.sets.filter((set) => historySets.some((item) => item.id === set.id))}
              onOpen={(setId) => open({ kind: 'set', setId })}
            />
          </>
        )}

        {view.kind === 'set' && set && (
          <>
            <h2>{set.title}</h2>
            <p className="achievements-copy">
              {MODE_LABELS[set.mode]} • {formatSetDate(set.finishedAt)}
              {typeof set.elapsedSeconds === 'number' ? ` • I took ${formatElapsed(set.elapsedSeconds)}` : ' • I played this untimed'}
            </p>
            <p className="achievements-copy">
              {formatSetScore(set.score)} • {set.items.filter((item) => item.isCorrect).length} right • {set.items.filter((item) => !item.isCorrect).length} wrong
            </p>
            <p className="achievements-copy">{REVIEW_SCORE_COPY}</p>
            <QuestionList
              title="Questions in this set"
              rows={questionsForSet(progress, set.id)}
              onOpen={(row) => open({ kind: 'question', setId: row.setId, index: row.index })}
            />
          </>
        )}

        {view.kind === 'set' && !set && <p className="achievements-copy">I cannot find that saved set.</p>}

        {view.kind === 'question' && question && set && (
          <>
            <h2>Question {view.index + 1}</h2>
            <p className="achievements-copy">
              {set.title} • {question.isCorrect ? 'I got this right' : 'I got this wrong'}
            </p>
            <p className="achievements-copy">{REVIEW_SCORE_COPY}</p>
            <article className={`end-set-item ${question.isCorrect ? 'right' : 'wrong'}`}>
              <ReviewQuestion item={question} />
              <p>
                <strong>My answer:</strong> {question.kidAnswer}
              </p>
              <p>
                <strong>The right answer:</strong> {question.correctAnswer}
              </p>
              {question.subject ? <p>Subject: {SUBJECT_META[question.subject].label}</p> : null}
              {question.chapterId ? <p>Chapter: {CHAPTER_MAP.find((chapter) => chapter.id === question.chapterId)?.title ?? question.chapterId}</p> : null}
              {question.conceptIds?.length ? (
                <p>Concept: {question.conceptIds.map((id) => CONCEPTS.find((concept) => concept.id === id)?.label ?? id).join(', ')}</p>
              ) : null}
              {question.practiceOnly ? <p className="end-set-note">This was practice. I already scored this question, so it did not change my score again.</p> : null}
            </article>
            <button type="button" className="btn btn-sm" onClick={() => open({ kind: 'set', setId: set.id })}>
              Open the whole set
            </button>
          </>
        )}

        {view.kind === 'question' && (!question || !set) && <p className="achievements-copy">I cannot find that saved question.</p>}
      </div>
    </div>
  );
}

function SubjectView({
  progress,
  subject,
  onChapter,
  onQuestion,
}: {
  progress: PlayerProgress;
  subject: SubjectId;
  onChapter: (chapterId: string) => void;
  onQuestion: (row: ReportQuestion) => void;
}) {
  const report = buildProgressReport(progress);
  const block = report.subjects.find((item) => item.subject === subject);
  return (
    <>
      <h2>{SUBJECT_META[subject].label}</h2>
      <p className="achievements-copy">
        {block?.scoreLabel ?? '0 pts'} • I got {block?.score.correct ?? 0} of {block?.score.attempted ?? 0} right
      </p>
      <h3>My chapters</h3>
      <div className="achievements-list">
        {(block?.chapters ?? []).map((chapter) => (
          <button key={chapter.id} type="button" className="achievements-row" onClick={() => onChapter(chapter.id)}>
            <strong>{chapter.title}</strong>
            <span>
              {formatScore(chapter.score)} • I got {chapter.score.correct} of {chapter.score.attempted} right
            </span>
          </button>
        ))}
      </div>
      <QuestionList title="Questions I saved in this subject" rows={questionsForSubject(progress, subject)} onOpen={onQuestion} />
    </>
  );
}

function ChapterView({
  progress,
  chapterId,
  onConcept,
  onQuestion,
}: {
  progress: PlayerProgress;
  chapterId: string;
  onConcept: (conceptId: string) => void;
  onQuestion: (row: ReportQuestion) => void;
}) {
  const report = buildProgressReport(progress);
  const chapter = report.subjects.flatMap((subject) => subject.chapters).find((item) => item.id === chapterId);
  const fallback = CHAPTER_MAP.find((item) => item.id === chapterId);
  const concepts =
    chapter?.concepts ??
    CONCEPTS.filter((concept) => concept.chapterIds?.includes(chapterId)).map((concept) => {
      const entry = progress.mastery?.[concept.id];
      return { id: concept.id, label: concept.label, correct: entry?.correct ?? 0, mastery: 'Learning' };
    });
  return (
    <>
      <h2>{chapter?.title ?? fallback?.title ?? 'Chapter'}</h2>
      <p className="achievements-copy">{chapter?.summary ?? fallback?.summary ?? ''}</p>
      {chapter ? (
        <p className="achievements-copy">
          {formatScore(chapter.score)} • I got {chapter.score.correct} of {chapter.score.attempted} right
        </p>
      ) : null}
      <h3>My concepts</h3>
      <div className="achievements-list">
        {concepts.map((concept) => (
          <button key={concept.id} type="button" className="achievements-row" onClick={() => onConcept(concept.id)}>
            <strong>{concept.label}</strong>
            <span>
              {concept.mastery} • {concept.correct} scored
            </span>
          </button>
        ))}
      </div>
      <QuestionList title="Questions I saved in this chapter" rows={questionsForChapter(progress, chapterId)} onOpen={onQuestion} />
    </>
  );
}

function ConceptView({
  progress,
  conceptId,
  onQuestion,
}: {
  progress: PlayerProgress;
  conceptId: string;
  onQuestion: (row: ReportQuestion) => void;
}) {
  const concept = CONCEPTS.find((item) => item.id === conceptId);
  const entry = progress.mastery?.[conceptId];
  return (
    <>
      <h2>{concept?.label ?? 'Concept'}</h2>
      <p className="achievements-copy">{entry ? `I scored ${entry.correct} answers for this concept.` : 'I have no scored answers for this concept yet.'}</p>
      <QuestionList title="Questions I saved for this concept" rows={questionsForConcept(progress, conceptId)} onOpen={onQuestion} />
    </>
  );
}

function SetList({
  sets,
  onOpen,
}: {
  sets: Array<{ id: string; title: string; mode: string; date: string; score: string; grade: string | null; right: number; wrong: number }>;
  onOpen: (setId: string) => void;
}) {
  if (sets.length === 0) return <p className="achievements-copy">I have no finished sets yet. I can finish a lab or question set to save the first one.</p>;
  return (
    <div className="achievements-list">
      {sets.map((set) => (
        <button key={set.id} type="button" className="achievements-row" onClick={() => onOpen(set.id)}>
          <strong>{set.title}</strong>
          <span>
            {set.mode} • {set.date} • {set.score}
            {set.grade ? ` • my grade ${set.grade}` : ''} • {set.right} right • {set.wrong} wrong
          </span>
        </button>
      ))}
    </div>
  );
}

function QuestionList({
  title,
  rows,
  onOpen,
}: {
  title: string;
  rows: ReportQuestion[];
  onOpen: (row: ReportQuestion) => void;
}) {
  return (
    <>
      <h3>{title}</h3>
      {rows.length === 0 ? (
        <p className="achievements-copy">I have no saved questions here yet.</p>
      ) : (
        <div className="achievements-list">
          {rows.map((row) => (
            <button key={`${row.setId}-${row.index}`} type="button" className={`achievements-row ${row.item.isCorrect ? 'right' : 'wrong'}`} onClick={() => onOpen(row)}>
              <strong>
                {row.item.isCorrect ? 'I got this right' : 'I got this wrong'} • {reviewQuestionText(row.item)}
              </strong>
              <span>
                My answer: {row.item.kidAnswer} • The right answer: {row.item.correctAnswer}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
