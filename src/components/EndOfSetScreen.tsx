import type { ReactNode } from 'react';
import { formatScore, type ScoreBucket } from '../engine/scoring';
import { gradeFromPercent, setPercent } from '../engine/ranks';
import { formatSetDate, formatSetScore, MODE_LABELS } from '../engine/setHistory';
import { formatElapsed } from '../engine/setTimer';
import type { CompletedSet } from '../types/game';

interface EndOfSetScreenProps {
  set: CompletedSet;
  overallScore?: ScoreBucket;
  readOnly?: boolean;
  actions?: ReactNode;
  onClose?: () => void;
}

export function EndOfSetScreen({ set, overallScore, readOnly = false, actions, onClose }: EndOfSetScreenProps) {
  return (
    <section className="end-set-screen" aria-label="Finished set review">
      <p className="preference-kicker">{readOnly ? 'Saved set' : 'Set complete'}</p>
      <h2 className="end-set-title">{set.title}</h2>
      <p className="end-set-meta">
        {MODE_LABELS[set.mode]} • {formatSetDate(set.finishedAt)}
        {typeof set.elapsedSeconds === 'number' ? ` • Time ${formatElapsed(set.elapsedSeconds)}` : ' • Untimed'}
        {setPercent(set.score) !== null ? ` • Grade ${gradeFromPercent(setPercent(set.score) ?? 0)}` : ''}
      </p>
      {readOnly && (
        <p className="end-set-note">This is a saved review. Opening it does not change the cumulative score.</p>
      )}
      <div className="score-panel end-set-scores">
        <div>
          <strong>{formatSetScore(set.score)}</strong>
          <span>This set</span>
        </div>
        <div>
          <strong>{formatScore(overallScore)}</strong>
          <span>Cumulative total</span>
        </div>
      </div>
      <ol className="end-set-list">
        {set.items.map((item, index) => (
          <li key={`${item.id}-${index}`} className={`end-set-item ${item.isCorrect ? 'right' : 'wrong'}`}>
            <div className="end-set-item-head">
              <strong>Question {index + 1}</strong>
              <span>{item.isCorrect ? 'Right' : 'Wrong'}</span>
            </div>
            <p className="end-set-prompt">{item.prompt}</p>
            <p>
              <strong>Your answer:</strong> {item.kidAnswer}
            </p>
            <p>
              <strong>Correct answer:</strong> {item.correctAnswer}
            </p>
            {item.practiceOnly ? <p className="end-set-note">Practice only. This question was already scored.</p> : null}
          </li>
        ))}
      </ol>
      <div className="end-set-actions">
        {actions}
        {onClose ? (
          <button type="button" className="btn" onClick={onClose}>
            Close review
          </button>
        ) : null}
      </div>
    </section>
  );
}
