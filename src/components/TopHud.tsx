import { Flame, Network, Save, Settings, Star, Trophy } from 'lucide-react';
import { ART } from '../assets/art';
import { sessionHudLabel } from '../engine/sessionLength';
import { getLevelFromXp } from '../engine/storage';
import type { GameModeId, PlayerProgress } from '../types/game';
import { StreakConstellationTrail } from './StreakCelebration';

interface TopHudProps {
  progress: PlayerProgress;
  onOpenSettings: (tab?: 'preferences' | 'settings') => void;
  onOpenPreferences: () => void;
  onOpenAchievements: () => void;
  onOpenKnowledgeGraph: () => void;
}

const MODE_TITLES: Record<GameModeId, string> = {
  lab: 'Lab Deck',
  sprint: 'Orbit Sprint',
  bridge: 'Star Bridge',
  revise: 'Revise',
  exam: 'Exam Prep',
};

export function TopHud({ progress, onOpenSettings, onOpenPreferences, onOpenAchievements, onOpenKnowledgeGraph }: TopHudProps) {
  const { level } = getLevelFromXp(progress.xp);
  const isGuest = !progress.onboarded || progress.playerName === 'Astro Explorer';

  return (
    <header className="top-hud">
      <div className="container hud-row">
        <button
          id="hud-brand-btn"
          type="button"
          className="brand-btn"
          onClick={onOpenPreferences}
          title="Open preferences"
        >
          <img src={ART.hero} alt="AstroBubby" className="brand-avatar" />
          <div>
            <div className="brand-title">AstroBubby • {MODE_TITLES[progress.mode]}</div>
            <div className="brand-sub">
              Class {progress.grade} • Level {level}
            </div>
            <div className="brand-rank" id="hud-rank">
              {sessionHudLabel(progress)}
            </div>
          </div>
        </button>

        <div className="hud-stats">
          <button id="hud-stars-btn" type="button" className="stat-chip accent" title="Stars and progress" aria-label="Open achievements from stars" onClick={onOpenAchievements}>
            <Star size={14} fill="currentColor" /> {progress.stars}
          </button>
          <button id="hud-streak-btn" type="button" className="stat-chip" title="Streak and progress" aria-label="Open achievements from streak" onClick={onOpenAchievements}>
            <Flame size={14} color="#ff4d4f" fill="#ff4d4f" /> {progress.streak}
          </button>
          <StreakConstellationTrail streak={progress.streak} />
          <button id="hud-fire-btn" type="button" className="stat-chip fire-chip" title="Fire and progress" aria-label="Open achievements from fire" onClick={onOpenAchievements}>
            <span className="fire-meter" aria-hidden="true">
              <span className="fire-meter-fill" style={{ width: `${Math.max(0, Math.min(100, progress.fire ?? 0))}%` }} />
            </span>
            {progress.fire ?? 0}
          </button>
          <button id="hud-score-btn" type="button" className="stat-chip" title="Score and progress" aria-label="Open achievements from score" onClick={onOpenAchievements}>
            <Trophy size={14} color="#0057ff" /> {progress.overallScore?.points ?? progress.overallScore?.correct ?? progress.totalCorrect}
          </button>
          <button
            id="hud-knowledge-btn"
            type="button"
            className="btn btn-sm"
            title="My knowledge graph"
            aria-label="Open my knowledge graph"
            onClick={onOpenKnowledgeGraph}
          >
            <Network size={15} />
            <span>Knowledge</span>
          </button>

          <button
            id="hud-save-account-btn"
            type="button"
            className="btn btn-sm btn-blue"
            onClick={() => onOpenSettings('settings')}
          >
            <Save size={14} />
            <span>{isGuest ? 'Save Progress' : progress.playerName}</span>
          </button>

          <button
            id="hud-settings-btn"
            type="button"
            className="btn btn-sm"
            onClick={() => onOpenSettings('settings')}
            aria-label="Open settings"
          >
            <Settings size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}
