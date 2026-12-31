import { useMemo, useState } from 'react';
import { dayKey, itemsOnDay } from '../engine/calendarDay';
import { formatSetDate, formatSetScore, MODE_LABELS } from '../engine/setHistory';
import type { PlayerProgress } from '../types/game';
import { DayCalendar } from './DayCalendar';

interface FinishedSetsScreenProps {
  progress: PlayerProgress;
  onOpenSet: (setId: string) => void;
  onClose: () => void;
}

export function FinishedSetsScreen({ progress, onOpenSet, onClose }: FinishedSetsScreenProps) {
  const sets = progress.completedSets ?? [];
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const markedDays = useMemo(
    () => [...new Set((progress.completedSets ?? []).map((set) => dayKey(set.finishedAt)))],
    [progress.completedSets]
  );
  const visible = itemsOnDay(sets, (set) => set.finishedAt, selectedDay);

  return (
    <div className="preference-screen archive-screen" role="dialog" aria-modal="true" aria-label="My finished sets">
      <div className="archive-card">
        <div className="achievements-top">
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Back to play
          </button>
          <p className="preference-kicker">My finished sets</p>
        </div>
        <h1>Finished sets</h1>
        <p className="achievements-copy">
          I save each finished lab, orbit, boss fight, revision, or exam set with its date, score, and every answer. Opening a saved set is only a review, and it does not change my score.
        </p>
        <DayCalendar markedDays={markedDays} selectedDay={selectedDay} onSelectDay={setSelectedDay} />
        {visible.length === 0 ? (
          <p className="achievements-copy">
            {sets.length === 0
              ? "I haven't finished a set yet. Finish a lab or question set, and I'll save the first one."
              : 'I have no finished sets on that day.'}
          </p>
        ) : (
          <div className="archive-list">
            {visible.map((set) => (
              <div key={set.id} className="milestone-card">
                <div>
                  <div className="archive-item-title">{set.title}</div>
                  <div className="archive-item-meta">
                    {MODE_LABELS[set.mode]} • {formatSetDate(set.finishedAt)} • {formatSetScore(set.score)}
                  </div>
                </div>
                <button type="button" className="btn btn-sm" onClick={() => onOpenSet(set.id)}>
                  Open set
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
