import {
  ALL_CURRICULUM_TRACKS,
  EXAM_GROUPS,
  INDIAN_CURRICULUM_TRACKS,
  MIX_LABELS,
  TRACK_LABELS,
  isAllIndiaMix,
  isMixAllTracks,
  trackHasQuestions,
  type CurriculumTrackId,
} from '../engine/curriculum';

interface CurriculumPickerProps {
  tracks: CurriculumTrackId[];
  onChange: (tracks: CurriculumTrackId[]) => void;
}

/** Existing chips stay first. USA and UK are added after them. */
const SCHOOL_CHIPS: CurriculumTrackId[] = ['cbse', 'icse', 'telangana', 'japan', 'china', 'singapore', 'usa', 'uk'];

function trackButtonLabel(track: CurriculumTrackId): string {
  const name = TRACK_LABELS[track].name;
  return trackHasQuestions(track) ? name : `${name} • not ready yet`;
}

export function CurriculumPicker({ tracks, onChange }: CurriculumPickerProps) {
  function save(next: CurriculumTrackId[]) {
    if (next.length === 0) return;
    onChange(next);
  }

  function toggleTrack(track: CurriculumTrackId) {
    const active = tracks.includes(track);
    const next = active ? tracks.filter((item) => item !== track) : [...tracks, track];
    save(next);
  }

  return (
    <div className="curriculum-picker">
      <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>
        Pick chapter tracks. I keep these names in settings. You can mix tracks or pick more than one, and every class stays open.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
        <button
          type="button"
          className={`lab-pick-card ${isAllIndiaMix(tracks) ? 'active' : ''}`}
          onClick={() => save([...INDIAN_CURRICULUM_TRACKS])}
        >
          <div style={{ fontWeight: 800, fontSize: '15px' }}>{MIX_LABELS.allIndia.name}</div>
          <div style={{ fontSize: '13px', opacity: 0.8 }}>{MIX_LABELS.allIndia.detail}</div>
        </button>
        <button
          type="button"
          className={`lab-pick-card ${isMixAllTracks(tracks) ? 'active' : ''}`}
          onClick={() => save([...ALL_CURRICULUM_TRACKS])}
        >
          <div style={{ fontWeight: 800, fontSize: '15px' }}>{MIX_LABELS.mixAll.name}</div>
          <div style={{ fontSize: '13px', opacity: 0.8 }}>{MIX_LABELS.mixAll.detail}</div>
        </button>
      </div>

      <div className="preference-chip-row" role="group" aria-label="Curriculum tracks">
        {SCHOOL_CHIPS.map((track) => (
          <button
            key={track}
            id={`curriculum-track-${track}`}
            type="button"
            className={`subject-chip ${tracks.includes(track) ? 'active' : ''}`}
            aria-pressed={tracks.includes(track)}
            onClick={() => toggleTrack(track)}
          >
            {trackButtonLabel(track)}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 12 }}>
        <div style={{ fontWeight: 800, fontSize: '14px', marginBottom: 8 }}>Competitive exams</div>
        <p style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--text-muted)' }}>
          These stay optional. A track marked not ready yet saves with your other picks, and I will not fill it with questions from another track.
        </p>
        {EXAM_GROUPS.map((group) => (
          <div key={group.country} style={{ marginBottom: 8 }}>
            <div style={{ fontSize: '13px', fontWeight: 800, marginBottom: 6 }}>{group.country}</div>
            <div className="preference-chip-row" role="group" aria-label={`${group.country} competitive exams`}>
              {group.tracks.map((track) => (
                <button
                  key={track}
                  id={`curriculum-track-${track}`}
                  type="button"
                  className={`subject-chip ${tracks.includes(track) ? 'active' : ''}`}
                  aria-pressed={tracks.includes(track)}
                  onClick={() => toggleTrack(track)}
                >
                  {trackButtonLabel(track)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
