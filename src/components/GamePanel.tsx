import { Flame, Star, Trophy } from 'lucide-react';
import { BOSS_ROSTER } from '../engine/curriculum';
import { rankGrowthCopy, rankProgress } from '../engine/ranks';
import { formatScore } from '../engine/scoring';
import { formatSetScore } from '../engine/setHistory';
import type { PlayerProgress } from '../types/game';

interface GamePanelProps {
  progress: PlayerProgress;
  onOpenSet: (setId: string) => void;
}

export function GamePanel({ progress, onOpenSet }: GamePanelProps) {
  const latest = progress.completedSets?.[0];
  const beaten = BOSS_ROSTER.filter((boss) => progress.defeatedBosses.includes(boss.id));
  const ranks = rankProgress(progress);

  return (
    <aside className="game-panel" aria-label="Game panel">
      <p className="preference-kicker">Game panel</p>
      <h2>Your play so far</h2>
      <section className="game-panel-rank" aria-label="Current rank">
        <h3>Rank</h3>
        <p>
          <strong>{ranks.current.name}</strong>
          <span> • {ranks.questionCount} questions in a set</span>
        </p>
        <p className="game-panel-note">
          {ranks.next && ranks.gradeNeeded
            ? `Next rank: ${ranks.next.name} • ${ranks.next.questionCount} questions • needs average ${ranks.gradeNeeded}`
            : 'Top rank reached'}
        </p>
        <p className="game-panel-note">{rankGrowthCopy(progress)}</p>
      </section>
      <div className="game-panel-stats">
        <div>
          <Trophy size={15} />
          <strong>{formatScore(progress.overallScore)}</strong>
          <span>Score</span>
        </div>
        <div>
          <Star size={15} />
          <strong>{progress.stars}</strong>
          <span>Stars</span>
        </div>
        <div>
          <Flame size={15} />
          <strong>{progress.streak}</strong>
          <span>Streak</span>
        </div>
      </div>

      <section>
        <h3>Bosses</h3>
        <p>Hit our shields with a correct answer. Miss, and we&apos;re still here. Try us again. We both stay open, with no paywall.</p>
        <ul className="game-panel-bosses">
          {BOSS_ROSTER.map((boss) => {
            const won = progress.defeatedBosses.includes(boss.id);
            return (
              <li key={boss.id} className={won ? 'beaten' : ''}>
                <strong>{boss.name}</strong>
                <span>{won ? 'You beat me' : 'Try me'}</span>
              </li>
            );
          })}
        </ul>
        <p className="game-panel-note">
          {beaten.length === 0 ? 'No bosses beaten yet.' : `${beaten.length} boss${beaten.length === 1 ? '' : 'es'} beaten.`}
        </p>
      </section>

      <section>
        <h3>Last finished set</h3>
        {latest ? (
          <>
            <p>
              <strong>{latest.title}</strong>
            </p>
            <p className="game-panel-note">{formatSetScore(latest.score)}</p>
            <button type="button" className="btn btn-sm" onClick={() => onOpenSet(latest.id)}>
              Open last set
            </button>
          </>
        ) : (
          <p className="game-panel-note">Finish a lab or question set, and I&apos;ll save it here.</p>
        )}
      </section>
    </aside>
  );
}

