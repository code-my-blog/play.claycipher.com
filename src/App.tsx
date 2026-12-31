import { Compass, FlaskConical, Palette, Swords } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LandingScreen } from './components/LandingScreen';
import { PreferenceScreen } from './components/PreferenceScreen';
import { SetupModal } from './components/SetupModal';
import { TopHud } from './components/TopHud';
import { LabDeckMode } from './components/modes/LabDeckMode';
import { OrbitSprintMode } from './components/modes/OrbitSprintMode';
import { StarBridgeMode } from './components/modes/StarBridgeMode';
import { fetchCloudSession, syncProgressToCloud, type CloudUser } from './engine/cloudSync';
import { hasScoredQuestion, loadProgress, mergeProgress, recordAnswer, recordAttempt, rememberQuestions, resetProgress, saveProgress } from './engine/storage';
import type { GameModeId, PlayerProgress, QuizQuestion, SubjectId, ThemeId } from './types/game';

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
            ...mergeProgress(prev, status.progress),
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

  function handleAnswer(
    subject: SubjectId,
    isCorrect: boolean,
    bonusXp = 0,
    question?: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
    scoreKey?: string
  ) {
    setProgress((prev) => recordAnswer(prev, subject, isCorrect, bonusXp, question, scoreKey, prev.mode));
  }

  function handleAttempt(options: { subject?: SubjectId; chapterId?: string | null; mode: GameModeId }) {
    setProgress((prev) => recordAttempt(prev, options));
  }

  function handleDeckServed(seenKeys: string[], lastKey: string | null) {
    setProgress((prev) => rememberQuestions(prev, seenKeys, lastKey));
  }

  function handleCompleteLab(labId: string, subject: SubjectId, labTitle: string) {
    setProgress((prev) => {
      const scoreKey = `lab:${labId}`;
      if (prev.completedLabs.includes(labId) || hasScoredQuestion(prev, scoreKey)) return prev;
      const updated = recordAnswer(
        prev,
        subject,
        true,
        15,
        { subject, prompt: labTitle, explanation: labTitle },
        scoreKey,
        'lab'
      );
      return {
        ...recordAttempt(updated, { subject, mode: 'lab' }),
        completedLabs: [...updated.completedLabs, labId],
      };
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
        ...mergeProgress(prev, remoteProgress),
        playerName: user.username,
        onboarded: true,
        preferencesSet: remoteProgress?.preferencesSet ?? prev.preferencesSet ?? true,
      }));
    }
  }

  return (
    <div className="app-shell" data-theme={progress.theme}>
      {!progress.landingSeen && <LandingScreen onContinue={() => updateProgress({ landingSeen: true })} />}
      {progress.landingSeen && !progress.preferencesSet && <PreferenceScreen progress={progress} onSave={updateProgress} />}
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
            focusSubjects={progress.focusSubjects}
            labScore={progress.modeScores['mode:lab']}
            overallScore={progress.overallScore}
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
            onAttemptComplete={handleAttempt}
            scoredQuestionKeys={progress.scoredQuestionKeys}
            chapterScores={progress.chapterScores}
            subjectScores={progress.subjectScores}
            overallScore={progress.overallScore}
            seenQuestionKeys={progress.seenQuestionKeys}
            lastQuestionKey={progress.lastQuestionKey}
            focusSubjects={progress.focusSubjects}
            difficulty={progress.difficulty}
            adaptiveLevels={progress.adaptiveLevels}
            negativeMarking={progress.negativeMarking}
            onDeckServed={handleDeckServed}
          />
        )}

        {progress.mode === 'bridge' && (
          <StarBridgeMode
            grade={progress.grade}
            board={progress.board}
            defeatedBosses={progress.defeatedBosses}
            onAnswer={handleAnswer}
            onBossDefeated={handleBossDefeated}
            onAttemptComplete={handleAttempt}
            scoredQuestionKeys={progress.scoredQuestionKeys}
            overallScore={progress.overallScore}
            modeScore={progress.modeScores['mode:bridge']}
            seenQuestionKeys={progress.seenQuestionKeys}
            lastQuestionKey={progress.lastQuestionKey}
            focusSubjects={progress.focusSubjects}
            difficulty={progress.difficulty}
            adaptiveLevels={progress.adaptiveLevels}
            negativeMarking={progress.negativeMarking}
            onDeckServed={handleDeckServed}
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
