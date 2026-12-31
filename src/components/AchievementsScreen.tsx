import { useMemo, useState } from 'react';
import { CHAPTER_MAP, SUBJECT_META } from '../engine/curriculum';
import { CONCEPTS } from '../engine/mastery';
import {
  allReportQuestions,
  buildProgressReport,
  questionsForChapter,
  questionsForConcept,
  questionsForSubject,
  type ReportQuestion,
} from '../engine/progressReport';
import { formatScore } from '../engine/scoring';
import type { PlayerProgress, SubjectId } from '../types/game';

type AchievementsView =
  | { kind: 'overview' }
  | { kind: 'rank' }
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
}

export function AchievementsScreen({ progress, startAt, onClose }: AchievementsScreenProps) {
  const report = useMemo(() => buildProgressReport(progress), [progress]);
  const [view, setView] = useState<AchievementsView>(startAt ?? { kind: 'overview' });
  const [trail, setTrail] = useState<AchievementsView[]>([]);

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
  const question = view.kind === 'question' ? set?.items[view.index] : undefined;

  return (
    <div className="preference-screen achievements-overlay" role="dialog" aria-modal="true" aria-label="Achievements and progress">
      <div className="achievements-card">
        <div className="achievements-top">
          <button type="button" className="btn btn-sm" onClick={back}>
            {trail.length === 0 ? 'Close' : 'Back'}
          </button>
          <p className="preference-kicker">Achievements and progress</p>
        </div>

        {view.kind === 'overview' && (
          <>
            <h2>Your progress report</h2>
            <p className="achievements-copy">{report.rankCopy}</p>
            <div className="achievements-stats">
              <button type="button" className="achievements-stat" onClick={() => open({ kind: 'rank' })}>
                <strong>{report.rankName}</strong>
                <span>Rank • {report.questionCount} questions</span>
              </button>
              <div className="achievements-stat">
                <strong>{report.stars}</strong>
                <span>Stars</span>
              </div>
              <div className="achievements-stat">
                <strong>{report.streak}</strong>
                <span>Streak • best {report.bestStreak}</span>
              </div>
              <div className="achievements-stat">
                <strong>{report.fire}</strong>
                <span>Fire</span>
              </div>
              <div className="achievements-stat">
                <strong>{report.overall}</strong>
                <span>
                  {report.correct} right of {report.answered}
                </span>
              </div>
            </div>
            <p className="achievements-copy">
              {report.nextRankName
                ? `Next rank ${report.nextRankName} needs ${report.setsRequired} sets at average ${report.gradeNeeded}. Cleared ${report.setsCleared} of ${report.setsRequired}${report.averageGrade ? ` • current average ${report.averageGrade}` : ''}.`
                : 'You reached my top rank. I still keep every class, lab, chapter, and boss open.'}
            </p>
            <h3>Subjects</h3>
            <div className="achievements-list">
              {report.subjects.map((subject) => (
                <button key={subject.subject} type="button" className="achievements-row" onClick={() => open({ kind: 'subject', subject: subject.subject })}>
                  <strong>{subject.label}</strong>
                  <span>
                    {subject.scoreLabel} • {subject.score.correct} right of {subject.score.attempted}
                  </span>
                </button>
              ))}
            </div>
            <h3>Set history</h3>
            <button type="button" className="btn btn-sm" onClick={() => open({ kind: 'history' })}>
              Open finished sets
            </button>
            <QuestionList
              title="Recent questions"
              rows={allReportQuestions(progress).slice(0, 6)}
              onOpen={(row) => open({ kind: 'question', setId: row.setId, index: row.index })}
            />
          </>
        )}

        {view.kind === 'rank' && (
          <>
            <h2>{report.rankName}</h2>
            <p className="achievements-copy">{report.rankCopy}</p>
            <h3>Sets cleared at this rank</h3>
            {(progress.rankSetPercents ?? []).length === 0 ? (
              <p className="achievements-copy">No scored sets at this rank yet.</p>
            ) : (
              <ol className="achievements-plain">
                {(progress.rankSetPercents ?? []).map((percent, index) => (
                  <li key={`${percent}-${index}`}>Set {index + 1}: {Math.round(percent)}%</li>
                ))}
              </ol>
            )}
            <h3>Finished sets</h3>
            <SetList sets={report.sets} onOpen={(setId) => open({ kind: 'set', setId })} />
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
            <h2>Set history</h2>
            <p className="achievements-copy">Open a finished set, and I&apos;ll show every question, your answer, and the correct answer. This review does not change your score.</p>
            <SetList sets={report.sets} onOpen={(setId) => open({ kind: 'set', setId })} />
          </>
        )}

        {view.kind === 'set' && set && (
          <>
            <h2>{set.title}</h2>
            <p className="achievements-copy">
              {formatScore({ ...set.score, attempts: 1 })} • {set.items.filter((item) => item.isCorrect).length} right • {set.items.filter((item) => !item.isCorrect).length} wrong
            </p>
            <QuestionList
              title="Questions in this set"
              rows={set.items.map((item, index) => ({ setId: set.id, setTitle: set.title, finishedAt: set.finishedAt, mode: set.mode, item, index }))}
              onOpen={(row) => open({ kind: 'question', setId: row.setId, index: row.index })}
            />
          </>
        )}

        {view.kind === 'question' && question && set && (
          <>
            <h2>Question {view.index + 1}</h2>
            <p className="achievements-copy">
              {set.title} • {question.isCorrect ? 'Right' : 'Wrong'}
            </p>
            <article className={`end-set-item ${question.isCorrect ? 'right' : 'wrong'}`}>
              <p className="end-set-prompt">{question.prompt}</p>
              <p>
                <strong>Your answer:</strong> {question.kidAnswer}
              </p>
              <p>
                <strong>Correct answer:</strong> {question.correctAnswer}
              </p>
              {question.subject ? <p>Subject: {SUBJECT_META[question.subject].label}</p> : null}
              {question.chapterId ? <p>Chapter: {CHAPTER_MAP.find((chapter) => chapter.id === question.chapterId)?.title ?? question.chapterId}</p> : null}
            </article>
          </>
        )}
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
        {block?.scoreLabel ?? '0 pts'} • {block?.score.correct ?? 0} right of {block?.score.attempted ?? 0}
      </p>
      <h3>Chapters</h3>
      <div className="achievements-list">
        {(block?.chapters ?? []).map((chapter) => (
          <button key={chapter.id} type="button" className="achievements-row" onClick={() => onChapter(chapter.id)}>
            <strong>{chapter.title}</strong>
            <span>
              {formatScore(chapter.score)} • {chapter.score.correct} right of {chapter.score.attempted}
            </span>
          </button>
        ))}
      </div>
      <QuestionList title="Questions in this subject" rows={questionsForSubject(progress, subject)} onOpen={onQuestion} />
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
  const chapter = CHAPTER_MAP.find((item) => item.id === chapterId);
  const concepts = CONCEPTS.filter((concept) => concept.chapterIds?.includes(chapterId));
  return (
    <>
      <h2>{chapter?.title ?? 'Chapter'}</h2>
      <p className="achievements-copy">{chapter?.summary}</p>
      <h3>Concepts</h3>
      <div className="achievements-list">
        {concepts.map((concept) => {
          const entry = progress.mastery?.[concept.id];
          return (
            <button key={concept.id} type="button" className="achievements-row" onClick={() => onConcept(concept.id)}>
              <strong>{concept.label}</strong>
              <span>{entry ? `${entry.correct} scored` : 'Play to earn progress'}</span>
            </button>
          );
        })}
      </div>
      <QuestionList title="Questions in this chapter" rows={questionsForChapter(progress, chapterId)} onOpen={onQuestion} />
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
      <p className="achievements-copy">{entry ? `${entry.correct} scored answers` : 'No scored answers for this concept yet.'}</p>
      <QuestionList title="Questions for this concept" rows={questionsForConcept(progress, conceptId)} onOpen={onQuestion} />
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
  if (sets.length === 0) return <p className="achievements-copy">No finished sets yet. Complete a lab or question set to save the first one.</p>;
  return (
    <div className="achievements-list">
      {sets.map((set) => (
        <button key={set.id} type="button" className="achievements-row" onClick={() => onOpen(set.id)}>
          <strong>{set.title}</strong>
          <span>
            {set.mode} • {set.date} • {set.score}
            {set.grade ? ` • ${set.grade}` : ''} • {set.right} right • {set.wrong} wrong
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
  const list = rows;
  return (
    <>
      <h3>{title}</h3>
      {list.length === 0 ? (
        <p className="achievements-copy">No saved questions here yet.</p>
      ) : (
        <div className="achievements-list">
          {list.map((row) => (
            <button key={`${row.setId}-${row.index}`} type="button" className={`achievements-row ${row.item.isCorrect ? 'right' : 'wrong'}`} onClick={() => onOpen(row)}>
              <strong>
                {row.item.isCorrect ? 'Right' : 'Wrong'} • {row.item.prompt}
              </strong>
              <span>
                Your answer: {row.item.kidAnswer} • Correct: {row.item.correctAnswer}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
