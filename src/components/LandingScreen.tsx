import { ART } from '../assets/art';

interface LandingScreenProps {
  onContinue: () => void;
  onOpenPrivacy: () => void;
}

export function LandingScreen({ onContinue, onOpenPrivacy }: LandingScreenProps) {
  return (
    <div className="landing-screen landing-quiet" role="dialog" aria-modal="true" aria-labelledby="landing-title">
      <div className="landing-card">
        <img src={ART.hero} alt="AstroBubby" className="landing-mascot" />
        <p className="preference-kicker">ClayCipher Games</p>
        <h1 id="landing-title">AstroBubby</h1>
        <p className="landing-lead">Come play Math, Science, and English with me.</p>
        <p className="landing-lead">Guest play starts right away.</p>
        <p className="landing-open">You can play any class, lab, or boss. Nothing is locked.</p>
        <p className="landing-spark">You start at Spark</p>
        <div className="landing-actions">
          <button type="button" className="btn btn-primary preference-start" onClick={onContinue}>
            Start playing
          </button>
          <button type="button" className="btn" onClick={onOpenPrivacy}>
            Privacy &amp; kid safety
          </button>
        </div>
        <p className="landing-note">Bosses, the rank path, phone install, and parent notes live behind Privacy.</p>
        <p className="landing-disclaimer">© 2026 Clay Cipher. AstroBubby.</p>
      </div>
    </div>
  );
}
