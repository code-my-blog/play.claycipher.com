import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ART } from '../assets/art';
import {
  curriculumSelectionPatch,
  getSubjectsForGrade,
  SUBJECT_META,
  tracksFromProgress,
  type CurriculumTrackId,
} from '../engine/curriculum';
import { DEFAULT_PROMOTION_BAR, normalizePromotionBar } from '../engine/promotion';
import { SESSION_LENGTH_OPTIONS, normalizeSessionLength } from '../engine/sessionLength';
import type { DifficultyId, Grade, PlayerProgress, SessionLengthId, SubjectId } from '../types/game';
import { OPEN_PLAY_COPY } from '../engine/progressReport';
import { CurriculumPicker } from './CurriculumPicker';
import { DifficultySlider } from './DifficultySlider';
import { PreferenceSwitch } from './PreferenceSwitch';
import { PromotionBarPicker } from './PromotionBarPicker';

interface PreferenceScreenProps {
  progress: PlayerProgress;
  onSave: (patch: Partial<PlayerProgress>) => void;
}

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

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
  const [curriculumTracks, setCurriculumTracks] = useState<CurriculumTrackId[]>(tracksFromProgress(progress));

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
      ...curriculumSelectionPatch(curriculumTracks),
      readyQuestionIds: [],
      readyPoolCursor: 0,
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
            <p className="preference-lead">{OPEN_PLAY_COPY}</p>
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
            <span className="pref-row-label">Tracks</span>
            <CurriculumPicker tracks={curriculumTracks} onChange={setCurriculumTracks} />
          </div>

          <div className="pref-row pref-row-stack">
            <span className="pref-row-label">Length</span>
            <div className="preference-chip-row pref-chip-row">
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
          </div>

          <div className="pref-row pref-row-stack">
            <span className="pref-row-label">Difficulty</span>
            <DifficultySlider value={difficulty} onChange={setDifficulty} id="first-visit-starting-difficulty" />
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

          <div className="pref-row pref-row-stack">
            <span className="pref-row-label">Level up</span>
            <PromotionBarPicker value={promotionBarPercent} onChange={setPromotionBarPercent} />
          </div>
        </div>

        <button type="button" className="btn btn-primary preference-start" onClick={handleStart}>
          <Sparkles size={16} /> Start playing
        </button>
        <p className="app-copyright">© 2026 Clay Cipher. AstroBubby.</p>
      </div>
    </div>
  );
}
