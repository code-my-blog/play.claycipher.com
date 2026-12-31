import { Flame, Star, Trophy } from 'lucide-react';
import { BOSS_ROSTER } from '../engine/curriculum';
import { rankHowToCopy, rankProgress } from '../engine/ranks';
import { sessionLengthLabel, sessionRankCopy } from '../engine/sessionLength';
import { currentPlaceCopy } from '../engine/story';
import { formatScore } from '../engine/scoring';
import { formatSetScore } from '../engine/setHistory';
import type { PlayerProgress } from '../types/game';

interface GamePanelProps {
  progress: PlayerProgress;
  onOpenSet: (setId: string) => void;
  onStartRankTest?: () => void;
}

function kidRankCopy(progress: PlayerProgress): string {
  return sessionRankCopy(progress, 'panel');
}

export function GamePanel({ progress, onOpenSet, onStartRankTest }: GamePanelProps) {
  const latest = progress.completedSets?.[0];
  const beaten = BOSS_ROSTER.filter((boss) => progress.defeatedBosses.includes(boss.id));
  const ranks = rankProgress(progress);

  return (
    <aside className="game-panel" aria-label="My game panel">
      <p className="preference-kicker">My game panel</p>
      <h2>Look at my play so far</h2>
      <section className="game-panel-rank" aria-label="My current rank">
        <h3>My rank</h3>
        <p>
          <strong>{ranks.current.name}</strong>
          <span> • I get {sessionLengthLabel(progress)} in a set</span>
        </p>
        <p className="game-panel-note">
          {ranks.next && ranks.gradeNeeded
            ? `Next I climb to ${ranks.next.name} • ${ranks.next.questionCount} questions in a short set • ${rankHowToCopy(progress)}`
            : 'I reached my top rank'}
        </p>
        <p className="game-panel-note">{kidRankCopy(progress)}</p>
        <p className="game-panel-note">{currentPlaceCopy(progress.rankId)}</p>
        {ranks.next && onStartRankTest ? (
          <button type="button" className="btn btn-sm" onClick={onStartRankTest}>
            {ranks.testPending ? 'My rank test is ready' : 'Take a rank test'}
          </button>
        ) : null}
      </section>
      <div className="game-panel-stats">
        <div>
          <Trophy size={15} />
          <strong>{formatScore(progress.overallScore)}</strong>
          <span>My score</span>
        </div>
        <div>
          <Star size={15} />
          <strong>{progress.stars}</strong>
          <span>My stars</span>
        </div>
        <div>
          <Flame size={15} />
          <strong>{progress.streak}</strong>
          <span>My streak</span>
        </div>
      </div>
      <p className="game-panel-note">These totals keep adding up. A miss does not wipe them.</p>

      <section>
        <h3>Bosses</h3>
        <p>
          When I get a question right, I hit their shield. If I miss, I can try them again. Nobody asks me to pay.
        </p>
        <ul className="game-panel-bosses">
          {BOSS_ROSTER.map((boss) => {
            const won = progress.defeatedBosses.includes(boss.id);
            return (
              <li key={boss.id} className={won ? 'beaten' : ''}>
                <strong>{boss.name}</strong>
                <span>{won ? 'I beat this boss' : 'I can try this boss'}</span>
              </li>
            );
          })}
        </ul>
        <p className="game-panel-note">
          {beaten.length === 0
            ? "I haven't beaten a boss yet."
            : `I beat ${beaten.length} boss${beaten.length === 1 ? '' : 'es'}.`}
        </p>
      </section>

      <section>
        <h3>My last finished set</h3>
        {latest ? (
          <>
            <p>
              <strong>{latest.title}</strong>
            </p>
            <p className="game-panel-note">{formatSetScore(latest.score)}</p>
            <button type="button" className="btn btn-sm" onClick={() => onOpenSet(latest.id)}>
              Show my last set
            </button>
          </>
        ) : (
          <p className="game-panel-note">When I finish a lab or a question set, I can look at it here.</p>
        )}
      </section>
    </aside>
  );
}
