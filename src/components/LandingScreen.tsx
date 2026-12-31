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
              I&apos;m AstroBubby. Come play Math, Science, Physics, Chemistry, Biology, and English with me in Classes 1–12. Open any lab, orbit, or boss you like. I don&apos;t lock anything behind a purchase.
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
            <Swords size={18} /> Meet the bosses
          </h2>
          <p>
            Come find me on Star Bridge. I&apos;ll introduce you to both guardians. Hit a shield with a correct answer. Miss, and the boss is still there. Try again. Both stay open from the start, and neither sits behind a paywall.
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
            <li>I keep play free. No ads, no gems, no paid coins, and no locked chapters.</li>
            <li>You can jump in as a guest right away. Save Progress is optional.</li>
            <li>I don&apos;t need your real name. A nickname is enough if you want to save.</li>
            <li>A parent email is optional. You never need one to play.</li>
            <li>If you play as a guest, I keep your progress on this device unless you sign in to save it.</li>
            <li>I keep every class, lab, chapter, and boss open.</li>
            <li>You start with me at Spark, with 15 questions in a short set. Short sets stay between 15 and 20 questions as I rank up. I can also play 50 questions, 100 questions, or keep going until you tap Stop. I move you to Comet at an A+ average, Nebula and Galaxy at A++, and Cosmos at A+++. A+ is 90% to 94%, A++ is 95% to 97%, and A+++ is 98% to 100%. Every class, lab, chapter, and boss stays open. Your scores keep adding up.</li>
          </ul>
          <p className="landing-note">
            Want the full details? Open the{' '}
            <button type="button" className="landing-text-btn" onClick={onOpenPrivacy}>
              privacy page
            </button>{' '}
            for account deletion and parent support.
          </p>
        </section>

        <section className="landing-section">
          <h2>
            <Smartphone size={18} /> Play with me on a phone or tablet
          </h2>
          <p>
            I work in phone, iPad, and tablet browsers. Open <strong>play.claycipher.com</strong> and start playing. You don&apos;t need a download.
          </p>
          {installed ? (
            <p className="landing-note">You already have me on this home screen.</p>
          ) : (
            <>
              {installEvent && (
                <button type="button" className="btn btn-accent" onClick={() => void handleInstall()}>
                  <Download size={15} /> Add to Home Screen
                </button>
              )}
              <ul className="landing-list">
                <li>
                  <Tablet size={14} /> On iPhone or iPad, open me in Safari, tap Share, then Add to Home Screen.
                </li>
                <li>On an Android phone or tablet, open me in Chrome, tap the menu, then Add to Home screen or Install app.</li>
              </ul>
            </>
          )}
        </section>

        <section className="landing-section">
          <h2>Phone apps</h2>
          <div className="landing-store-grid">
            <article className="landing-store-card">
              <strong>Google Play</strong>
              <p>I&apos;ll recommend this for Android phones and tablets once a public listing exists.</p>
              <span>I&apos;m not listed yet, so there is no Play Store download link.</span>
            </article>
            <article className="landing-store-card">
              <strong>App Store</strong>
              <p>I&apos;ll recommend this for iPhone and iPad once a public listing exists.</p>
              <span>I&apos;m not listed yet, so there is no App Store download link.</span>
            </article>
          </div>
          <p className="landing-note">
            Until those store pages are live, play me in the browser or add me to the home screen. Store submission still needs developer accounts.
          </p>
        </section>

        <p className="landing-disclaimer">
          I&apos;m a practice game, not a school exam or an official paper. If you play as a guest, I keep scores on this device. Parents can read the privacy page before you make an optional Save Progress account.
        </p>
        <p className="landing-disclaimer">© 2026 Clay Cipher. AstroBubby.</p>
      </div>
    </div>
  );
}
