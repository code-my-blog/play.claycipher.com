import { useMemo, useState } from 'react';
import { dayKey, itemsOnDay } from '../engine/calendarDay';
import type { PlayerProgress } from '../types/game';
import { DayCalendar } from './DayCalendar';

interface MilestonesScreenProps {
  progress: PlayerProgress;
  onRestoreMilestone: (milestoneId: string) => void;
  onClose: () => void;
}

export function MilestonesScreen({ progress, onRestoreMilestone, onClose }: MilestonesScreenProps) {
  const milestones = progress.milestones ?? [];
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [pendingMilestoneId, setPendingMilestoneId] = useState<string | null>(null);
  const markedDays = useMemo(
    () => [...new Set((progress.milestones ?? []).map((milestone) => dayKey(milestone.savedAt)))],
    [progress.milestones]
  );
  const visible = itemsOnDay(milestones, (milestone) => milestone.savedAt, selectedDay);

  return (
    <div className="preference-screen archive-screen" role="dialog" aria-modal="true" aria-label="My saved milestones">
      <div className="archive-card">
        <div className="achievements-top">
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Back to play
          </button>
          <p className="preference-kicker">My saved milestones</p>
        </div>
        <h1>Saved milestones</h1>
        <p className="achievements-copy">
          I save a milestone when I set or change preferences, finish a game or revision round, or reach Streak master on a topic. If I restore one, I put preferences and play progress back to that saved point.
        </p>
        <DayCalendar markedDays={markedDays} selectedDay={selectedDay} onSelectDay={setSelectedDay} />
        {visible.length === 0 ? (
          <p className="achievements-copy">
            {milestones.length === 0
              ? 'I have no milestones yet. Play with me or save preferences, and I will make the first one.'
              : 'I have no milestones on that day.'}
          </p>
        ) : (
          <div className="archive-list">
            {visible.map((milestone) => (
              <div key={milestone.id} className="milestone-card">
                <div>
                  <div className="archive-item-title">{milestone.label}</div>
                  <div className="archive-item-meta">
                    {new Date(milestone.savedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                  </div>
                </div>
                {pendingMilestoneId === milestone.id ? (
                  <div className="archive-restore-actions">
                    <button type="button" className="btn btn-sm btn-coral" onClick={() => onRestoreMilestone(milestone.id)}>
                      Yes, restore
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => setPendingMilestoneId(null)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn btn-sm" onClick={() => setPendingMilestoneId(milestone.id)}>
                    Restore
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {pendingMilestoneId ? (
          <p className="archive-restore-note">Restore this milestone? I will put preferences and play progress back to that saved point.</p>
        ) : null}
      </div>
    </div>
  );
}
