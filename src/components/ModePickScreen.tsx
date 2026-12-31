import { BookOpen, Compass, FlaskConical, GraduationCap, Swords } from 'lucide-react';
import { ART } from '../assets/art';
import type { GameModeId } from '../types/game';

const MODES: { id: GameModeId; label: string; detail: string; icon: typeof FlaskConical }[] = [
  { id: 'lab', label: 'Lab Deck', detail: 'Hands-on puzzles for coins, forces, equations, and sentences', icon: FlaskConical },
  { id: 'sprint', label: 'Orbit Sprint', detail: 'A question set for a chapter or a mixed round', icon: Compass },
  { id: 'bridge', label: 'Star Bridge', detail: 'A harder question challenge against a boss', icon: Swords },
  { id: 'revise', label: 'Revise', detail: 'Practice one subject, chapter, or concept again', icon: BookOpen },
  { id: 'exam', label: 'Exam Prep', detail: 'A mixed set for an upcoming test', icon: GraduationCap },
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
            <p className="preference-kicker">Choose a way to play</p>
            <h1 id="mode-pick-title">Where do you want to start?</h1>
            <p className="preference-lead">
              Pick where you want to start. Then I&apos;ll keep the play screen quiet. Use Mode to switch how you play, and Theme to change how I look.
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
      </div>
    </div>
  );
}

