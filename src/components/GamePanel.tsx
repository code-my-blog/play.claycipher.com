import { Flame, Star, Trophy } from 'lucide-react';
import { BOSS_ROSTER } from '../engine/curriculum';
import { GRADE_BAND_COPY, rankProgress } from '../engine/ranks';
import { currentPlaceCopy } from '../engine/story';
import { formatScore } from '../engine/scoring';
import { formatSetScore } from '../engine/setHistory';
import type { PlayerProgress } from '../types/game';

interface GamePanelProps {
  progress: PlayerProgress;
  onOpenSet: (setId: string) => void;
}

function kidRankCopy(progress: PlayerProgress): string {
  const ranks = rankProgress(progress);
  if (!ranks.next || !ranks.gradeNeeded) {
    return `I'm ${ranks.current.name}. I get ${ranks.questionCount} questions in a set. This is my top rank. Every class, lab, chapter, and boss stays open for me. My scores keep adding up.`;
  }
  const average = ranks.averageGrade
    ? ` My average at this rank is ${ranks.averageGrade}.`
    : ' I have not finished a set at this rank yet.';
  return `I'm ${ranks.current.name}. I get ${ranks.questionCount} questions in a set. Next I can climb to ${ranks.next.name}, with ${ranks.next.questionCount} questions. If I clear ${ranks.setsRequired} sets at ${ranks.current.name} with average grade ${ranks.gradeNeeded}, I rank up. ${GRADE_BAND_COPY} I've cleared ${ranks.setsCleared} of ${ranks.setsRequired}.${average} Every class, lab, chapter, and boss stays open for me. My scores keep adding up.`;
}

export function GamePanel({ progress, onOpenSet }: GamePanelProps) {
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
          <span> • I get {ranks.questionCount} questions in a set</span>
        </p>
        <p className="game-panel-note">
          {ranks.next && ranks.gradeNeeded
            ? `Next I climb to ${ranks.next.name} • ${ranks.next.questionCount} questions • I need average ${ranks.gradeNeeded}`
            : 'I reached my top rank'}
        </p>
        <p className="game-panel-note">{kidRankCopy(progress)}</p>
        <p className="game-panel-note">{currentPlaceCopy(progress.rankId)}</p>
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
          When I get a question right, I hit their shield. If I miss, I can try them again. Both bosses stay open.
          Nobody asks me to pay.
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
