import { Flame, Save, Settings, Star, Trophy } from 'lucide-react';
import { ART } from '../assets/art';
import { rankHudLabel } from '../engine/ranks';
import { getLevelFromXp } from '../engine/storage';
import type { GameModeId, PlayerProgress } from '../types/game';

interface TopHudProps {
  progress: PlayerProgress;
  onOpenSettings: (tab?: 'profile' | 'class' | 'stats') => void;
}

const MODE_TITLES: Record<GameModeId, string> = {
  lab: 'Lab Deck',
  sprint: 'Orbit Sprint',
  bridge: 'Star Bridge',
  revise: 'Revise',
  exam: 'Exam Prep',
};

export function TopHud({ progress, onOpenSettings }: TopHudProps) {
  const { level } = getLevelFromXp(progress.xp);
  const isGuest = !progress.onboarded || progress.playerName === 'Astro Explorer';

  return (
    <header className="top-hud">
      <div className="container hud-row">
        <button
          id="hud-brand-btn"
          type="button"
          className="brand-btn"
          onClick={() => onOpenSettings('class')}
          title="Change Class or Settings"
        >
          <img src={ART.hero} alt="AstroBubby" className="brand-avatar" />
          <div>
            <div className="brand-title">AstroBubby • {MODE_TITLES[progress.mode]}</div>
            <div className="brand-sub">
              Class {progress.grade} • Level {level}
            </div>
            <div className="brand-rank" id="hud-rank">
              {rankHudLabel(progress)}
            </div>
          </div>
        </button>

        <div className="hud-stats">
          <span className="stat-chip accent" title="Stars earned">
            <Star size={14} fill="currentColor" /> {progress.stars}
          </span>
          <span className="stat-chip" title="Current streak">
            <Flame size={14} color="#ff4d4f" fill="#ff4d4f" /> {progress.streak}
          </span>
          <span className="stat-chip fire-chip" title="Fire meter">
            <span className="fire-meter" aria-hidden="true">
              <span className="fire-meter-fill" style={{ width: `${Math.max(0, Math.min(100, progress.fire ?? 0))}%` }} />
            </span>
            {progress.fire ?? 0}
          </span>
          <button type="button" className="stat-chip" title="Overall score" onClick={() => onOpenSettings('stats')}>
            <Trophy size={14} color="#0057ff" /> {progress.overallScore?.points ?? progress.overallScore?.correct ?? progress.totalCorrect}
          </button>

          <button
            id="hud-save-account-btn"
            type="button"
            className="btn btn-sm btn-blue"
            onClick={() => onOpenSettings('profile')}
          >
            <Save size={14} />
            <span>{isGuest ? 'Save Progress' : progress.playerName}</span>
          </button>

          <button
            id="hud-settings-btn"
            type="button"
            className="btn btn-sm"
            onClick={() => onOpenSettings('class')}
            aria-label="Open settings and class selector"
          >
            <Settings size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}
