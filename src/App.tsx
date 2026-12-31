import { BookOpen, Compass, FlaskConical, GraduationCap, Palette, Swords } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LandingScreen } from './components/LandingScreen';
import { PreferenceScreen } from './components/PreferenceScreen';
import { PrivacyScreen } from './components/PrivacyScreen';
import { SetupModal } from './components/SetupModal';
import { TopHud } from './components/TopHud';
import { LabDeckMode } from './components/modes/LabDeckMode';
import { OrbitSprintMode } from './components/modes/OrbitSprintMode';
import { RevisionMode } from './components/modes/RevisionMode';
import { StarBridgeMode } from './components/modes/StarBridgeMode';
import { fetchCloudSession, syncProgressToCloud, type CloudUser } from './engine/cloudSync';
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
import type { GameModeId, PlayerProgress, QuizQuestion, SubjectId, ThemeId } from './types/game';

const MODES: { id: GameModeId; label: string; icon: typeof FlaskConical }[] = [
  { id: 'lab', label: 'Lab Deck', icon: FlaskConical },
  { id: 'sprint', label: 'Orbit Sprint', icon: Compass },
  { id: 'bridge', label: 'Star Bridge', icon: Swords },
  { id: 'revise', label: 'Revise', icon: BookOpen },
  { id: 'exam', label: 'Exam Prep', icon: GraduationCap },
];

const THEMES: { id: ThemeId; label: string }[] = [
  { id: 'cosmic', label: 'Cosmic' },
  { id: 'toybox', label: 'Toybox' },
  { id: 'pixel', label: 'Pixel' },
];

export function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [modalTab, setModalTab] = useState<'profile' | 'class' | 'stats' | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [cloudConfigured, setCloudConfigured] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const syncTimer = useRef<number | null>(null);

  useEffect(() => {
    document.getElementById(`mode-tab-${progress.mode}`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [progress.mode]);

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
  }

  function handleRestoreMilestone(milestoneId: string) {
    setProgress((prev) => restoreMilestone(prev, milestoneId) ?? prev);
    setModalTab(null);
  }

  const revisionProps = {
    grade: progress.grade,
    board: progress.board,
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
    onDeckServed: handleDeckServed,
  };

  return (
    <div className="app-shell" data-theme={progress.theme}>
      {!progress.landingSeen && (
        <LandingScreen onContinue={() => updateProgress({ landingSeen: true })} onOpenPrivacy={() => setPrivacyOpen(true)} />
      )}
      {progress.landingSeen && !progress.preferencesSet && (
        <PreferenceScreen progress={progress} onSave={handlePreferenceSave} />
      )}
      {privacyOpen && <PrivacyScreen onClose={() => setPrivacyOpen(false)} />}
      <TopHud progress={progress} onOpenSettings={(tab = 'class') => setModalTab(tab)} />

      <main className="container">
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
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '13px', fontWeight: 800, opacity: 0.85, marginRight: 2 }}>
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

        {progress.mode === 'revise' && (
          <RevisionMode path="topic" {...revisionProps} modeScore={progress.modeScores['mode:revise']} />
        )}

        {progress.mode === 'exam' && (
          <RevisionMode path="exam" {...revisionProps} modeScore={progress.modeScores['mode:exam']} />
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
          onResetPreferences={handleResetPreferences}
          onRestoreMilestone={handleRestoreMilestone}
          onClose={() => setModalTab(null)}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />
      )}
    </div>
  );
}

export default App;
