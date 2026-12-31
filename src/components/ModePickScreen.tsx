import { BookOpen, Compass, FlaskConical, GraduationCap, Swords } from 'lucide-react';
import { ART } from '../assets/art';
import type { GameModeId } from '../types/game';

const MODES: { id: GameModeId; label: string; detail: string; icon: typeof FlaskConical }[] = [
  { id: 'lab', label: 'Lab Deck', detail: 'Come play hands-on puzzles with coins, forces, equations, and sentences', icon: FlaskConical },
  { id: 'sprint', label: 'Orbit Sprint', detail: "I'll give you a question set for one chapter or a mixed round", icon: Compass },
  { id: 'bridge', label: 'Star Bridge', detail: 'Take a harder question challenge against a boss with me', icon: Swords },
  { id: 'revise', label: 'Revise', detail: "We'll practice one subject, chapter, or concept again", icon: BookOpen },
  { id: 'exam', label: 'Exam Prep', detail: "I'll mix a set for a test that's coming up", icon: GraduationCap },
];

interface ModePickScreenProps {
  onPick: (mode: GameModeId) => void;
}

export function ModePickScreen({ onPick }: ModePickScreenProps) {
  return (
    <div className="preference-screen" role="dialog" aria-modal="true" aria-labelledby="mode-pick-title">
      <div className="preference-card">
        <div className="preference-hero">
          <img src={ART.hero} alt="" className="preference-mascot" />
          <div>
            <p className="preference-kicker">Pick a way to play with me</p>
            <h1 id="mode-pick-title">Where do you want to start?</h1>
            <p className="preference-lead">
              Pick where you want to start, and I&apos;ll keep the play screen quiet. Use Mode to switch how we play, and Theme to change how I look. You can play any class, lab, or boss. Nothing is locked.
            </p>
          </div>
        </div>
        <div className="mode-pick-grid">
          {MODES.map(({ id, label, detail, icon: Icon }) => (
            <button key={id} id={`mode-pick-${id}`} type="button" className="lab-pick-card" onClick={() => onPick(id)}>
              <span className="mode-pick-label">
                <Icon size={18} /> {label}
              </span>
              <span className="mode-pick-detail">{detail}</span>
            </button>
          ))}
        </div>
        <p className="app-copyright">© 2026 Clay Cipher. AstroBubby.</p>
      </div>
    </div>
  );
}

