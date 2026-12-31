import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ART } from '../assets/art';
import { getSubjectsForGrade, SUBJECT_META } from '../engine/curriculum';
import { DEFAULT_PROMOTION_BAR, normalizePromotionBar } from '../engine/promotion';
import { SESSION_LENGTH_OPTIONS, normalizeSessionLength } from '../engine/sessionLength';
import type { DifficultyId, Grade, PlayerProgress, SessionLengthId, SubjectId } from '../types/game';
import { PromotionBarPicker } from './PromotionBarPicker';

interface PreferenceScreenProps {
  progress: PlayerProgress;
  onSave: (patch: Partial<PlayerProgress>) => void;
}

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DIFFICULTIES: { id: DifficultyId; label: string; detail: string }[] = [
  { id: 1, label: 'Easy', detail: "I'll start you with gentle warm-ups" },
  { id: 2, label: 'Medium', detail: "I'll mix in questions that ask for a bit more thinking" },
  { id: 3, label: 'Challenge', detail: "I'll start you with harder questions" },
];

export function PreferenceScreen({ progress, onSave }: PreferenceScreenProps) {
  const [grade, setGrade] = useState<Grade>(progress.grade);
  const [difficulty, setDifficulty] = useState<DifficultyId>(progress.difficulty);
  const [negativeMarking, setNegativeMarking] = useState(Boolean(progress.negativeMarking));
  const [timedSets, setTimedSets] = useState(Boolean(progress.timedSets));
  const [promotionBarPercent, setPromotionBarPercent] = useState(
    normalizePromotionBar(progress.promotionBarPercent ?? DEFAULT_PROMOTION_BAR)
  );
  const [sessionLength, setSessionLength] = useState<SessionLengthId>(normalizeSessionLength(progress.sessionLength));
  const [focusSubjects, setFocusSubjects] = useState<SubjectId[]>(
    progress.focusSubjects.length > 0 ? progress.focusSubjects : getSubjectsForGrade(progress.grade)
  );

  const availableSubjects = useMemo(() => getSubjectsForGrade(grade), [grade]);

  function toggleSubject(subject: SubjectId) {
    setFocusSubjects((current) => {
      if (current.includes(subject)) {
        const next = current.filter((item) => item !== subject);
        return next.length > 0 ? next : current;
      }
      return [...current, subject];
    });
  }

  function handleGrade(next: Grade) {
    setGrade(next);
    const allowed = getSubjectsForGrade(next);
    setFocusSubjects((current) => {
      const kept = current.filter((subject) => allowed.includes(subject));
      return kept.length > 0 ? kept : allowed;
    });
  }

  function handleStart() {
    onSave({
      grade,
      difficulty,
      focusSubjects,
      negativeMarking,
      timedSets,
      promotionBarPercent,
      sessionLength,
      adaptiveLevels: {},
      preferencesSet: true,
      preferencesCleared: false,
      onboarded: true,
    });
  }

  return (
    <div className="preference-screen" role="dialog" aria-modal="true" aria-labelledby="preference-title">
      <div className="preference-card">
        <div className="preference-hero">
          <img src={ART.hero} alt="" className="preference-mascot" />
          <div>
            <p className="preference-kicker">Hey, I&apos;m AstroBubby</p>
            <h1 id="preference-title">How do you want to play with me?</h1>
            <p className="preference-lead">
              Pick what you want to see first, and I&apos;ll start with those questions. Every class, lab, and boss still stays open.
            </p>
          </div>
        </div>

        <section className="preference-block">
          <h2>Subjects I should start with</h2>
          <div className="preference-chip-row">
            {availableSubjects.map((subject) => (
              <button
                key={subject}
                type="button"
                className={`subject-chip ${focusSubjects.includes(subject) ? 'active' : ''}`}
                onClick={() => toggleSubject(subject)}
              >
                {SUBJECT_META[subject].label}
              </button>
            ))}
          </div>
        </section>

        <section className="preference-block">
          <h2>Class</h2>
          <div className="grade-grid">
            {GRADES.map((item) => (
              <button
                key={item}
                type="button"
                className={`grade-btn ${grade === item ? 'active' : ''}`}
                onClick={() => handleGrade(item)}
              >
                Class {item}
              </button>
            ))}
          </div>
        </section>

        <section className="preference-block">
          <h2>How long should a set be?</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            A short set is 15 to 20 questions. I can also play 50, 100, or keep going until I tap Stop. You can change this later in preferences.
          </p>
          <div className="preference-chip-row">
            {SESSION_LENGTH_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`subject-chip ${sessionLength === item.id ? 'active' : ''}`}
                onClick={() => setSessionLength(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <section className="preference-block">
          <h2>Starting difficulty</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            This is only where we start. After each answer, I make the next question for that subject or concept harder or easier.
          </p>
          <div className="difficulty-grid">
            {DIFFICULTIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`lab-pick-card ${difficulty === item.id ? 'active' : ''}`}
                onClick={() => setDifficulty(item.id)}
              >
                <div style={{ fontWeight: 800 }}>{item.label}</div>
                <div style={{ fontSize: '13px', opacity: 0.85, marginTop: 4 }}>{item.detail}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="preference-block">
          <h2>Negative marking</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            I leave this off unless you turn it on. If you turn it on, a wrong scored answer takes 1 point away. Classes, labs, chapters, and bosses stay open either way.
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={negativeMarking}
            aria-label="Negative marking"
            onClick={() => setNegativeMarking((current) => !current)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 12px',
              borderRadius: 999,
              border: '2px solid var(--border-ink)',
              background: negativeMarking ? 'var(--btn-accent-bg)' : 'var(--bg-subtle)',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 42,
                height: 24,
                borderRadius: 999,
                border: '2px solid var(--border-ink)',
                background: negativeMarking ? '#16a34a' : '#cbd5e1',
                position: 'relative',
                display: 'inline-block',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 1,
                  left: negativeMarking ? 19 : 1,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#fff',
                  border: '1.5px solid var(--border-ink)',
                }}
              />
            </span>
            {negativeMarking ? 'On, minus 1' : 'Off'}
          </button>
        </section>

        <section className="preference-block">
          <h2>Timed or untimed sets</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            If you pick timed, I&apos;ll show a timer while you play. Untimed means no timer and no time penalty. You can change this later in settings.
          </p>
          <div className="preference-chip-row">
            <button
              type="button"
              className={`subject-chip ${!timedSets ? 'active' : ''}`}
              onClick={() => setTimedSets(false)}
            >
              Untimed sets
            </button>
            <button
              type="button"
              className={`subject-chip ${timedSets ? 'active' : ''}`}
              onClick={() => setTimedSets(true)}
            >
              Timed sets
            </button>
          </div>
        </section>

        <section className="preference-block">
          <h2>How long should a set be?</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            A short set is 15 to 20 questions. I can also play 50, 100, or keep going until I tap Stop. You can change this later in preferences.
          </p>
          <div className="preference-chip-row">
            {SESSION_LENGTH_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`subject-chip ${sessionLength === item.id ? 'active' : ''}`}
                onClick={() => setSessionLength(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <section className="preference-block">
          <h2>When I can Level up</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            After a set, I show your score first. If this set meets your bar, I offer Level up. Master this more always stays open, and I keep every class, lab, chapter, and boss open either way. The usual bar is 80%. You can set a higher standard, like 95%.
          </p>
          <PromotionBarPicker value={promotionBarPercent} onChange={setPromotionBarPercent} />
        </section>

        <button type="button" className="btn btn-primary preference-start" onClick={handleStart}>
          <Sparkles size={16} /> Start playing
        </button>
        <p className="app-copyright">© 2026 Clay Cipher. AstroBubby.</p>
      </div>
    </div>
  );
}
