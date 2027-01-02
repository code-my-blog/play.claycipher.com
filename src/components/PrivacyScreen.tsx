import { Download, ShieldCheck, Smartphone, Swords, Tablet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BOSS_ROSTER } from '../engine/curriculum';
import {
  canOfferInstall,
  isHomeScreenApp,
  promptHomeScreenInstall,
  subscribeInstallPrompt,
} from '../engine/installPrompt';

interface PrivacyScreenProps {
  onClose: () => void;
}

export function PrivacyScreen({ onClose }: PrivacyScreenProps) {
  const [installReady, setInstallReady] = useState(() => canOfferInstall());
  const [installed, setInstalled] = useState(() => isHomeScreenApp());

  useEffect(() => {
    return subscribeInstallPrompt(() => {
      setInstallReady(canOfferInstall());
      setInstalled(isHomeScreenApp());
    });
  }, []);

  return (
    <div className="privacy-screen" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
      <article className="privacy-card">
        <p className="preference-kicker">Kid-safe • Zero ads • Zero in-app purchases</p>
        <h1 id="privacy-title">AstroBubby Privacy Policy &amp; Support</h1>
        <p>
          <strong>Effective Date:</strong> December 2026
        </p>

        <section className="landing-section">
          <h2>
            <Swords size={18} /> Meet the bosses
          </h2>
          <p>
            Come find me on Star Bridge. I&apos;ll introduce you to both guardians. Hit a shield with a correct answer. Miss, and the boss is still there. Try again.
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
            <li>You can play any class, lab, or boss. Nothing is locked.</li>
            <li>You start with me at Spark. A short set has 15 questions. Short sets stay between 15 and 20 questions as I rank up. You can also play 50 questions, 100 questions, or keep going until you tap Stop.</li>
          </ul>
        </section>

        <section className="landing-section">
          <h2>Rank path</h2>
          <p>
            To reach the next rank, finish 40 strong sets on 15 different days, and pass 4 tests. Many sets on one day still count as one day. Rank tests do not count toward the 40 practice sets. A passed test day also counts as a practice day.
          </p>
          <table className="privacy-rank-table">
            <caption>Score a strong set or a passed test needs</caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Strong set or test</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Spark</td>
                <td>A+ · 90% or better</td>
              </tr>
              <tr>
                <td>Comet</td>
                <td>A++ · 95% or better</td>
              </tr>
              <tr>
                <td>Nebula</td>
                <td>A++ · 95% or better</td>
              </tr>
              <tr>
                <td>Galaxy</td>
                <td>A+++ · 98% or better</td>
              </tr>
              <tr>
                <td>Cosmos</td>
                <td>Top rank</td>
              </tr>
            </tbody>
          </table>
          <p>A+ is 90% to 94%, A++ is 95% to 97%, and A+++ is 98% to 100%. Your scores keep adding up.</p>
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
              {installReady && (
                <button type="button" className="btn btn-accent" onClick={() => void promptHomeScreenInstall()}>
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

        <section className="landing-section">
          <h2>For parents</h2>
          <p>
            I&apos;m a practice game, not a school exam or an official paper. If you play as a guest, I keep scores on this device. Parents can read this page before a child makes an optional Save Progress account.
          </p>
        </section>

        <h2>1. Open Play Without Collecting Personal Data</h2>
        <p>
          I&apos;m AstroBubby, and I&apos;m here for students from elementary through high school (Classes 1–12). You can
          play every level, interactive lab, and boss battle right away as a guest. You don&apos;t need an account, an
          email address, or any personal information.
        </p>

        <h2>2. Optional “Save Progress” Accounts</h2>
        <p>
          You or a parent may optionally create a nickname-and-password account only to sync game progress (XP, stars,
          streaks, completed chapters, and theme preferences) across devices. I do not require real names, phone numbers,
          precise location, or contacts. Passwords are stored only as salted cryptographic hashes (scrypt).
        </p>

        <h2>3. No Behavioral Ads, No Trackers, No Paid Coins</h2>
        <p>
          I have no third-party advertising SDKs, no behavioral tracking, no unmoderated open chat, and no paid gems,
          coins, or loot boxes. We do not sell or share student data with third parties.
        </p>

        <h2>4. Child Privacy Compliance</h2>
        <p>
          We follow strict data-minimization standards aligned with COPPA, India’s Digital Personal Data Protection
          (DPDP) Act, Apple’s Kids Category guidelines, and Google Play’s Families Policy.
        </p>

        <h2>5. Account Deletion &amp; Parent Support</h2>
        <p>
          If you signed in, you can delete an optional AstroBubby Save Progress account from Settings → Delete Account.
          Deleting the cloud account does not erase guest progress stored on that device. You can also clear local guest
          progress from Settings → Reset Local. Parents or guardians may also contact support with the explorer username.
        </p>

        <button type="button" className="btn btn-primary" onClick={onClose}>
          Back to AstroBubby
        </button>
        <p>© 2026 Clay Cipher. AstroBubby.</p>
      </article>
    </div>
  );
}
