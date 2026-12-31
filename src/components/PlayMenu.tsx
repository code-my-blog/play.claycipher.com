import { BookOpen, Compass, FlaskConical, GraduationCap, Palette, Swords } from 'lucide-react';
import { useState } from 'react';
import type { GameModeId, ThemeId } from '../types/game';

const MODES: { id: GameModeId; label: string; icon: typeof FlaskConical }[] = [
  { id: 'lab', label: 'Lab Deck', icon: FlaskConical },
  { id: 'sprint', label: 'Orbit Sprint', icon: Compass },
  { id: 'bridge', label: 'Star Bridge', icon: Swords },
  { id: 'revise', label: 'Revise', icon: BookOpen },
  { id: 'exam', label: 'Exam Prep', icon: GraduationCap },
];

const THEMES: { id: ThemeId; label: string }[] = [
  { id: 'cosmic', label: 'Cosmic' },
  { id: 'toybox', label: 'Toybox' },
  { id: 'pixel', label: 'Pixel' },
];

interface PlayMenuProps {
  mode: GameModeId;
  theme: ThemeId;
  onMode: (mode: GameModeId) => void;
  onTheme: (theme: ThemeId) => void;
}

export function PlayMenu({ mode, theme, onMode, onTheme }: PlayMenuProps) {
  const [open, setOpen] = useState<'modes' | 'themes' | null>(null);
  const modeLabel = MODES.find((item) => item.id === mode)?.label ?? 'Modes';
  const themeLabel = THEMES.find((item) => item.id === theme)?.label ?? 'Themes';

  return (
    <section className="control-ribbon" aria-label="Mode and theme">
      <div className="play-toggle-row">
        <button
          id="mode-toggle-btn"
          type="button"
          className="btn"
          aria-expanded={open === 'modes'}
          aria-controls="mode-toggle-panel"
          aria-haspopup="dialog"
          onClick={() => setOpen((value) => (value === 'modes' ? null : 'modes'))}
        >
          Mode: {modeLabel}
        </button>
        <button
          id="theme-toggle-btn"
          type="button"
          className="btn"
          aria-expanded={open === 'themes'}
          aria-controls="theme-toggle-panel"
          aria-haspopup="dialog"
          onClick={() => setOpen((value) => (value === 'themes' ? null : 'themes'))}
        >
          <Palette size={16} />
          Theme: {themeLabel}
        </button>
      </div>
      {open === 'modes' && (
        <div id="mode-toggle-panel" className="play-menu-panel" role="dialog" aria-label="Choose a mode">
          <div className="play-menu-grid">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                id={`mode-choice-${id}`}
                type="button"
                className={`btn ${mode === id ? 'btn-active' : ''}`}
                onClick={() => {
                  onMode(id);
                  setOpen(null);
                }}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {open === 'themes' && (
        <div id="theme-toggle-panel" className="play-menu-panel" role="dialog" aria-label="Choose a theme">
          <div className="play-menu-grid">
            {THEMES.map((item) => (
              <button
                key={item.id}
                id={`theme-choice-${item.id}`}
                type="button"
                className={`btn btn-sm ${theme === item.id ? 'btn-blue' : ''}`}
                onClick={() => {
                  onTheme(item.id);
                  setOpen(null);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
