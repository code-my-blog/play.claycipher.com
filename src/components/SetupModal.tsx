import { BookOpen, Check, Cloud, CloudOff, Compass, Copy, FlaskConical, GraduationCap, LogOut, RotateCcw, Swords, Upload, X } from 'lucide-react';
import { useState } from 'react';
import {
  deleteCloudAccount,
  loginCloudAccount,
  logoutCloudAccount,
  registerCloudAccount,
  type CloudUser,
} from '../engine/cloudSync';
import { BOARD_LABELS, SUBJECT_META } from '../engine/curriculum';
import { CONCEPTS, masteryLabel } from '../engine/mastery';
import { PLAY_RANKS, rankGrowthCopy, rankProgress } from '../engine/ranks';
import { formatScore } from '../engine/scoring';
import { formatSetDate, formatSetScore, MODE_LABELS } from '../engine/setHistory';
import { getLevelFromXp } from '../engine/storage';
import { getSubjectsForGrade } from '../engine/curriculum';
import type { BoardTrack, DifficultyId, GameModeId, Grade, PlayerProgress, SubjectId } from '../types/game';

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
  onClose: () => void;
  onOpenPrivacy: () => void;
}

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const BOARDS: BoardTrack[] = ['combined', 'cbse', 'icse', 'telangana'];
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

  const { level, currentXp, nextLevelXp } = getLevelFromXp(progress.xp);

  const encodedSaveCode = btoa(
    unescape(
      encodeURIComponent(
        JSON.stringify({
          playerName: progress.playerName,
          grade: progress.grade,
          board: progress.board,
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
        setAuthMsg({ kind: 'err', text: res.error || 'Could not create account.' });
        return;
      }
      onCloudAuthChange(res.user, null);
      setAuthMsg({ kind: 'ok', text: `Account @${res.user.username} created! Progress will sync automatically.` });
      setPassword('');
    } else {
      const res = await loginCloudAccount(username, password);
      setAuthBusy(false);
      if (!res.ok || !res.user) {
        setAuthMsg({ kind: 'err', text: res.error || 'Invalid credentials.' });
        return;
      }
      onCloudAuthChange(res.user, res.progress);
      setAuthMsg({ kind: 'ok', text: `Welcome back, @${res.user.username}! Saved progress loaded.` });
      setPassword('');
    }
  }

  async function handleLogout() {
    await logoutCloudAccount();
    onCloudAuthChange(null, null);
    setConfirmDelete(false);
    setDeletePassword('');
    setAuthMsg({ kind: 'ok', text: 'Signed out. You can still play freely as a guest!' });
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    const res = await deleteCloudAccount(deletePassword);
    setAuthBusy(false);
    if (!res.ok) {
      setAuthMsg({ kind: 'err', text: res.error || 'Could not delete account.' });
      return;
    }
    onCloudAuthChange(null, null);
    setConfirmDelete(false);
    setDeletePassword('');
    setAuthMsg({
      kind: 'ok',
      text: 'Account deleted. Your progress on this device is still here, and you can keep playing as a guest.',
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
      setRestoreMsg('Progress restored successfully!');
      setRestoreCode('');
    } catch {
      setRestoreMsg('Could not read that Save Code. Please check and try again.');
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
                Pick Any Class (Open Play — Switch Anytime)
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
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Subjects to focus on</div>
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
                Questions adapt after each answer. Changing this resets the starting point.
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
                Hide the game panel, and I&apos;ll give the quiz the whole screen. Turn it back on here to see your score, bosses, and last finished set.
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
                Timed sets show a timer. Untimed sets have no timer and no time penalty.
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
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Negative marking</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                Off by default. When on, a wrong scored answer subtracts 1 point. Content stays open either way.
              </div>
              <div className="preference-chip-row">
                <button
                  type="button"
                  className={`subject-chip ${!progress.negativeMarking ? 'active' : ''}`}
                  onClick={() => onUpdate({ negativeMarking: false, preferencesSet: true, preferencesCleared: false })}
                >
                  Off
                </button>
                <button
                  type="button"
                  className={`subject-chip ${progress.negativeMarking ? 'active' : ''}`}
                  onClick={() => onUpdate({ negativeMarking: true, preferencesSet: true, preferencesCleared: false })}
                >
                  On, minus 1
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>
                Curriculum Track (Under the Hood)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {BOARDS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`lab-pick-card ${progress.board === b ? 'active' : ''}`}
                    onClick={() => onUpdate({ board: b })}
                  >
                    <div style={{ fontWeight: 800, fontSize: '15px' }}>{BOARD_LABELS[b].name}</div>
                    <div style={{ fontSize: '13px', opacity: 0.8 }}>{BOARD_LABELS[b].detail}</div>
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {tab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 18 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Switch mode</div>
              <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                You can also switch modes with the Mode button. I keep every mode open.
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

            <div className="settings-confirm-card">
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 6 }}>Reset preferences</div>
              <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                Start the first-visit questions again. This clears saved subject, class, difficulty, timed or untimed sets, and negative marking. Scores, mastery, and local guest progress stay as they are.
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
              <strong>100% Free Open Play:</strong> Anyone can play every class, lab, and boss at random without signing
              up or buying anything. Accounts exist purely so you can save and resume your progress across devices.
            </div>

            {/* Cloud Account Sync (Neon Postgres on Vercel) */}
            {cloudConfigured ? (
              <div style={{ padding: 14, borderRadius: 12, border: '2px solid var(--border-ink)', background: 'var(--bg-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '15px' }}>
                    <Cloud size={16} color="#0057ff" /> Cloud Save Account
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
                      Signed in as <strong>@{cloudUser.username}</strong> — stars, XP, and completed levels sync automatically.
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
                          Delete the cloud account @{cloudUser.username}? Progress saved on this device stays, and guest play still works.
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
                        placeholder="Parent email (optional, recovery only)"
                        style={{ padding: '9px 12px', borderRadius: 10, border: '1.5px solid var(--border-soft)', fontWeight: 600 }}
                      />
                    )}
                    <button type="submit" className="btn btn-primary" disabled={authBusy}>
                      {authBusy ? 'Saving...' : authMode === 'register' ? 'Create Save Account' : 'Sign In & Load Progress'}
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
                  <CloudOff size={14} /> Local device save active (Cloud accounts enable automatically once Neon DATABASE_URL is set on Vercel)
                </div>
                <div>
                  <label htmlFor="explorer-name-input" style={{ display: 'block', fontWeight: 800, fontSize: '14px', marginBottom: 6 }}>
                    Explorer Nickname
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
                Portable Save Code (Works Offline Too)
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
                  placeholder="Paste a Save Code to restore..."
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
                  Scores add up across every attempt. A retake never replaces an earlier chapter, subject, or overall total.
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: 8 }}>
                  {rankGrowthCopy(progress)}
                </div>
                <ol className="rank-ladder">
                  {PLAY_RANKS.map((rank) => {
                    const current = rankProgress(progress).current.id === rank.id;
                    return (
                      <li key={rank.id} className={current ? 'current' : ''}>
                        <strong>{rank.name}</strong>
                        <span>
                          {rank.questionCount} questions
                          {rank.advance ? ` • next needs ${rank.advance.setsRequired} sets at ${rank.advance.gradeNeeded}` : ' • top rank'}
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
                        ? 'Not played yet'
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
                        {entry ? `${masteryLabel(entry.level)} • ${entry.correct} scored` : 'Play to earn stars'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Finished sets</div>
              <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                Each finished lab, orbit, boss fight, revision, or exam set is saved with its date, score, and every answer. Opening a saved set is a review only and does not change the cumulative score.
              </p>
              {(progress.completedSets ?? []).length === 0 ? (
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No finished sets yet. Complete a lab or question set to save the first one.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                  {(progress.completedSets ?? []).map((set) => (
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
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: 8 }}>Saved milestones</div>
              <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                AstroBubby saves a milestone when preferences are set or changed, a game or revision round finishes, or a topic reaches Streak master. Restoring one returns preferences and play progress to that saved point.
              </p>
              {(progress.milestones ?? []).length === 0 ? (
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No milestones yet. Play or save preferences to create the first one.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(progress.milestones ?? []).map((milestone) => (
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
                  Restore this milestone? Preferences and play progress will go back to that saved point.
                </p>
              )}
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
            Done &amp; Play
          </button>
        </div>
      </div>
    </div>
  );
}
