import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ART } from '../assets/art';
import { getSubjectsForGrade, SUBJECT_META } from '../engine/curriculum';
import type { DifficultyId, Grade, PlayerProgress, SubjectId } from '../types/game';
import { PreferenceSwitch } from './PreferenceSwitch';

interface PreferenceScreenProps {
  progress: PlayerProgress;
  onSave: (patch: Partial<PlayerProgress>) => void;
}

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DIFFICULTIES: { id: DifficultyId; label: string }[] = [
  { id: 1, label: 'Easy' },
  { id: 2, label: 'Medium' },
  { id: 3, label: 'Challenge' },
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
      <div className="preference-card preference-card-compact">
        <div className="preference-hero preference-hero-compact">
          <img src={ART.hero} alt="" className="preference-mascot" />
          <div>
            <p className="preference-kicker">AstroBubby</p>
            <h1 id="preference-title">Play setup</h1>
          </div>
        </div>

        <div className="pref-sheet">
          <div className="pref-row pref-row-stack">
            <span className="pref-row-label">Class</span>
            <div className="pref-grade-row" role="group" aria-label="Class">
              {GRADES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`pref-grade-btn ${grade === item ? 'active' : ''}`}
                  aria-label={`Class ${item}`}
                  aria-pressed={grade === item}
                  onClick={() => handleGrade(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="pref-row pref-row-stack">
            <span className="pref-row-label">Subjects</span>
            <div className="preference-chip-row pref-chip-row">
              {availableSubjects.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  className={`subject-chip ${focusSubjects.includes(subject) ? 'active' : ''}`}
                  aria-pressed={focusSubjects.includes(subject)}
                  onClick={() => toggleSubject(subject)}
                >
                  {SUBJECT_META[subject].shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="pref-row pref-row-stack">
            <span className="pref-row-label">Difficulty</span>
            <div className="pref-stops" role="radiogroup" aria-label="Starting difficulty">
              {DIFFICULTIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={difficulty === item.id}
                  className={`pref-stop ${difficulty === item.id ? 'active' : ''}`}
                  onClick={() => setDifficulty(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <PreferenceSwitch
            id="pref-first-timed"
            label="Timed"
            checked={timedSets}
            onLabel="On"
            offLabel="Off"
            onChange={setTimedSets}
          />

          <PreferenceSwitch
            id="pref-first-negative"
            label="Negative"
            checked={negativeMarking}
            onLabel="On"
            offLabel="Off"
            onChange={setNegativeMarking}
          />
        </div>

        <button type="button" className="btn btn-primary preference-start" onClick={handleStart}>
          <Sparkles size={16} /> Start playing
        </button>
        <p className="app-copyright">© 2026 Clay Cipher. AstroBubby.</p>
      </div>
    </div>
  );
}
