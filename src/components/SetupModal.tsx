import { BookOpen, Check, Cloud, CloudOff, Compass, Copy, FlaskConical, GraduationCap, LogOut, RotateCcw, Swords, Upload, X } from 'lucide-react';
import { useState } from 'react';
import {
  deleteCloudAccount,
  loginCloudAccount,
  logoutCloudAccount,
  registerCloudAccount,
  type CloudUser,
} from '../engine/cloudSync';
import {
  ALL_CURRICULUM_TRACKS,
  CURRICULUM_TRACK_IDS,
  INDIAN_CURRICULUM_TRACKS,
  MIX_LABELS,
  SUBJECT_META,
  TRACK_LABELS,
  curriculumSelectionPatch,
  isAllIndiaMix,
  isMixAllTracks,
  tracksFromProgress,
  type CurriculumTrackId,
} from '../engine/curriculum';
import { CONCEPTS, masteryLabel } from '../engine/mastery';
import { PLAY_RANKS, rankProgress } from '../engine/ranks';
import { SESSION_LENGTH_OPTIONS, normalizeSessionLength, sessionRankCopy } from '../engine/sessionLength';
import { formatScore } from '../engine/scoring';
import { formatSetDate, formatSetScore, MODE_LABELS } from '../engine/setHistory';
import { getLevelFromXp } from '../engine/storage';
import { getSubjectsForGrade } from '../engine/curriculum';
import { normalizePromotionBar } from '../engine/promotion';
import type { DifficultyId, GameModeId, Grade, PlayerProgress, SubjectId } from '../types/game';
import { PromotionBarPicker } from './PromotionBarPicker';

const SETTINGS_MODES: { id: GameModeId; label: string; icon: typeof FlaskConical }[] = [
  { id: 'lab', label: 'Lab Deck', icon: FlaskConical },
  { id: 'sprint', label: 'Orbit Sprint', icon: Compass },
  { id: 'bridge', label: 'Star Bridge', icon: Swords },
  { id: 'revise', label: 'Revise', icon: BookOpen },
  { id: 'exam', label: 'Exam Prep', icon: GraduationCap },
];

interface SetupModalProps {
  initialTab: 'preferences' | 'settings';
  progress: PlayerProgress;
  cloudConfigured: boolean;
  cloudUser: CloudUser | null;
  onCloudAuthChange: (user: CloudUser | null, remoteProgress?: Partial<PlayerProgress> | null) => void;
  onUpdate: (patch: Partial<PlayerProgress>) => void;
  onImportState: (imported: PlayerProgress) => void;
  onReset: () => void;
  onResetPreferences: () => void;
  onRestoreMilestone: (milestoneId: string) => void;
  onOpenCompletedSet: (setId: string) => void;
  onOpenFinishedSets: () => void;
  onOpenMilestones: () => void;
  onClose: () => void;
  onOpenPrivacy: () => void;
}

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// PlayerProgress.curriculumTracks is not on this worktree's types yet.
// Needed after type integration:
//   PlayerProgress.curriculumTracks?: Array<'cbse'|'icse'|'telangana'|'japan'|'china'|'singapore'>
// BoardTrack can stay legacy ('combined'|'cbse'|'icse'|'telangana') because old saves keep progress.board.
// japan/china/singapore live on curriculumTracks until BoardTrack grows.
const DIFFICULTIES: { id: DifficultyId; label: string }[] = [
  { id: 1, label: 'Easy' },
  { id: 2, label: 'Medium' },
  { id: 3, label: 'Challenge' },
];

export function SetupModal({
  initialTab,
  progress,
  cloudConfigured,
  cloudUser,
  onCloudAuthChange,
  onUpdate,
  onImportState,
  onReset,
  onResetPreferences,
  onRestoreMilestone,
  onOpenCompletedSet,
  onOpenFinishedSets,
  onOpenMilestones,
  onClose,
  onOpenPrivacy,
}: SetupModalProps) {
  const [tab, setTab] = useState<'preferences' | 'settings'>(initialTab);
  const [nameInput, setNameInput] = useState(progress.playerName);
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMsg, setAuthMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [restoreCode, setRestoreCode] = useState('');
  const [restoreMsg, setRestoreMsg] = useState('');
  const [confirmPreferenceReset, setConfirmPreferenceReset] = useState(false);
  const [pendingMilestoneId, setPendingMilestoneId] = useState<string | null>(null);
  const [setsOpen, setSetsOpen] = useState(false);
  const [milestonesOpen, setMilestonesOpen] = useState(false);

  const { level, currentXp, nextLevelXp } = getLevelFromXp(progress.xp);
  const selectedTracks = tracksFromProgress(progress);

  function saveCurriculumTracks(tracks: CurriculumTrackId[]) {
    onUpdate(curriculumSelectionPatch(tracks));
  }

  function toggleCurriculumTrack(track: CurriculumTrackId) {
    const active = selectedTracks.includes(track);
    const next = active ? selectedTracks.filter((item) => item !== track) : [...selectedTracks, track];
    saveCurriculumTracks(next.length > 0 ? next : selectedTracks);
  }

  const encodedSaveCode = btoa(
    unescape(
      encodeURIComponent(
        JSON.stringify({
          playerName: progress.playerName,
          grade: progress.grade,
          board: progress.board,
          curriculumTracks: tracksFromProgress(progress),
          theme: progress.theme,
          mode: progress.mode,
          xp: progress.xp,
          stars: progress.stars,
          bestStreak: progress.bestStreak,
          completedChapters: progress.completedChapters,
          completedLabs: progress.completedLabs,
          defeatedBosses: progress.defeatedBosses,
        })
      )
    )
  );

  function handleSaveProfile() {
    const cleaned = nameInput.trim() || 'Astro Explorer';
    onUpdate({ playerName: cleaned, onboarded: true });
  }

  async function handleCloudSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    if (authMode === 'register') {
      const res = await registerCloudAccount(
        username,
        password,
        { ...progress, playerName: username.trim() || progress.playerName, onboarded: true },
        parentEmail
      );
      setAuthBusy(false);
      if (!res.ok || !res.user) {
        setAuthMsg({ kind: 'err', text: res.error || "I couldn't make that account. Try again?" });
        return;
      }
      onCloudAuthChange(res.user, null);
      setAuthMsg({ kind: 'ok', text: `I saved your account @${res.user.username}. I'll sync your progress for you.` });
      setPassword('');
    } else {
      const res = await loginCloudAccount(username, password);
      setAuthBusy(false);
      if (!res.ok || !res.user) {
        setAuthMsg({ kind: 'err', text: res.error || "I couldn't match that username and password. Try again?" });
        return;
      }
      onCloudAuthChange(res.user, res.progress);
      setAuthMsg({ kind: 'ok', text: `Welcome back, @${res.user.username}. I loaded your saved progress.` });
      setPassword('');
    }
  }

  async function handleLogout() {
    await logoutCloudAccount();
    onCloudAuthChange(null, null);
    setConfirmDelete(false);
    setDeletePassword('');
    setAuthMsg({ kind: 'ok', text: "You're signed out. You can still play with me as a guest." });
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    const res = await deleteCloudAccount(deletePassword);
    setAuthBusy(false);
    if (!res.ok) {
      setAuthMsg({ kind: 'err', text: res.error || "I couldn't delete that account. Try again?" });
      return;
    }
    onCloudAuthChange(null, null);
    setConfirmDelete(false);
    setDeletePassword('');
    setAuthMsg({
      kind: 'ok',
      text: 'I deleted that account. Your progress on this device is still here, and you can keep playing with me as a guest.',
    });
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(encodedSaveCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleRestore() {
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(restoreCode.trim()))));
      if (typeof decoded.grade !== 'number' || typeof decoded.xp !== 'number') {
        throw new Error('Invalid code');
      }
      onImportState({ ...progress, ...decoded, onboarded: true });
      setRestoreMsg('I restored that progress for you.');
      setRestoreCode('');
    } catch {
      setRestoreMsg("I couldn't read that Save Code. Check it and try again.");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="AstroBubby Settings">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '20px' }}>{tab === 'preferences' ? 'Preferences' : 'Settings'}</h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'preferences' ? 'btn-active' : ''}`}
            onClick={() => setTab('preferences')}
          >
            Preferences
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'settings' ? 'btn-active' : ''}`}
            onClick={() => setTab('settings')}
          >
            Settings
          </button>
        </div>

        {/* TAB 1: CLASS & SYLLABUS TRACK (quietly under the hood) */}
        {tab === 'preferences' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>
                Pick any class. I keep them all open, and you can switch anytime.
              </div>
              <div className="grade-grid">
                {GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`grade-btn ${progress.grade === g ? 'active' : ''}`}
                    onClick={() => onUpdate({ grade: g, preferencesSet: true, preferencesCleared: false })}
                  >
                    Class {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>How long should a set be?</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                A short set is 15 to 20 questions for my rank. I can also play 50, 100, or keep going until I tap Stop. This works in Lab Deck, Orbit Sprint, Star Bridge, Revise, and Exam Prep.
              </div>
              <div className="preference-chip-row">
                {SESSION_LENGTH_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`subject-chip ${normalizeSessionLength(progress.sessionLength) === item.id ? 'active' : ''}`}
                    onClick={() => onUpdate({ sessionLength: item.id, preferencesSet: true, preferencesCleared: false })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Subjects I should start with</div>
              <div className="preference-chip-row">
                {getSubjectsForGrade(progress.grade).map((subject) => {
                  const active = progress.focusSubjects.includes(subject);
                  return (
                    <button
                      key={subject}
                      type="button"
                      className={`subject-chip ${active ? 'active' : ''}`}
                      onClick={() => {
                        const next = active
                          ? progress.focusSubjects.filter((item) => item !== subject)
                          : [...progress.focusSubjects, subject];
                        onUpdate({
                          focusSubjects: next.length > 0 ? next : progress.focusSubjects,
                          preferencesSet: true,
                          preferencesCleared: false,
                        });
                      }}
                    >
                      {SUBJECT_META[subject].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Starting difficulty</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                After each answer, I make the next question harder or easier. If you change this, I start over from this point.
              </div>
              <div className="difficulty-grid">
                {DIFFICULTIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`lab-pick-card ${progress.difficulty === item.id ? 'active' : ''}`}
                    onClick={() => onUpdate({ difficulty: item.id, adaptiveLevels: {}, preferencesSet: true, preferencesCleared: false })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Focus mode</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                Hide the game panel, and I&apos;ll give the quiz the whole screen. Turn it back on here when you want to see your score, bosses, and last finished set.
              </div>
              <div className="preference-chip-row">
                <button
                  type="button"
                  className={`subject-chip ${!progress.focusMode ? 'active' : ''}`}
                  onClick={() => onUpdate({ focusMode: false })}
                >
                  Show game panel
                </button>
                <button
                  type="button"
                  className={`subject-chip ${progress.focusMode ? 'active' : ''}`}
                  onClick={() => onUpdate({ focusMode: true })}
                >
                  Focus mode
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Timed or untimed sets</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                If you pick timed, I&apos;ll show a timer. Untimed means no timer and no time penalty.
              </div>
              <div className="preference-chip-row">
                <button
                  type="button"
                  className={`subject-chip ${!progress.timedSets ? 'active' : ''}`}
                  onClick={() => onUpdate({ timedSets: false, preferencesSet: true, preferencesCleared: false })}
                >
                  Untimed sets
                </button>
                <button
                  type="button"
                  className={`subject-chip ${progress.timedSets ? 'active' : ''}`}
                  onClick={() => onUpdate({ timedSets: true, preferencesSet: true, preferencesCleared: false })}
                >
                  Timed sets
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>When I can Level up</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                After a set, I show your score first. Level up appears only when this set meets your bar. Master this more always stays open. The usual bar is 80%. You can ask for 95% before you move on.
              </div>
              <PromotionBarPicker
                value={normalizePromotionBar(progress.promotionBarPercent)}
                onChange={(bar) => onUpdate({ promotionBarPercent: bar, preferencesSet: true, preferencesCleared: false })}
              />
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Negative marking</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                I leave this off unless you turn it on. When it&apos;s on, a wrong scored answer takes 1 point away. Classes, labs, chapters, and bosses stay open either way.
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(progress.negativeMarking)}
                aria-label="Negative marking"
                onClick={() =>
                  onUpdate({
                    negativeMarking: !progress.negativeMarking,
                    preferencesSet: true,
                    preferencesCleared: false,
                  })
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 999,
                  border: '2px solid var(--border-ink)',
                  background: progress.negativeMarking ? 'var(--btn-accent-bg)' : 'var(--bg-subtle)',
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
                    background: progress.negativeMarking ? '#16a34a' : '#cbd5e1',
                    position: 'relative',
                    display: 'inline-block',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 1,
                      left: progress.negativeMarking ? 19 : 1,
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: '#fff',
                      border: '1.5px solid var(--border-ink)',
                    }}
                  />
                </span>
                {progress.negativeMarking ? 'On, minus 1' : 'Off'}
              </button>
            </div>

          </div>
        )}

        {tab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 18 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Switch mode</div>
              <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                You can also switch with the Mode button. Every way to play stays open with me.
              </p>
              <div className="settings-mode-grid">
                {SETTINGS_MODES.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    id={`settings-mode-${id}`}
                    type="button"
                    className={`btn ${progress.mode === id ? 'btn-active' : ''}`}
                    onClick={() => {
                      onUpdate({ mode: id, modeChosen: true });
                      onClose();
                    }}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>
                Pick chapter tracks. I keep these names in settings. You can mix tracks or pick more than one, and every class stays open.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                <button
                  type="button"
                  className={`lab-pick-card ${isAllIndiaMix(selectedTracks) ? 'active' : ''}`}
                  onClick={() => saveCurriculumTracks([...INDIAN_CURRICULUM_TRACKS])}
                >
                  <div style={{ fontWeight: 800, fontSize: '15px' }}>{MIX_LABELS.allIndia.name}</div>
                  <div style={{ fontSize: '13px', opacity: 0.8 }}>{MIX_LABELS.allIndia.detail}</div>
                </button>
                <button
                  type="button"
                  className={`lab-pick-card ${isMixAllTracks(selectedTracks) ? 'active' : ''}`}
                  onClick={() => saveCurriculumTracks([...ALL_CURRICULUM_TRACKS])}
                >
                  <div style={{ fontWeight: 800, fontSize: '15px' }}>{MIX_LABELS.mixAll.name}</div>
                  <div style={{ fontSize: '13px', opacity: 0.8 }}>{MIX_LABELS.mixAll.detail}</div>
                </button>
              </div>
              <div className="preference-chip-row">
                {CURRICULUM_TRACK_IDS.map((track) => (
                  <button
                    key={track}
                    type="button"
                    className={`subject-chip ${selectedTracks.includes(track) ? 'active' : ''}`}
                    onClick={() => toggleCurriculumTrack(track)}
                  >
                    {TRACK_LABELS[track].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-confirm-card">
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 6 }}>Reset preferences</div>
              <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                I can ask the first-visit questions again. This clears saved subject, class, difficulty, set length, timed or untimed sets, and negative marking. Your scores, mastery, and guest progress on this device stay as they are.
              </p>
              {!confirmPreferenceReset ? (
                <button type="button" className="btn btn-sm" onClick={() => setConfirmPreferenceReset(true)}>
                  Reset preferences
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-sm btn-coral" onClick={onResetPreferences}>
                    Yes, ask me again
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => setConfirmPreferenceReset(false)}>
                    Keep current preferences
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: OPTIONAL ACCOUNT / SAVE STATE */}
        {tab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="feedback-banner" style={{ marginTop: 0 }}>
              <strong>Play stays free:</strong> You can play every class, lab, and boss without signing
              up or buying anything. Save Progress is optional, and it only exists so you can keep your progress across devices. I never show ads.
            </div>

            {/* Cloud Account Sync (Neon Postgres on Vercel) */}
            {cloudConfigured ? (
              <div style={{ padding: 14, borderRadius: 12, border: '2px solid var(--border-ink)', background: 'var(--bg-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '15px' }}>
                    <Cloud size={16} color="#0057ff" /> Save Progress account
                  </span>
                  {cloudUser && (
                    <button type="button" className="btn btn-sm" onClick={handleLogout}>
                      <LogOut size={14} /> Sign Out
                    </button>
                  )}
                </div>

                {cloudUser ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#15803d' }}>
                      You&apos;re signed in as <strong>@{cloudUser.username}</strong>. I sync your stars, XP, and finished levels for you.
                    </div>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-coral"
                        onClick={() => {
                          setConfirmDelete(true);
                          setAuthMsg(null);
                        }}
                      >
                        Delete Account
                      </button>
                    ) : (
                      <form onSubmit={handleDeleteAccount} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontSize: '13px', fontWeight: 700 }}>
                          Delete the Save Progress account @{cloudUser.username}? Progress saved on this device stays, and you can still play with me as a guest.
                        </div>
                        <input
                          type="password"
                          required
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          placeholder="Password to confirm deletion"
                          minLength={6}
                          style={{ padding: '9px 12px', borderRadius: 10, border: '2px solid var(--border-ink)', fontWeight: 700 }}
                        />
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button type="submit" className="btn btn-sm btn-coral" disabled={authBusy}>
                            {authBusy ? 'Deleting...' : 'Delete Account Forever'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setConfirmDelete(false);
                              setDeletePassword('');
                            }}
                          >
                            Keep Account
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleCloudSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${authMode === 'register' ? 'btn-active' : ''}`}
                        onClick={() => setAuthMode('register')}
                      >
                        Create Account
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${authMode === 'login' ? 'btn-active' : ''}`}
                        onClick={() => setAuthMode('login')}
                      >
                        Sign In
                      </button>
                    </div>

                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Explorer username (e.g. aarav_star)"
                      maxLength={24}
                      style={{ padding: '9px 12px', borderRadius: 10, border: '2px solid var(--border-ink)', fontWeight: 700 }}
                    />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (6+ characters)"
                      minLength={6}
                      style={{ padding: '9px 12px', borderRadius: 10, border: '2px solid var(--border-ink)', fontWeight: 700 }}
                    />
                    {authMode === 'register' && (
                      <input
                        type="email"
                        value={parentEmail}
                        onChange={(e) => setParentEmail(e.target.value)}
                        placeholder="Parent email (optional, only if you want a way back in)"
                        style={{ padding: '9px 12px', borderRadius: 10, border: '1.5px solid var(--border-soft)', fontWeight: 600 }}
                      />
                    )}
                    <button type="submit" className="btn btn-primary" disabled={authBusy}>
                      {authBusy ? 'Saving...' : authMode === 'register' ? 'Create Save Progress' : 'Sign in and load progress'}
                    </button>
                  </form>
                )}

                {authMsg && (
                  <div className={`feedback-banner ${authMsg.kind === 'ok' ? 'success' : 'error'}`} style={{ marginTop: 10 }}>
                    {authMsg.text}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  <CloudOff size={14} /> I&apos;m saving on this device. Optional Save Progress across devices turns on when cloud saving is ready.
                </div>
                <div>
                  <label htmlFor="explorer-name-input" style={{ display: 'block', fontWeight: 800, fontSize: '14px', marginBottom: 6 }}>
                    What should I call you?
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="explorer-name-input"
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      maxLength={24}
                      placeholder="e.g. Aarav, Diya, StarPilot"
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '2px solid var(--border-ink)',
                        fontSize: '15px',
                        fontWeight: 700,
                      }}
                    />
                    <button type="button" className="btn btn-primary" onClick={handleSaveProfile}>
                      Save Name
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div style={{ padding: 14, borderRadius: 12, border: '2px solid var(--border-soft)', background: 'var(--bg-subtle)' }}>
              <div style={{ fontWeight: 800, fontSize: '14px', marginBottom: 6 }}>
                Take this Save Code with you. It works offline too.
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="text"
                  readOnly
                  value={encodedSaveCode}
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1.5px solid var(--border-soft)',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                  }}
                />
                <button type="button" className="btn btn-sm btn-accent" onClick={handleCopyCode}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={restoreCode}
                  onChange={(e) => setRestoreCode(e.target.value)}
                  placeholder="Paste a Save Code, and I'll restore it"
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1.5px solid var(--border-soft)',
                    fontSize: '13px',
                  }}
                />
                <button type="button" className="btn btn-sm" onClick={handleRestore}>
                  <Upload size={14} /> Restore
                </button>
              </div>
              {restoreMsg && <div style={{ marginTop: 8, fontSize: '13px', fontWeight: 700 }}>{restoreMsg}</div>}
            </div>
          </div>
        )}

        {/* TAB 3: PROGRESS OVERVIEW */}
        {tab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '16px' }}>
                  Level {level} • Overall {formatScore(progress.overallScore)}
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  {currentXp} / {nextLevelXp} XP to Level {level + 1} • Best Streak: {progress.bestStreak} • Fire {progress.fire ?? 0}
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: 4 }}>
                  Your scores keep adding up across every attempt. A retake never replaces an earlier chapter, subject, or overall total.
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: 8 }}>
                  {sessionRankCopy(progress, 'growth')}
                </div>
                <ol className="rank-ladder">
                  {PLAY_RANKS.map((rank) => {
                    const current = rankProgress(progress).current.id === rank.id;
                    return (
                      <li key={rank.id} className={current ? 'current' : ''}>
                        <strong>{rank.name}</strong>
                        <span>
                          {rank.questionCount} questions in a short set
                          {rank.advance ? ` • I'll raise you after ${rank.advance.setsRequired} sets at ${rank.advance.gradeNeeded}` : " • I'm at the top with you"}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <button type="button" className="btn btn-sm btn-coral" onClick={onReset}>
                <RotateCcw size={14} /> Reset Local
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              {(Object.keys(SUBJECT_META) as SubjectId[]).map((sub) => {
                const st = progress.subjectStats[sub];
                const pct = st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : 0;
                return (
                  <div
                    key={sub}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      border: '2px solid var(--border-soft)',
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '14px' }}>{SUBJECT_META[sub].label}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {st.answered === 0
                        ? "You haven't played this with me yet"
                        : `${formatScore(progress.subjectScores?.[sub] ?? { correct: st.correct, attempted: st.answered, attempts: 0, points: st.correct })} stored (${pct}%)`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Mastery</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {CONCEPTS.map((concept) => {
                  const entry = progress.mastery?.[concept.id];
                  return (
                    <div
                      key={concept.id}
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        border: '2px solid var(--border-soft)',
                        background: 'var(--bg-subtle)',
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: '14px' }}>{concept.label}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        {entry ? `${masteryLabel(entry.level)} • ${entry.correct} scored` : 'Play with me to earn stars'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="report-fold">
              <button
                type="button"
                className="report-fold-toggle"
                aria-expanded={setsOpen}
                onClick={() => setSetsOpen((open) => !open)}
              >
                Finished sets • {(progress.completedSets ?? []).length}
              </button>
              {setsOpen ? (
                <>
                  <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                    I save each finished lab, orbit, boss fight, revision, or exam set with its date, score, and every answer. Opening a saved set is only a review, and it does not change your cumulative score.
                  </p>
                  <button type="button" className="btn btn-sm" onClick={onOpenFinishedSets}>
                    Open finished sets
                  </button>
                  {(progress.completedSets ?? []).length === 0 ? (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: 10 }}>You haven&apos;t finished a set with me yet. Finish a lab or question set, and I&apos;ll save the first one.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                      {(progress.completedSets ?? []).slice(0, 3).map((set) => (
                        <div key={set.id} className="milestone-card">
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '14px' }}>{set.title}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {MODE_LABELS[set.mode]} • {formatSetDate(set.finishedAt)} • {formatSetScore(set.score)}
                            </div>
                          </div>
                          <button type="button" className="btn btn-sm" onClick={() => onOpenCompletedSet(set.id)}>
                            Open set
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : null}
            </div>

            <div className="report-fold">
              <button
                type="button"
                className="report-fold-toggle"
                aria-expanded={milestonesOpen}
                onClick={() => setMilestonesOpen((open) => !open)}
              >
                Saved milestones • {(progress.milestones ?? []).length}
              </button>
              {milestonesOpen ? (
                <>
                  <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                    I save a milestone when you set or change preferences, finish a game or revision round, or reach Streak master on a topic. If you restore one, I put preferences and play progress back to that saved point.
                  </p>
                  <button type="button" className="btn btn-sm" onClick={onOpenMilestones}>
                    Open saved milestones
                  </button>
                  {(progress.milestones ?? []).length === 0 ? (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: 10 }}>No milestones yet. Play with me or save preferences, and I&apos;ll make the first one.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                      {(progress.milestones ?? []).slice(0, 3).map((milestone) => (
                        <div key={milestone.id} className="milestone-card">
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '14px' }}>{milestone.label}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {new Date(milestone.savedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                            </div>
                          </div>
                          {pendingMilestoneId === milestone.id ? (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button type="button" className="btn btn-sm btn-coral" onClick={() => onRestoreMilestone(milestone.id)}>
                                Yes, restore
                              </button>
                              <button type="button" className="btn btn-sm" onClick={() => setPendingMilestoneId(null)}>
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button type="button" className="btn btn-sm" onClick={() => setPendingMilestoneId(milestone.id)}>
                              Restore
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {pendingMilestoneId && (
                    <p style={{ margin: '8px 0 0', fontSize: '13px', fontWeight: 700 }}>
                      Restore this milestone? I&apos;ll put preferences and play progress back to that saved point.
                    </p>
                  )}
                </>
              ) : null}
            </div>
          </div>
        )}

        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="landing-text-btn"
            onClick={onOpenPrivacy}
            style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}
          >
            Privacy &amp; Kid Safety
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done, let&apos;s play
          </button>
        </div>
      </div>
    </div>
  );
}
