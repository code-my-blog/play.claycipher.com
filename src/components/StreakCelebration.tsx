import { useEffect } from 'react';
import {
  CONSTELLATION_POINTS,
  STREAK_CELEBRATION_LENGTH,
  constellationLitCount,
} from '../engine/streakCelebration';

export interface StreakCelebrationBurst {
  id: number;
  streak: number;
  rankName: string;
  quiet: boolean;
}

interface StreakCelebrationProps {
  burst: StreakCelebrationBurst | null;
  streak: number;
  onDone: () => void;
}

interface OverlaySpot {
  rank: { x: number; y: number };
  score: { x: number; y: number };
}

function readSpot(): OverlaySpot {
  const rank = document.getElementById('hud-rank')?.getBoundingClientRect();
  const score = document.getElementById('hud-score-btn')?.getBoundingClientRect();
  return {
    rank: {
      x: rank ? rank.left + rank.width / 2 : 120,
      y: rank ? rank.top + rank.height / 2 : 52,
    },
    score: {
      x: score ? score.left + score.width / 2 : window.innerWidth - 80,
      y: score ? score.top + score.height / 2 : 36,
    },
  };
}

export function StreakConstellationTrail({ streak }: { streak: number }) {
  const lit = constellationLitCount(streak);
  if (lit === 0) return null;
  const complete = lit === STREAK_CELEBRATION_LENGTH;
  return (
    <div
      className={`streak-constellation-trail ${complete ? 'is-complete' : ''}`}
      data-constellation-lit={lit}
      aria-hidden="true"
    >
      {Array.from({ length: STREAK_CELEBRATION_LENGTH }, (_, index) => (
        <span key={index} className={`streak-constellation-pip ${index < lit ? 'is-lit' : ''}`} />
      ))}
    </div>
  );
}

export function StreakCelebration({ burst, streak, onDone }: StreakCelebrationProps) {
  const spot: OverlaySpot =
    burst && typeof window !== 'undefined' ? readSpot() : { rank: { x: 120, y: 52 }, score: { x: 280, y: 36 } };

  useEffect(() => {
    if (!burst) return;
    const rank = document.getElementById('hud-rank');
    rank?.classList.add('is-rank-burst');
    const timer = window.setTimeout(onDone, 2600);
    return () => {
      window.clearTimeout(timer);
      rank?.classList.remove('is-rank-burst');
    };
  }, [burst, onDone]);

  const lit = constellationLitCount(burst?.streak ?? streak);
  const showBurst = Boolean(burst);

  return (
    <div
      className={`streak-celebration ${showBurst ? 'is-active' : ''} ${burst?.quiet ? 'is-quiet' : ''}`}
      data-streak-celebration={showBurst ? 'active' : 'idle'}
      data-quiet={burst?.quiet ? 'true' : 'false'}
      data-celebration-streak={burst?.streak ?? ''}
      aria-hidden="true"
    >
      {showBurst && burst && (
        <>
          <div className="streak-comet" data-celebration="comet">
            <span className="streak-comet-count">{burst.streak}</span>
            <span className="streak-comet-label">in a row</span>
            <span className="streak-comet-trail">
              {Array.from({ length: 7 }, (_, index) => (
                <span key={index} className="streak-comet-star" style={{ animationDelay: `${index * 70}ms` }} />
              ))}
            </span>
          </div>

          <div
            className="streak-rank-burst"
            data-celebration="rank"
            style={{ left: spot.rank.x, top: spot.rank.y }}
          >
            <span className="streak-rank-burst-name">{burst.rankName}</span>
            <span className="streak-rank-ring" />
            <span className="streak-rank-ring streak-rank-ring-late" />
          </div>

          <svg
            className="streak-constellation-shape"
            data-celebration="constellation"
            viewBox="0 0 196 80"
            role="presentation"
          >
            {CONSTELLATION_POINTS.slice(0, -1).map((point, index) => {
              const next = CONSTELLATION_POINTS[index + 1];
              const drawn = lit === STREAK_CELEBRATION_LENGTH;
              return (
                <line
                  key={`line-${index}`}
                  className={`streak-constellation-line ${drawn ? 'is-drawn' : ''}`}
                  x1={point[0]}
                  y1={point[1]}
                  x2={next[0]}
                  y2={next[1]}
                  style={{ animationDelay: `${180 + index * 70}ms` }}
                />
              );
            })}
            {CONSTELLATION_POINTS.map((point, index) => (
              <circle
                key={`star-${index}`}
                className={`streak-constellation-star ${index < lit ? 'is-lit' : ''}`}
                cx={point[0]}
                cy={point[1]}
                r={index < lit ? 4.2 : 2.4}
                style={{ animationDelay: `${index * 80}ms` }}
              />
            ))}
          </svg>

          <div
            className="streak-launch"
            data-celebration="launch"
            style={{ left: spot.score.x, top: spot.score.y }}
          >
            <span className="streak-launch-rocket" aria-hidden="true">
              <svg viewBox="0 0 32 48" width="28" height="42">
                <path d="M16 2 L28 28 L16 23 L4 28 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                <circle cx="16" cy="16" r="3.2" fill="#38bdf8" />
                <path d="M11 30 L16 46 L21 30 Z" fill="#fb7185" />
              </svg>
            </span>
            <span className="streak-launch-flame" />
          </div>
        </>
      )}
    </div>
  );
}
