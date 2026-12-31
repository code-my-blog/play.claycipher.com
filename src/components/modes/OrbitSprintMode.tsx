import { ArrowRight, Flame, Lightbulb, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ART } from '../../assets/art';
import { difficultyLabel, type AdaptiveMap } from '../../engine/adaptive';
import { difficultyForPlayLevel, nextPlayLevel } from '../../engine/promotion';
import { getChaptersFor, SUBJECT_META } from '../../engine/curriculum';
import { buildTrackedQuestionDeck } from '../../engine/questionBank';
import { questionKey } from '../../engine/questionPicker';
import { formatScore, type ScoreBucket } from '../../engine/scoring';
import { buildCompletedSet, reviewFromQuestion } from '../../engine/setHistory';
import { elapsedSince } from '../../engine/setTimer';
import { sessionProgressLabel } from '../../engine/sessionLength';
import type { BoardTrack, CompletedSet, CurriculumMode, CurriculumTrackId, DifficultyId, GameModeId, Grade, QuizQuestion, SetReviewItem, SubjectId } from '../../types/game';
import { chapterMission } from '../../engine/story';
import { useMissionGate } from '../../engine/storyHooks';
import { ChoiceToggle } from '../ChoiceToggle';
import { TrackNotReady } from '../TrackNotReady';
import { EndOfSetScreen } from '../EndOfSetScreen';
import { PostSetActions } from '../PostSetActions';
import { HintNudge } from '../HintNudge';
import { HintReveal } from '../HintReveal';
import { MathText } from '../MathText';
import { SessionStopBar } from '../SessionStopBar';
import { MissionBrief } from '../MissionBrief';
import { SetTimer } from '../SetTimer';

interface OrbitSprintModeProps {
  grade: Grade;
  board: BoardTrack;
  curriculumMode?: CurriculumMode;
  curriculumTracks?: CurriculumTrackId[];
  completedChapters: string[];
  onAnswer: (
    subject: SubjectId,
    isCorrect: boolean,
    bonusXp?: number,
    question?: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
    scoreKey?: string
  ) => void;
  onChapterComplete: (chapterId: string) => void;
  onAttemptComplete: (options: { subject?: SubjectId; chapterId?: string | null; mode: GameModeId }) => void;
  scoredQuestionKeys: string[];
  chapterScores: Record<string, ScoreBucket>;
  subjectScores: Record<string, ScoreBucket>;
  overallScore: ScoreBucket;
  seenQuestionKeys: string[];
  lastQuestionKey: string | null;
  focusSubjects: SubjectId[];
  difficulty: DifficultyId;
  adaptiveLevels: AdaptiveMap;
  negativeMarking: boolean;
  timedSets: boolean;
  questionCount: number;
  promotionBarPercent: number;
  playLevel: number;
  perpetual: boolean;
  onDeckServed: (seenKeys: string[], lastKey: string | null) => void;
  onSetComplete: (set: CompletedSet) => void;
  onLevelUp: () => void;
}

export function OrbitSprintMode({
  grade,
  board,
  curriculumMode,
  curriculumTracks,
  completedChapters,
  onAnswer,
  onChapterComplete,
  onAttemptComplete,
  scoredQuestionKeys,
  chapterScores,
  overallScore,
  seenQuestionKeys,
  lastQuestionKey,
  focusSubjects,
  difficulty,
  adaptiveLevels,
  negativeMarking,
  timedSets,
  questionCount,
  promotionBarPercent,
  playLevel,
  perpetual,
  onDeckServed,
  onSetComplete,
  onLevelUp,
}: OrbitSprintModeProps) {
  const playDifficulty = difficultyForPlayLevel(difficulty, playLevel);
  const dealCount = perpetual ? 1 : questionCount;
  const chapters = useMemo(() => getChaptersFor(grade, board, curriculumTracks), [grade, board, curriculumTracks]);
  const trackOptions = { curriculumMode, curriculumTracks };
  const blockedKeys = Array.from(new Set([...seenQuestionKeys, ...scoredQuestionKeys]));
  const adaptiveRef = useRef(adaptiveLevels);
  const blockedRef = useRef(blockedKeys);
  useEffect(() => {
    adaptiveRef.current = adaptiveLevels;
    blockedRef.current = blockedKeys;
  }, [adaptiveLevels, blockedKeys]);
  const roundKey = `${grade}:${board}:${curriculumMode ?? ''}:${(curriculumTracks ?? []).join(',')}:${difficulty}:${focusSubjects.join(',')}:${questionCount}:${perpetual ? 'p' : 'f'}`;
  // null means "Random All-Subjects Mix"
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [deck, setDeck] = useState<QuizQuestion[]>(() =>
    buildTrackedQuestionDeck(grade, board, {
      count: dealCount,
      seenKeys: blockedKeys,
      lastKey: lastQuestionKey,
      focusSubjects,
      difficulty: playDifficulty,
      adaptiveLevels,
      hardUnseen: true,
      ...trackOptions,
    }).deck
  );
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [roundScore, setRoundScore] = useState(0);
  const [roundCombo, setRoundCombo] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [practiceOnly, setPracticeOnly] = useState(false);
  const [finishedSet, setFinishedSet] = useState<CompletedSet | null>(null);
  const reviewRef = useRef<SetReviewItem[]>([]);
  const startedAtRef = useRef(0);
  const [timerKey, setTimerKey] = useState('orbit-start');
  const [loadedRoundKey, setLoadedRoundKey] = useState(roundKey);
  const { showMission, startSet } = useMissionGate(`${roundKey}:${timerKey}`);

  if (loadedRoundKey !== roundKey) {
    setLoadedRoundKey(roundKey);
    setActiveChapterId(null);
    setDeck(
      buildTrackedQuestionDeck(grade, board, {
        count: dealCount,
        seenKeys: blockedKeys,
        lastKey: lastQuestionKey,
        focusSubjects,
        difficulty: playDifficulty,
        adaptiveLevels,
        hardUnseen: true,
        ...trackOptions,
      }).deck
    );
    setIdx(0);
    setSelectedOpt(null);
    setShowHint(false);
    setRoundScore(0);
    setRoundCombo(0);
    setRoundDone(false);
    setPracticeOnly(false);
    setFinishedSet(null);
    setTimerKey(`orbit-${roundKey}`);
  }

  useEffect(() => {
    reviewRef.current = [];
    startedAtRef.current = Date.now();
  }, [roundKey]);

  const activeChapter = chapters.find((c) => c.id === activeChapterId) ?? null;

  function startRound(chapterId: string | null, level = playLevel) {
    const ch = chapters.find((c) => c.id === chapterId);
    const startDifficulty = difficultyForPlayLevel(difficulty, level);
    const picked = buildTrackedQuestionDeck(grade, board, {
      subject: ch?.subject,
      chapterId: ch?.id,
      count: dealCount,
      seenKeys: blockedKeys,
      lastKey: lastQuestionKey,
      focusSubjects: chapterId ? undefined : focusSubjects,
      difficulty: startDifficulty,
      adaptiveLevels,
      hardUnseen: true,
      ...trackOptions,
    });
    onDeckServed(picked.seenKeys, picked.lastKey);
    setActiveChapterId(chapterId);
    setDeck(picked.deck);
    setIdx(0);
    setSelectedOpt(null);
    setShowHint(false);
    setRoundScore(0);
    setRoundCombo(0);
    setRoundDone(false);
    setPracticeOnly(false);
    reviewRef.current = [];
    setFinishedSet(null);
    startedAtRef.current = Date.now();
    setTimerKey(`orbit-${Date.now()}`);
  }

  useEffect(() => {
    if (deck.length === 0) return;
    const keys = deck.map(questionKey);
    onDeckServed(Array.from(new Set([...seenQuestionKeys, ...keys])), keys[keys.length - 1] ?? lastQuestionKey);
    // Persist the questions shown in this round so the next round can skip them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck]);

  const currentQ = deck[idx];

  function handleSelect(optIdx: number) {
    if (selectedOpt !== null || !currentQ) return;
    setSelectedOpt(optIdx);
    const correct = optIdx === currentQ.correctIndex;
    const key = questionKey(currentQ);
    const alreadyScored = scoredQuestionKeys.includes(key);
    setPracticeOnly(alreadyScored);
    if (!alreadyScored) {
      onAnswer(currentQ.subject, correct, 0, currentQ, key);
    }
    onDeckServed(
      seenQuestionKeys.includes(key) ? seenQuestionKeys : [...seenQuestionKeys, key],
      key
    );
    const nextReview = [...reviewRef.current, reviewFromQuestion(currentQ, optIdx, alreadyScored)];
    reviewRef.current = nextReview;
    if (correct) {
      if (!alreadyScored) setRoundScore((s) => s + 1);
      setRoundCombo((c) => c + 1);
    } else {
      if (!alreadyScored && negativeMarking) setRoundScore((s) => s - 1);
      setRoundCombo(0);
    }
  }

  function pickAdaptiveFollowUp(extraSeen: string[]) {
    return buildTrackedQuestionDeck(grade, board, {
      subject: activeChapter?.subject,
      chapterId: activeChapter?.id,
      count: 1,
      seenKeys: Array.from(new Set([...blockedRef.current, ...extraSeen])),
      lastKey: lastQuestionKey,
      focusSubjects: activeChapterId ? undefined : focusSubjects,
      difficulty: playDifficulty,
      adaptiveLevels: adaptiveRef.current,
      hardUnseen: true,
      ...trackOptions,
    });
  }

  function finishRound() {
    const set = buildCompletedSet({
      mode: 'sprint',
      title: activeChapter ? `Orbit Sprint • ${activeChapter.title}` : 'Orbit Sprint • Random Mix',
      items: reviewRef.current,
      negativeMarking,
      elapsedSeconds: timedSets ? elapsedSince(startedAtRef.current) : undefined,
    });
    setFinishedSet(set);
    setRoundDone(true);
    onSetComplete(set);
    onAttemptComplete({
      subject: activeChapter?.subject,
      chapterId: activeChapterId,
      mode: 'sprint',
    });
    if (activeChapterId && roundScore >= 3) {
      onChapterComplete(activeChapterId);
    }
  }

  function handleStop() {
    if (roundDone) return;
    finishRound();
  }

  function handleNext() {
    if (!perpetual && idx + 1 >= questionCount) {
      finishRound();
      return;
    }
    const used = deck.map(questionKey);
    const picked = pickAdaptiveFollowUp(used);
    if (picked.deck[0]) {
      onDeckServed(picked.seenKeys, picked.lastKey);
      setDeck((prev) => {
        const copy = [...prev];
        if (perpetual) copy.push(picked.deck[0]);
        else copy[idx + 1] = picked.deck[0];
        return copy;
      });
    } else if (perpetual) {
      finishRound();
      return;
    }
    setIdx((i) => i + 1);
    setSelectedOpt(null);
    setShowHint(false);
    setPracticeOnly(false);
  }

  const handleNextRef = useRef(handleNext);
  useEffect(() => {
    handleNextRef.current = handleNext;
  });

  useEffect(() => {
    if (selectedOpt === null || !currentQ) return;
    if (selectedOpt !== currentQ.correctIndex) return;
    const timer = window.setTimeout(() => handleNextRef.current(), 1100);
    return () => window.clearTimeout(timer);
    // Auto-advance only after a correct answer so the kid can read a miss.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOpt, idx, currentQ?.id]);

  return (
    <div className="game-card">
      {/* Illustrated Nano Banana Solar Orbit Map Banner */}
      <div className="scene-banner" style={{ backgroundImage: `url(${ART.orbitBg})` }}>
        <div className="scene-banner-content">
          <h1 className="scene-banner-title">Orbit Sprint</h1>
          <p className="scene-banner-sub">Tap Chapter to pick a station or a Random Mix. You can play any class, lab, or boss. Nothing is locked. Your scores keep adding up.</p>
        </div>
        <img src={ART.hero} alt="AstroBubby" className="scene-mascot-peek" />
      </div>

      <div className="game-card-body">
        <ChoiceToggle
          id="chapter-toggle-btn"
          label="Chapter"
          valueLabel={activeChapter ? activeChapter.title : 'Random Mix'}
          selectedId={activeChapterId ?? 'mix'}
          options={[
            { id: 'mix', label: 'Random Mix', detail: 'All subjects' },
            ...chapters.map((chapter) => ({
              id: chapter.id,
              label: chapter.title,
              detail: `${SUBJECT_META[chapter.subject].label}${completedChapters.includes(chapter.id) ? ' • done' : ''}${chapterScores[`chapter:${chapter.id}`] ? ` • ${formatScore(chapterScores[`chapter:${chapter.id}`])}` : ''}`,
            })),
          ]}
          onSelect={(id) => startRound(id === 'mix' ? null : id)}
        />

        <div className="sprint-grid sprint-grid-single">
          {/* ACTIVE SPRINT STAGE */}
          <div
            style={{
              padding: 18,
              borderRadius: 'var(--radius-md)',
              border: '2.5px solid var(--border-ink)',
              background: 'var(--bg-elevated)',
            }}
          >
            {showMission && !roundDone ? (
              <MissionBrief
                {...chapterMission(activeChapterId, activeChapter?.title)}
                onStart={() => {
                  startedAtRef.current = Date.now();
                  startSet();
                }}
              />
            ) : roundDone && finishedSet ? (
              <EndOfSetScreen
                set={finishedSet}
                overallScore={overallScore}
                showOpenPlay={false}
                actions={
                  <PostSetActions
                    set={finishedSet}
                    promotionBarPercent={promotionBarPercent}
                    playLevel={playLevel}
                    onMasterMore={() => startRound(activeChapterId)}
                    onLevelUp={() => {
                      onLevelUp();
                      startRound(activeChapterId, nextPlayLevel(playLevel));
                    }}
                    extra={
                      <button type="button" className="btn" onClick={() => startRound(null)}>
                        <Shuffle size={16} /> Random Mix
                      </button>
                    }
                  />
                }
              />
            ) : deck.length === 0 ? (
              <TrackNotReady />
            ) : currentQ ? (
              <div>
                {/* Progress & Combo Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--c-blue)', textTransform: 'uppercase' }}>
                    {activeChapter ? activeChapter.title : 'Random Mix'} • {SUBJECT_META[currentQ.subject].label} • {difficultyLabel(currentQ.difficulty)} • {sessionProgressLabel(idx, questionCount, perpetual)}
                  </span>
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    <SetTimer timed={timedSets} active={!roundDone && !showMission} resetKey={timerKey} />
                    <span className="stat-chip accent" style={{ padding: '4px 10px', fontSize: '12px' }}>
                      <Flame size={13} /> {roundCombo}x Combo
                    </span>
                  </span>
                </div>

                {/* Progress Track */}
                <div style={{ width: '100%', height: 9, borderRadius: 99, background: 'var(--bg-subtle)', border: '1.5px solid var(--border-ink)', overflow: 'hidden', marginBottom: 16 }}>
                  <div
                    style={{
                      width: `${perpetual ? Math.min(100, ((idx + (selectedOpt !== null ? 1 : 0)) % 20) * 5) : ((idx + (selectedOpt !== null ? 1 : 0)) / questionCount) * 100}%`,
                      height: '100%',
                      background: 'var(--btn-primary-bg)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                <h2 style={{ margin: '0 0 8px', fontSize: '18px', lineHeight: 1.4 }}>{currentQ.prompt}</h2>

                {currentQ.formula && (
                  <div className="formula-box">
                    <MathText latex={currentQ.formula} displayMode />
                  </div>
                )}

                <div className="options-grid" style={{ marginTop: 14 }}>
                  {currentQ.options.map((opt, optIdx) => {
                    let cls = 'option-tile';
                    if (selectedOpt !== null) {
                      if (optIdx === currentQ.correctIndex) cls += ' correct';
                      else if (optIdx === selectedOpt) cls += ' wrong';
                    }
                    return (
                      <button
                        key={opt + optIdx}
                        type="button"
                        className={cls}
                        disabled={selectedOpt !== null}
                        onClick={() => handleSelect(optIdx)}
                      >
                        <span className="option-letter">{String.fromCharCode(65 + optIdx)}</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                <HintNudge
                  resetKey={currentQ.id + String(idx)}
                  active={selectedOpt === null && !showHint}
                  onAccept={() => setShowHint(true)}
                />

                {showHint && selectedOpt === null && <HintReveal hint={currentQ.hint} />}

                {selectedOpt !== null && (
                  <div className={`feedback-banner ${selectedOpt === currentQ.correctIndex ? 'success' : 'error'}`}>
                    <strong>
                      {practiceOnly
                        ? 'This is practice. I already counted this question, so your stored score stays the same.'
                        : selectedOpt === currentQ.correctIndex
                          ? "Yes! That's it."
                          : "Good try. Here's how I got it:"}
                    </strong>{' '}
                    {currentQ.explanation}
                  </div>
                )}

                <SessionStopBar perpetual={perpetual} answered={idx + (selectedOpt !== null ? 1 : 0)} onStop={handleStop} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-accent"
                    disabled={selectedOpt !== null}
                    onClick={() => setShowHint(true)}
                  >
                    <Lightbulb size={15} /> Hint
                  </button>

                  {selectedOpt !== null && selectedOpt !== currentQ.correctIndex && (
                    <button type="button" className="btn btn-primary" onClick={handleNext}>
                      {!perpetual && idx + 1 >= questionCount ? 'Finish Orbit' : 'Next Question'} <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
