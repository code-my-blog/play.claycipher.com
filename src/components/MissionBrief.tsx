import { ART } from '../assets/art';
import { useStoryOn } from '../engine/storyHooks';

interface MissionBriefProps {
  kicker: string;
  lines: string[];
  onStart: () => void;
}

export function MissionBrief({ kicker, lines, onStart }: MissionBriefProps) {
  const storyOn = useStoryOn();
  if (!storyOn) return null;

  return (
    <section className="mission-brief" aria-label="Mission before this set">
      <div className="mission-brief-hero">
        <img src={ART.hero} alt="AstroBubby" className="mission-brief-mascot" />
        <div>
          <p className="preference-kicker">My mission</p>
          <h2 className="mission-brief-title">{kicker}</h2>
          {lines.map((line) => (
            <p key={line} className="mission-brief-line">
              {line}
            </p>
          ))}
          <p className="mission-brief-line">Then I&apos;ll give you the questions.</p>
        </div>
      </div>
      <button type="button" className="btn btn-primary" onClick={onStart}>
        Start this set with me
      </button>
    </section>
  );
}
