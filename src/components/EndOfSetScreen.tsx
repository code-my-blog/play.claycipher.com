import type { ReactNode } from 'react';
import { CHAPTER_MAP, SUBJECT_META } from '../engine/curriculum';
import { CONCEPTS } from '../engine/mastery';
import { gradeFromPercent, setPercent } from '../engine/ranks';
import { formatScore, type ScoreBucket } from '../engine/scoring';
import { OPEN_PLAY_COPY, REVIEW_SCORE_COPY } from '../engine/progressReport';
import { formatSetDate, formatSetScore, MODE_LABELS } from '../engine/setHistory';
import { formatElapsed } from '../engine/setTimer';
import { scoreCardLine } from '../engine/story';
import { useStoryOn } from '../engine/storyHooks';
import type { CompletedSet } from '../types/game';
import { ReviewQuestion } from './ReviewQuestion';

interface EndOfSetScreenProps {
  set: CompletedSet;
  overallScore?: ScoreBucket;
  readOnly?: boolean;
  actions?: ReactNode;
  onClose?: () => void;
  showOpenPlay?: boolean;
}

export function EndOfSetScreen({ set, overallScore, readOnly = false, actions, onClose, showOpenPlay = true }: EndOfSetScreenProps) {
  const percent = setPercent(set.score);
  const storyOn = useStoryOn();
  return (
    <section className="end-set-screen" aria-label="Finished set review">
      <p className="preference-kicker">{readOnly ? 'My saved set' : 'I finished this set'}</p>
      <h2 className="end-set-title">{set.title}</h2>
      <p className="end-set-meta">
        {MODE_LABELS[set.mode]} • {formatSetDate(set.finishedAt)}
        {typeof set.elapsedSeconds === 'number' ? ` • I took ${formatElapsed(set.elapsedSeconds)}` : ' • I played this untimed'}
        {percent !== null ? ` • My grade ${gradeFromPercent(percent)}` : ''}
      </p>
      {readOnly ? <p className="end-set-note">{REVIEW_SCORE_COPY}</p> : null}
      {showOpenPlay ? <p className="end-set-note">{OPEN_PLAY_COPY}</p> : null}
      {storyOn ? (
        <div className="helper-line score-helper" data-helper="Tally">
          <span className="helper-avatar tally" aria-hidden="true">
            T
          </span>
          <p>{scoreCardLine(set)}</p>
        </div>
      ) : null}
      <div className="score-panel end-set-scores">
        <div>
          <strong>{formatSetScore(set.score)}</strong>
          <span>This set</span>
        </div>
        <div>
          <strong>{formatScore(overallScore)}</strong>
          <span>My total score</span>
        </div>
      </div>
      <ol className="end-set-list">
        {set.items.map((item, index) => (
          <li key={`${item.id}-${index}`} className={`end-set-item ${item.isCorrect ? 'right' : 'wrong'}`}>
            <div className="end-set-item-head">
              <strong>Question {index + 1}</strong>
              <span>{item.isCorrect ? 'I got this right' : 'I got this wrong'}</span>
            </div>
            <ReviewQuestion item={item} />
            <p>
              <strong>My answer:</strong> {item.kidAnswer}
            </p>
            <p>
              <strong>The right answer:</strong> {item.correctAnswer}
            </p>
            {item.subject ? <p>Subject: {SUBJECT_META[item.subject].label}</p> : null}
            {item.chapterId ? <p>Chapter: {CHAPTER_MAP.find((chapter) => chapter.id === item.chapterId)?.title ?? item.chapterId}</p> : null}
            {item.conceptIds?.length ? (
              <p>Concept: {item.conceptIds.map((id) => CONCEPTS.find((concept) => concept.id === id)?.label ?? id).join(', ')}</p>
            ) : null}
            {item.practiceOnly ? <p className="end-set-note">This was practice. I already scored this question, so it did not change my score again.</p> : null}
          </li>
        ))}
      </ol>
      <div className="end-set-actions">
        {actions}
        {onClose ? (
          <button type="button" className="btn" onClick={onClose}>
            Close my review
          </button>
        ) : null}
      </div>
    </section>
  );
}
