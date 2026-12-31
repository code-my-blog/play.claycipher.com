interface PrivacyScreenProps {
  onClose: () => void;
}

export function PrivacyScreen({ onClose }: PrivacyScreenProps) {
  return (
    <div className="privacy-screen" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
      <article className="privacy-card">
        <p className="preference-kicker">Kid-safe • Zero ads • Zero in-app purchases</p>
        <h1 id="privacy-title">AstroBubby Privacy Policy &amp; Support</h1>
        <p>
          <strong>Effective Date:</strong> December 2026
        </p>

        <h2>1. Open Play Without Collecting Personal Data</h2>
        <p>
          AstroBubby is designed for students from elementary through high school (Classes 1–12). Anyone can play every
          level, interactive lab, and boss battle immediately as a guest without creating an account, entering an email
          address, or sharing any personal information.
        </p>

        <h2>2. Optional “Save Progress” Accounts</h2>
        <p>
          Players or parents may optionally create a nickname-and-password account solely to sync game progress (XP,
          stars, streaks, completed chapters, and theme preferences) across devices. We do not require real names, phone
          numbers, precise location, or contacts. Passwords are stored only as salted cryptographic hashes (scrypt).
        </p>

        <h2>3. No Behavioral Ads, No Trackers, No Paid Coins</h2>
        <p>
          AstroBubby contains no third-party advertising SDKs, no behavioral tracking, no unmoderated open chat, and no
          paid gems, coins, or loot boxes. We do not sell or share student data with third parties.
        </p>

        <h2>4. Child Privacy Compliance</h2>
        <p>
          We follow strict data-minimization standards aligned with COPPA, India’s Digital Personal Data Protection
          (DPDP) Act, Apple’s Kids Category guidelines, and Google Play’s Families Policy.
        </p>

        <h2>5. Account Deletion &amp; Parent Support</h2>
        <p>
          Signed-in players can delete an optional AstroBubby Save Progress account from Settings → Account &amp; Save
          State → Delete Account. Deleting the cloud account does not erase guest progress stored on that device. Local
          guest progress can also be cleared from Settings → Progress → Reset Local. Parents or guardians may also
          contact support with the explorer username.
        </p>

        <button type="button" className="btn btn-primary" onClick={onClose}>
          Back to AstroBubby
        </button>
      </article>
    </div>
  );
}
