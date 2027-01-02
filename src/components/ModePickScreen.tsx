import { BookOpen, Compass, FlaskConical, GraduationCap, Swords } from 'lucide-react';
import { ART } from '../assets/art';
import type { GameModeId } from '../types/game';

const MODES: {
  id: GameModeId;
  label: string;
  detail: string;
  expect: string;
  icon: typeof FlaskConical;
}[] = [
  {
    id: 'lab',
    label: 'Lab Deck',
    detail: 'Hands-on puzzles with coins, forces, equations, and sentences.',
    expect: 'You tap, drag, or type at a lab station. A hint is there if you get stuck, then you answer a short check.',
    icon: FlaskConical,
  },
  {
    id: 'sprint',
    label: 'Orbit Sprint',
    detail: 'A question set for one chapter, or a mixed round.',
    expect: 'You pick an answer, see if it was right, and get your score at the end of the set.',
    icon: Compass,
  },
  {
    id: 'bridge',
    label: 'Star Bridge',
    detail: 'A harder question challenge against a boss.',
    expect: 'A right answer hits the shield. A miss leaves the boss there, so you can try again.',
    icon: Swords,
  },
  {
    id: 'revise',
    label: 'Revise',
    detail: 'Practice one subject, chapter, or concept again.',
    expect: 'You pick what to go over, then work through questions on that same idea.',
    icon: BookOpen,
  },
  {
    id: 'exam',
    label: 'Exam Prep',
    detail: 'A mixed set for a test that is coming up.',
    expect: 'You get questions from more than one chapter, so the round feels closer to a test.',
    icon: GraduationCap,
  },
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
              Read what each way of playing is like, then tap the one you want. You can switch later with Mode. You can play any class, lab, or boss. Nothing is locked.
            </p>
          </div>
        </div>
        <div className="mode-pick-grid">
          {MODES.map(({ id, label, detail, expect, icon: Icon }) => (
            <button key={id} id={`mode-pick-${id}`} type="button" className="lab-pick-card mode-pick-card" onClick={() => onPick(id)}>
              <span className="mode-pick-label">
                <Icon size={18} /> {label}
              </span>
              <span className="mode-pick-detail">{detail}</span>
              <span className="mode-pick-expect">{expect}</span>
            </button>
          ))}
        </div>
        <p className="app-copyright">© 2026 Clay Cipher. AstroBubby.</p>
      </div>
    </div>
  );
}
