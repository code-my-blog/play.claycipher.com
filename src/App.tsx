import { Compass, FlaskConical, Palette, Swords } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SetupModal } from './components/SetupModal';
import { TopHud } from './components/TopHud';
import { LabDeckMode } from './components/modes/LabDeckMode';
import { OrbitSprintMode } from './components/modes/OrbitSprintMode';
import { StarBridgeMode } from './components/modes/StarBridgeMode';
import { fetchCloudSession, syncProgressToCloud, type CloudUser } from './engine/cloudSync';
import { loadProgress, recordAnswer, resetProgress, saveProgress } from './engine/storage';
import type { GameModeId, PlayerProgress, SubjectId, ThemeId } from './types/game';

const MODES: { id: GameModeId; label: string; icon: typeof FlaskConical }[] = [
  { id: 'lab', label: 'Lab Deck', icon: FlaskConical },
  { id: 'sprint', label: 'Orbit Sprint', icon: Compass },
  { id: 'bridge', label: 'Star Bridge', icon: Swords },
];

const THEMES: { id: ThemeId; label: string }[] = [
  { id: 'cosmic', label: 'Cosmic' },
  { id: 'toybox', label: 'Toybox' },
  { id: 'pixel', label: 'Pixel' },
];

export function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [modalTab, setModalTab] = useState<'profile' | 'class' | 'stats' | null>(null);
  const [cloudConfigured, setCloudConfigured] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const syncTimer = useRef<number | null>(null);

  // Check optional Vercel + Neon Postgres session on startup (silent fallback if guest/local)
  useEffect(() => {
    let active = true;
    fetchCloudSession().then((status) => {
      if (!active) return;
      setCloudConfigured(status.configured);
      if (status.user) {
        setCloudUser(status.user);
        if (status.progress) {
          setProgress((prev) => ({
            ...prev,
            ...status.progress,
            playerName: status.user!.username,
            onboarded: true,
          }));
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist locally always; debounce-sync to Neon when signed in
  useEffect(() => {
    saveProgress(progress);
    if (!cloudUser) return;
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      void syncProgressToCloud(progress);
    }, 650);
    return () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    };
  }, [progress, cloudUser]);

  function updateProgress(patch: Partial<PlayerProgress>) {
    setProgress((prev) => ({ ...prev, ...patch }));
  }

  function handleAnswer(subject: SubjectId, isCorrect: boolean, bonusXp = 0) {
    setProgress((prev) => recordAnswer(prev, subject, isCorrect, bonusXp));
  }

  function handleCompleteLab(labId: string, subject: SubjectId) {
    setProgress((prev) => {
      const updated = recordAnswer(prev, subject, true, 15);
      if (updated.completedLabs.includes(labId)) return updated;
      return { ...updated, completedLabs: [...updated.completedLabs, labId] };
    });
  }

  function handleChapterComplete(chapterId: string) {
    setProgress((prev) => {
      if (prev.completedChapters.includes(chapterId)) return prev;
      return { ...prev, completedChapters: [...prev.completedChapters, chapterId] };
    });
  }

  function handleBossDefeated(bossId: string) {
    setProgress((prev) => {
      if (prev.defeatedBosses.includes(bossId)) return prev;
      return { ...prev, defeatedBosses: [...prev.defeatedBosses, bossId] };
    });
  }

  function handleCloudAuthChange(user: CloudUser | null, remoteProgress?: Partial<PlayerProgress> | null) {
    setCloudUser(user);
    if (user) {
      setProgress((prev) => ({
        ...prev,
        ...(remoteProgress ?? {}),
        playerName: user.username,
        onboarded: true,
      }));
    }
  }

  return (
    <div className="app-shell" data-theme={progress.theme}>
      <TopHud progress={progress} onOpenSettings={(tab = 'class') => setModalTab(tab)} />

      <main className="container">
        {/* One-Tap Gameplay Mode + Visual Theme Switcher */}
        <section className="control-ribbon" aria-label="Choose gameplay style and visual theme">
          <div className="mode-tabs" role="tablist">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                id={`mode-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={progress.mode === id}
                className={`btn ${progress.mode === id ? 'btn-active' : ''}`}
                onClick={() => updateProgress({ mode: id })}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="theme-pills" aria-label="Switch visual theme">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 800, opacity: 0.85, marginRight: 2 }}>
              <Palette size={14} /> Theme:
            </span>
            {THEMES.map((t) => (
              <button
                key={t.id}
                id={`theme-btn-${t.id}`}
                type="button"
                className={`btn btn-sm ${progress.theme === t.id ? 'btn-blue' : ''}`}
                onClick={() => updateProgress({ theme: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        {/* Active Gameplay Mode */}
        {progress.mode === 'lab' && (
          <LabDeckMode
            grade={progress.grade}
            completedLabs={progress.completedLabs}
            onCompleteLab={handleCompleteLab}
          />
        )}

        {progress.mode === 'sprint' && (
          <OrbitSprintMode
            grade={progress.grade}
            board={progress.board}
            completedChapters={progress.completedChapters}
            onAnswer={handleAnswer}
            onChapterComplete={handleChapterComplete}
          />
        )}

        {progress.mode === 'bridge' && (
          <StarBridgeMode
            grade={progress.grade}
            board={progress.board}
            defeatedBosses={progress.defeatedBosses}
            onAnswer={handleAnswer}
            onBossDefeated={handleBossDefeated}
          />
        )}
      </main>

      {modalTab && (
        <SetupModal
          initialTab={modalTab}
          progress={progress}
          cloudConfigured={cloudConfigured}
          cloudUser={cloudUser}
          onCloudAuthChange={handleCloudAuthChange}
          onUpdate={updateProgress}
          onImportState={(imported) => setProgress(imported)}
          onReset={() => setProgress(resetProgress())}
          onClose={() => setModalTab(null)}
        />
      )}
    </div>
  );
}

export default App;
