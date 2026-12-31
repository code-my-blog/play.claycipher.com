import { Download, ShieldCheck, Smartphone, Sparkles, Swords, Tablet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ART } from '../assets/art';
import { BOSS_ROSTER } from '../engine/curriculum';

interface LandingScreenProps {
  onContinue: () => void;
  onOpenPrivacy: () => void;
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function isStandaloneDisplay(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
}

export function LandingScreen({ onContinue, onOpenPrivacy }: LandingScreenProps) {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isStandaloneDisplay());

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  }

  return (
    <div className="landing-screen" role="dialog" aria-modal="true" aria-labelledby="landing-title">
      <div className="landing-card">
        <div className="landing-hero">
          <img src={ART.hero} alt="AstroBubby" className="landing-mascot" />
          <div>
            <p className="preference-kicker">ClayCipher Games</p>
            <h1 id="landing-title">AstroBubby</h1>
            <p className="preference-lead">
              I&apos;m AstroBubby. Play Math, Science, Physics, Chemistry, Biology, and English with me in Classes 1–12. Open any lab, orbit, or boss. I don&apos;t lock anything behind a purchase.
            </p>
          </div>
        </div>

        <div className="landing-actions">
          <button type="button" className="btn btn-primary preference-start" onClick={onContinue}>
            <Sparkles size={16} /> Start playing
          </button>
          <button type="button" className="btn" onClick={onOpenPrivacy}>
            Privacy &amp; kid safety
          </button>
        </div>

        <section className="landing-section">
          <h2>
            <Swords size={18} /> Who are the bosses?
          </h2>
          <p>
            Come to Star Bridge. Hit a shield with a correct answer. Miss, and the boss is still there. Try again. Both bosses stay open from the start, and neither sits behind a paywall.
          </p>
          <ul className="landing-list">
            {BOSS_ROSTER.map((boss) => (
              <li key={boss.id}>
                I&apos;m {boss.name}. I wait on {boss.sector}. Hit my shield with a correct answer. Miss, and I&apos;m still here. Try me again. {boss.taunt}
              </li>
            ))}
          </ul>
        </section>

        <section className="landing-section">
          <h2>
            <ShieldCheck size={18} /> Kid-safe rules
          </h2>
          <ul className="landing-list">
            <li>Play is free. There are no ads, gems, paid coins, or locked chapters.</li>
            <li>A Save Progress account is optional. Guests can play immediately.</li>
            <li>No real name is required. A nickname is enough if you choose to save.</li>
            <li>A parent email is optional and never required to play.</li>
            <li>Guest progress stays on this device unless you sign in to save it.</li>
            <li>I keep every class, lab, chapter, and boss open.</li>
            <li>You start at Spark with 5 questions in a set. I open Comet at an A+ average, Nebula and Galaxy at A++, and Cosmos at A+++. A+ is 90% to 94%, A++ is 95% to 97%, and A+++ is 98% to 100%. I still keep every class, lab, chapter, and boss open. Your scores keep adding up.</li>
          </ul>
          <p className="landing-note">
            Read the full{' '}
            <button type="button" className="landing-text-btn" onClick={onOpenPrivacy}>
              privacy page
            </button>{' '}
            for account deletion and parent support.
          </p>
        </section>

        <section className="landing-section">
          <h2>
            <Smartphone size={18} /> Play on a phone or tablet now
          </h2>
          <p>
            The website works in phone, iPad, and tablet browsers. Open <strong>play.claycipher.com</strong> and start playing. No download is required.
          </p>
          {installed ? (
            <p className="landing-note">This device is already using the home-screen app.</p>
          ) : (
            <>
              {installEvent && (
                <button type="button" className="btn btn-accent" onClick={() => void handleInstall()}>
                  <Download size={15} /> Add to Home Screen
                </button>
              )}
              <ul className="landing-list">
                <li>
                  <Tablet size={14} /> iPhone or iPad: open this page in Safari, tap Share, then Add to Home Screen.
                </li>
                <li>Android phone or tablet: open this page in Chrome, tap the menu, then Add to Home screen or Install app.</li>
              </ul>
            </>
          )}
        </section>

        <section className="landing-section">
          <h2>Phone apps</h2>
          <div className="landing-store-grid">
            <article className="landing-store-card">
              <strong>Google Play</strong>
              <p>Recommended for Android phones and tablets once a public listing exists.</p>
              <span>Not listed yet. There is no Play Store download link.</span>
            </article>
            <article className="landing-store-card">
              <strong>App Store</strong>
              <p>Recommended for iPhone and iPad once a public listing exists.</p>
              <span>Not listed yet. There is no App Store download link.</span>
            </article>
          </div>
          <p className="landing-note">
            Until those store pages are live, play in the browser or add AstroBubby to the home screen. Store submission still needs developer accounts.
          </p>
        </section>

        <p className="landing-disclaimer">
          AstroBubby is a practice game, not a school exam or official board paper. Scores stay on this device for guests. Parents can review the privacy page before a child creates an optional save account.
        </p>
      </div>
    </div>
  );
}
