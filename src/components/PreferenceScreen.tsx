import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ART } from '../assets/art';
import { getSubjectsForGrade, SUBJECT_META } from '../engine/curriculum';
import type { DifficultyId, Grade, PlayerProgress, SubjectId } from '../types/game';

interface PreferenceScreenProps {
  progress: PlayerProgress;
  onSave: (patch: Partial<PlayerProgress>) => void;
}

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DIFFICULTIES: { id: DifficultyId; label: string; detail: string }[] = [
  { id: 1, label: 'Easy', detail: 'Gentle warm-up questions first' },
  { id: 2, label: 'Medium', detail: 'A mix that asks for a bit more thinking' },
  { id: 3, label: 'Challenge', detail: 'Harder questions appear first' },
];

export function PreferenceScreen({ progress, onSave }: PreferenceScreenProps) {
  const [grade, setGrade] = useState<Grade>(progress.grade);
  const [difficulty, setDifficulty] = useState<DifficultyId>(progress.difficulty);
  const [negativeMarking, setNegativeMarking] = useState(Boolean(progress.negativeMarking));
  const [timedSets, setTimedSets] = useState(Boolean(progress.timedSets));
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
            <p className="preference-kicker">Welcome, explorer</p>
            <h1 id="preference-title">Pick how you want to play</h1>
            <p className="preference-lead">
              Pick what you want to see first, and I&apos;ll start with those questions. I still keep every class, lab, and boss open.
            </p>
          </div>
        </div>

        <section className="preference-block">
          <h2>Subjects to focus on</h2>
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
          <h2>Starting difficulty</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            This is only the starting point. After each answer, the next question for that subject or concept gets harder or easier.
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
            Off by default. Turn it on if you want a wrong scored answer to subtract 1 point.
          </p>
          <div className="preference-chip-row">
            <button
              type="button"
              className={`subject-chip ${!negativeMarking ? 'active' : ''}`}
              onClick={() => setNegativeMarking(false)}
            >
              Off
            </button>
            <button
              type="button"
              className={`subject-chip ${negativeMarking ? 'active' : ''}`}
              onClick={() => setNegativeMarking(true)}
            >
              On, minus 1
            </button>
          </div>
        </section>

        <section className="preference-block">
          <h2>Timed or untimed sets</h2>
          <p className="preference-lead" style={{ marginTop: 0, marginBottom: 8 }}>
            Timed sets show a timer while you play. Untimed sets have no timer and no time penalty. You can change this later in settings.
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

        <button type="button" className="btn btn-primary preference-start" onClick={handleStart}>
          <Sparkles size={16} /> Start playing
        </button>
      </div>
    </div>
  );
}
