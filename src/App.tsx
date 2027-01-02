import { useEffect, useRef, useState } from 'react';
import { AchievementsScreen } from './components/AchievementsScreen';
import { EndOfSetScreen } from './components/EndOfSetScreen';
import { FinishedSetsScreen } from './components/FinishedSetsScreen';
import { GamePanel } from './components/GamePanel';
import { KnowledgeGraphScreen } from './components/KnowledgeGraphScreen';
import { MilestonesScreen } from './components/MilestonesScreen';
import { formatScore } from './engine/scoring';
import { LandingScreen } from './components/LandingScreen';
import { ModePickScreen } from './components/ModePickScreen';
import { PlayMenu } from './components/PlayMenu';
import { PreferenceScreen } from './components/PreferenceScreen';
import { PrivacyScreen } from './components/PrivacyScreen';
import { RankMap } from './components/RankMap';
import { SetupModal } from './components/SetupModal';
import { TopHud } from './components/TopHud';
import { LabDeckMode } from './components/modes/LabDeckMode';
import { OrbitSprintMode } from './components/modes/OrbitSprintMode';
import { RevisionMode } from './components/modes/RevisionMode';
import { StarBridgeMode } from './components/modes/StarBridgeMode';
import { fetchCloudSession, syncProgressToCloud, type CloudUser } from './engine/cloudSync';
import { syncQuestionBank } from './engine/questionBankStore';
import { syncLabBank } from './engine/labBankStore';
import { CHAPTER_MAP } from './engine/curriculum';
import {
  appendMilestone,
  masteredConceptLabels,
  preferenceSummary,
  preferencesChanged,
  restoreMilestone,
} from './engine/milestones';
import {
  hasScoredQuestion,
  loadProgress,
  mergeProgress,
  recordAnswer,
  recordAttempt,
  rememberQuestions,
  resetPreferences,
  resetProgress,
  saveProgress,
} from './engine/storage';
import { applyRankFromSet, rankProgress, startRankTest } from './engine/ranks';
import { nextPlayLevel, normalizePlayLevel, normalizePromotionBar } from './engine/promotion';
import { isPerpetualSession, resolveSessionQuestionCount, sessionHudLabel } from './engine/sessionLength';
import { celebrationSoundAllowed, streakReachedCelebration } from './engine/streakCelebration';
import { playStreakCelebrationSound } from './engine/streakSound';
import { StreakCelebration, type StreakCelebrationBurst } from './components/StreakCelebration';
import { appendCompletedSet } from './engine/setHistory';
import { prepareReadyPool } from './engine/readyPool';
import { archivePath, readArchiveRoute, type ArchiveRoute } from './engine/archiveRoute';
import { StoryProvider } from './engine/storyContext';
import type { CompletedSet, GameModeId, PlayerProgress, QuizQuestion, SubjectId } from './types/game';

function isNativeApp(): boolean {
  const capacitor = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(capacitor?.isNativePlatform?.());
}

function isCompactPlayLayout(): boolean {
  if (typeof window === 'undefined') return false;
  return isNativeApp() || window.matchMedia('(max-width: 980px)').matches;
}

export function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [celebration, setCelebration] = useState<StreakCelebrationBurst | null>(null);
  const [modalTab, setModalTab] = useState<'preferences' | 'settings' | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [welcomeDone, setWelcomeDone] = useState(false);
  const [historySetId, setHistorySetId] = useState<string | null>(null);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [knowledgeOpen, setKnowledgeOpen] = useState(false);
  const [archiveRoute, setArchiveRoute] = useState<ArchiveRoute | null>(() =>
    typeof window === 'undefined' ? null : readArchiveRoute()
  );
  const [panelOpen, setPanelOpen] = useState(false);
  const [compactLayout, setCompactLayout] = useState(() => isCompactPlayLayout());
  const [cloudConfigured, setCloudConfigured] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const syncTimer = useRef<number | null>(null);
  const seenStreak = useRef(progress.streak);
  const bankGrade = progress.grade;
  const bankDifficulty = progress.difficulty;
  const bankMode = progress.curriculumMode;
  const bankTracks = progress.curriculumTracks;
  const bankSubjects = progress.focusSubjects;

  useEffect(() => {
    const update = () => setCompactLayout(isCompactPlayLayout());
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const syncRoute = () => setArchiveRoute(readArchiveRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  function openArchive(route: ArchiveRoute) {
    window.history.pushState({}, '', archivePath(route));
    setArchiveRoute(route);
    setModalTab(null);
    setAchievementsOpen(false);
  }

  function closeArchive() {
    window.history.pushState({}, '', '/');
    setArchiveRoute(null);
  }

  const panelVisible = panelOpen && !progress.focusMode;

  useEffect(() => {
    if (!panelVisible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPanelOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelVisible]);

  useEffect(() => {
    let active = true;
    void Promise.all([syncQuestionBank(progress), syncLabBank(progress.grade)]).then(([result]) => {
      if (!active || !result.configured) return;
      setProgress((prev) => prepareReadyPool(prev));
    });
    return () => {
      active = false;
    };
    // The bank sync reads the latest saved class, difficulty, subjects, and tracks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankGrade, bankDifficulty, bankMode, bankTracks, bankSubjects]);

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
    setProgress((prev) => {
      const next = { ...prev, ...patch };
      if (next.preferencesSet && preferencesChanged(prev, next)) {
        return appendMilestone(next, 'preferences', `Preferences saved • ${preferenceSummary(next)}`);
      }
      return next;
    });
  }

  function handlePreferenceSave(patch: Partial<PlayerProgress>) {
    setProgress((prev) => {
      const next = {
        ...prev,
        ...patch,
        preferencesSet: true,
        preferencesCleared: false,
      };
      return appendMilestone(next, 'preferences', `Preferences saved • ${preferenceSummary(next)}`);
    });
  }

  useEffect(() => {
    const previous = seenStreak.current;
    seenStreak.current = progress.streak;
    if (!streakReachedCelebration(previous, progress.streak)) return;
    const quiet = !celebrationSoundAllowed({
      focusMode: progress.focusMode,
      soundEnabled: progress.soundEnabled,
    });
    if (!quiet) playStreakCelebrationSound();
    setCelebration({
      id: Date.now(),
      streak: progress.streak,
      rankName: rankProgress(progress).current.name,
      quiet,
    });
  }, [progress]);

  function handleAnswer(
    subject: SubjectId,
    isCorrect: boolean,
    bonusXp = 0,
    question?: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
    scoreKey?: string
  ) {
    setProgress((prev) => {
      const next = recordAnswer(prev, subject, isCorrect, bonusXp, question, scoreKey, prev.mode);
      const labels = masteredConceptLabels(prev.mastery, next.mastery);
      if (labels.length === 0) return next;
      return appendMilestone(next, 'mastery', labels[0]);
    });
  }

  function handleAttempt(options: { subject?: SubjectId; chapterId?: string | null; mode: GameModeId }) {
    setProgress((prev) => {
      const next = recordAttempt(prev, options);
      if (options.mode === 'sprint') {
        const chapter = options.chapterId ? CHAPTER_MAP.find((item) => item.id === options.chapterId)?.title : 'Random mix';
        return appendMilestone(next, 'game', `Finished Orbit Sprint • ${chapter ?? 'round'}`);
      }
      if (options.mode === 'revise' || options.mode === 'exam') {
        return appendMilestone(next, 'game', options.mode === 'exam' ? 'Finished exam revision set' : 'Finished revision round');
      }
      return next;
    });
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
      return appendMilestone(
        {
          ...recordAttempt(updated, { subject, mode: 'lab' }),
          completedLabs: [...updated.completedLabs, labId],
        },
        'game',
        `Finished lab • ${labTitle}`
      );
    });
  }

  function handleChapterComplete(chapterId: string) {
    setProgress((prev) => {
      if (prev.completedChapters.includes(chapterId)) return prev;
      const title = CHAPTER_MAP.find((item) => item.id === chapterId)?.title ?? chapterId;
      return appendMilestone(
        { ...prev, completedChapters: [...prev.completedChapters, chapterId] },
        'game',
        `Finished chapter • ${title}`
      );
    });
  }

  function handleBossDefeated(bossId: string) {
    setProgress((prev) => {
      if (prev.defeatedBosses.includes(bossId)) return prev;
      return appendMilestone(
        { ...prev, defeatedBosses: [...prev.defeatedBosses, bossId] },
        'game',
        'Won a Star Bridge battle'
      );
    });
  }

  function handleCloudAuthChange(user: CloudUser | null, remoteProgress?: Partial<PlayerProgress> | null) {
    setCloudUser(user);
    if (user) {
      setProgress((prev) => ({
        ...mergeProgress(prev, remoteProgress),
        playerName: user.username,
        onboarded: true,
      }));
    }
  }

  function handleResetPreferences() {
    setProgress((prev) => {
      const withMilestone = appendMilestone(prev, 'reset', `Before preference reset • ${preferenceSummary(prev)}`);
      return resetPreferences(withMilestone);
    });
    setModalTab(null);
    setWelcomeDone(false);
  }

  function handleRestoreMilestone(milestoneId: string) {
    setProgress((prev) => restoreMilestone(prev, milestoneId) ?? prev);
    setModalTab(null);
    closeArchive();
  }

  function handleSetComplete(set: CompletedSet) {
    setProgress((prev) => applyRankFromSet(appendCompletedSet(prev, set), set, { asTest: Boolean(prev.rankTestPending) }));
  }

  function handleStartRankTest() {
    setProgress((prev) => startRankTest(prev));
  }

  function handleLevelUp() {
    setProgress((prev) => ({ ...prev, playLevel: nextPlayLevel(prev.playLevel) }));
  }

  const historySet = (progress.completedSets ?? []).find((set) => set.id === historySetId) ?? null;
  const showQuietWelcome = !progress.preferencesSet && !welcomeDone;
  const playStarted = progress.preferencesSet && progress.modeChosen;
  const perpetualSession = isPerpetualSession(progress.sessionLength);
  const sessionQuestionCount = perpetualSession ? 1 : resolveSessionQuestionCount(progress);

  const revisionProps = {
    grade: progress.grade,
    board: progress.board,
    curriculumMode: progress.curriculumMode,
    curriculumTracks: progress.curriculumTracks,
    onAnswer: handleAnswer,
    onAttemptComplete: handleAttempt,
    scoredQuestionKeys: progress.scoredQuestionKeys,
    overallScore: progress.overallScore,
    seenQuestionKeys: progress.seenQuestionKeys,
    lastQuestionKey: progress.lastQuestionKey,
    focusSubjects: progress.focusSubjects,
    difficulty: progress.difficulty,
    adaptiveLevels: progress.adaptiveLevels,
    negativeMarking: progress.negativeMarking,
    timedSets: progress.timedSets,
    questionCount: sessionQuestionCount,
    perpetual: perpetualSession,
    promotionBarPercent: normalizePromotionBar(progress.promotionBarPercent),
    playLevel: normalizePlayLevel(progress.playLevel),
    onDeckServed: handleDeckServed,
    onSetComplete: handleSetComplete,
    onLevelUp: handleLevelUp,
  };

  return (
    <StoryProvider storyOn={!progress.focusMode}>
    <div className={`app-shell ${progress.focusMode ? 'focus-mode' : ''} ${compactLayout ? 'compact-play' : 'wide-play'}`} data-theme={progress.theme}>
      {showQuietWelcome && (
        <LandingScreen
          onContinue={() => {
            setWelcomeDone(true);
            updateProgress({ landingSeen: true });
          }}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />
      )}
      {!showQuietWelcome && !progress.preferencesSet && (
        <PreferenceScreen progress={progress} onSave={handlePreferenceSave} />
      )}
      {!showQuietWelcome && progress.preferencesSet && !progress.modeChosen && (
        <ModePickScreen
          onPick={(mode) => updateProgress({ mode, modeChosen: true })}
        />
      )}
      {privacyOpen && <PrivacyScreen onClose={() => setPrivacyOpen(false)} />}
      <TopHud
        progress={progress}
        onOpenSettings={(tab = 'settings') => setModalTab(tab)}
        onOpenPreferences={() => setModalTab('preferences')}
        onOpenAchievements={() => setAchievementsOpen(true)}
        onOpenKnowledgeGraph={() => setKnowledgeOpen(true)}
      />
      <StreakCelebration burst={celebration} streak={progress.streak} onDone={() => setCelebration(null)} />

      {!progress.focusMode && (
        <button
          id="game-panel-line"
          type="button"
          className="game-panel-line"
          aria-expanded={panelVisible}
          aria-controls={compactLayout ? 'game-panel-popup' : 'game-panel-sidebar'}
          onClick={() => setPanelOpen((open) => !open)}
        >
          {panelVisible
            ? 'Hide my play'
            : `My play • ${sessionHudLabel(progress)} • ${formatScore(progress.overallScore)} • streak ${progress.streak}`}
        </button>
      )}

      {playStarted && !progress.focusMode ? (
        <RankMap rankId={progress.rankId} progress={progress} onStartRankTest={handleStartRankTest} />
      ) : null}

      {playStarted && progress.rankTestPending ? (
        <p className="rank-test-banner" role="status">
          This next finished set is a rank test. Pass it at {rankProgress(progress).scoreBar ?? 90}% or better.
        </p>
      ) : null}

      <div className={`play-layout ${panelVisible && !compactLayout ? '' : 'play-layout-single'}`}>
      <main className="container">
        <PlayMenu
          mode={progress.mode}
          theme={progress.theme}
          onMode={(mode) => updateProgress({ mode, modeChosen: true })}
          onTheme={(theme) => updateProgress({ theme })}
        />

        {progress.mode === 'lab' && (
          <LabDeckMode
            grade={progress.grade}
            completedLabs={progress.completedLabs}
            focusSubjects={progress.focusSubjects}
            labScore={progress.modeScores['mode:lab']}
            overallScore={progress.overallScore}
            onCompleteLab={handleCompleteLab}
            onSetComplete={handleSetComplete}
            timedSets={progress.timedSets}
            promotionBarPercent={normalizePromotionBar(progress.promotionBarPercent)}
            playLevel={normalizePlayLevel(progress.playLevel)}
            onLevelUp={handleLevelUp}
            questionCount={sessionQuestionCount}
            perpetual={perpetualSession}
            seenLabIds={progress.completedLabs}
            curriculumTracks={progress.curriculumTracks}
          />
        )}

        {progress.mode === 'sprint' && (
          <OrbitSprintMode
            grade={progress.grade}
            board={progress.board}
            curriculumMode={progress.curriculumMode}
            curriculumTracks={progress.curriculumTracks}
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
            timedSets={progress.timedSets}
            questionCount={sessionQuestionCount}
            perpetual={perpetualSession}
            promotionBarPercent={normalizePromotionBar(progress.promotionBarPercent)}
            playLevel={normalizePlayLevel(progress.playLevel)}
            onDeckServed={handleDeckServed}
            onSetComplete={handleSetComplete}
            onLevelUp={handleLevelUp}
          />
        )}

        {progress.mode === 'bridge' && (
          <StarBridgeMode
            grade={progress.grade}
            board={progress.board}
            curriculumMode={progress.curriculumMode}
            curriculumTracks={progress.curriculumTracks}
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
            timedSets={progress.timedSets}
            questionCount={sessionQuestionCount}
            perpetual={perpetualSession}
            promotionBarPercent={normalizePromotionBar(progress.promotionBarPercent)}
            playLevel={normalizePlayLevel(progress.playLevel)}
            onDeckServed={handleDeckServed}
            onSetComplete={handleSetComplete}
            onLevelUp={handleLevelUp}
          />
        )}

        {progress.mode === 'revise' && (
          <RevisionMode path="topic" {...revisionProps} modeScore={progress.modeScores['mode:revise']} />
        )}

        {progress.mode === 'exam' && (
          <RevisionMode path="exam" {...revisionProps} modeScore={progress.modeScores['mode:exam']} />
        )}
      </main>
      {panelVisible && !compactLayout && (
        <div id="game-panel-sidebar" className="game-panel-sidebar">
          <GamePanel
            progress={progress}
            onOpenSet={(setId) => {
              setHistorySetId(setId);
            }}
            onStartRankTest={handleStartRankTest}
          />
        </div>
      )}
      </div>

      {panelVisible && compactLayout && (
        <div
          id="game-panel-popup"
          className="game-panel-popup"
          role="dialog"
          aria-modal="true"
          aria-label="My game panel"
          onClick={() => setPanelOpen(false)}
        >
          <div className="game-panel-popup-card" onClick={(event) => event.stopPropagation()}>
            <GamePanel
              progress={progress}
              onOpenSet={(setId) => { setPanelOpen(false); setHistorySetId(setId); }}
              onStartRankTest={handleStartRankTest}
            />
            <button type="button" className="btn btn-primary" onClick={() => setPanelOpen(false)}>
              Back to my question
            </button>
          </div>
        </div>
      )}

      {modalTab && (
        <SetupModal
          initialTab={modalTab}
          progress={progress}
          cloudConfigured={cloudConfigured}
          cloudUser={cloudUser}
          onCloudAuthChange={handleCloudAuthChange}
          onUpdate={updateProgress}
          onImportState={(imported) => setProgress(imported)}
          onReset={() => {
            setProgress(resetProgress());
            setWelcomeDone(false);
          }}
          onResetPreferences={handleResetPreferences}
          onRestoreMilestone={handleRestoreMilestone}
          onOpenCompletedSet={(setId) => {
            setModalTab(null);
            setHistorySetId(setId);
          }}
          onOpenFinishedSets={() => openArchive('finished-sets')}
          onOpenMilestones={() => openArchive('milestones')}
          onClose={() => setModalTab(null)}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />
      )}

      {achievementsOpen && (
        <AchievementsScreen
          progress={progress}
          onClose={() => setAchievementsOpen(false)}
          onOpenFinishedSets={() => openArchive('finished-sets')}
        />
      )}

      {knowledgeOpen && <KnowledgeGraphScreen progress={progress} onClose={() => setKnowledgeOpen(false)} />}

      {archiveRoute === 'finished-sets' && (
        <FinishedSetsScreen
          progress={progress}
          onOpenSet={(setId) => setHistorySetId(setId)}
          onClose={closeArchive}
        />
      )}

      {archiveRoute === 'milestones' && (
        <MilestonesScreen
          progress={progress}
          onRestoreMilestone={handleRestoreMilestone}
          onClose={closeArchive}
        />
      )}

      {historySet && (
        <div className="preference-screen set-history-overlay" role="dialog" aria-modal="true" aria-label="Saved set review">
          <div className="set-history-card">
            <EndOfSetScreen
              set={historySet}
              overallScore={progress.overallScore}
              readOnly
              onClose={() => setHistorySetId(null)}
            />
          </div>
        </div>
      )}

      {playStarted && (
        <p className="app-copyright">© 2026 Clay Cipher. AstroBubby.</p>
      )}
    </div>
    </StoryProvider>
  );
}

export default App;
