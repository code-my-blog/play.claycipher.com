import { ArrowRight, CheckCircle2, Flame, Lightbulb, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ART } from '../../assets/art';
import { difficultyLabel, resolveAdaptiveDifficulty, type AdaptiveMap } from '../../engine/adaptive';
import { getChaptersFor, SUBJECT_META } from '../../engine/curriculum';
import { buildTrackedQuestionDeck } from '../../engine/questionBank';
import { questionKey } from '../../engine/questionPicker';
import { formatScore, type ScoreBucket } from '../../engine/scoring';
import { buildCompletedSet, reviewFromQuestion } from '../../engine/setHistory';
import { elapsedSince } from '../../engine/setTimer';
import type { BoardTrack, CompletedSet, DifficultyId, GameModeId, Grade, QuizQuestion, SetReviewItem, SubjectId } from '../../types/game';
import { EndOfSetScreen } from '../EndOfSetScreen';
import { HintNudge } from '../HintNudge';
import { MathText } from '../MathText';
import { SetTimer } from '../SetTimer';

interface OrbitSprintModeProps {
  grade: Grade;
  board: BoardTrack;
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
  onDeckServed: (seenKeys: string[], lastKey: string | null) => void;
  onSetComplete: (set: CompletedSet) => void;
}

export function OrbitSprintMode({
  grade,
  board,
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
  onDeckServed,
  onSetComplete,
}: OrbitSprintModeProps) {
  const chapters = useMemo(() => getChaptersFor(grade, board), [grade, board]);
  const blockedKeys = Array.from(new Set([...seenQuestionKeys, ...scoredQuestionKeys]));
  const adaptiveRef = useRef(adaptiveLevels);
  const blockedRef = useRef(blockedKeys);
  useEffect(() => {
    adaptiveRef.current = adaptiveLevels;
    blockedRef.current = blockedKeys;
  }, [adaptiveLevels, blockedKeys]);
  const roundKey = `${grade}:${board}:${difficulty}:${focusSubjects.join(',')}`;
  // null means "Random All-Subjects Mix"
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [deck, setDeck] = useState<QuizQuestion[]>(() =>
    buildTrackedQuestionDeck(grade, board, {
      count: questionCount,
      seenKeys: blockedKeys,
      lastKey: lastQuestionKey,
      focusSubjects,
      difficulty,
      adaptiveLevels,
      hardUnseen: true,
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

  if (loadedRoundKey !== roundKey) {
    setLoadedRoundKey(roundKey);
    setActiveChapterId(null);
    setDeck(
      buildTrackedQuestionDeck(grade, board, {
        count: questionCount,
        seenKeys: blockedKeys,
        lastKey: lastQuestionKey,
        focusSubjects,
        difficulty,
        adaptiveLevels,
        hardUnseen: true,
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
  }

  useEffect(() => {
    reviewRef.current = [];
    startedAtRef.current = Date.now();
  }, [roundKey]);

  const activeChapter = chapters.find((c) => c.id === activeChapterId) ?? null;

  function startRound(chapterId: string | null) {
    const ch = chapters.find((c) => c.id === chapterId);
    const picked = buildTrackedQuestionDeck(grade, board, {
      subject: ch?.subject,
      chapterId: ch?.id,
      count: questionCount,
      seenKeys: blockedKeys,
      lastKey: lastQuestionKey,
      focusSubjects: chapterId ? undefined : focusSubjects,
      difficulty: resolveAdaptiveDifficulty(adaptiveLevels, difficulty, {
        subject: ch?.subject,
        chapterId: ch?.id,
      }),
      adaptiveLevels,
      hardUnseen: true,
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
    const target = resolveAdaptiveDifficulty(adaptiveRef.current, difficulty, {
      subject: activeChapter?.subject ?? currentQ?.subject,
      chapterId: activeChapterId ?? currentQ?.chapterId,
    });
    return buildTrackedQuestionDeck(grade, board, {
      subject: activeChapter?.subject,
      chapterId: activeChapter?.id,
      count: 1,
      seenKeys: Array.from(new Set([...blockedRef.current, ...extraSeen])),
      lastKey: lastQuestionKey,
      focusSubjects: activeChapterId ? undefined : focusSubjects,
      difficulty: target,
      adaptiveLevels: adaptiveRef.current,
      hardUnseen: true,
    });
  }

  function handleNext() {
    if (idx + 1 >= deck.length) {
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
      return;
    }
    const used = deck.map(questionKey);
    const picked = pickAdaptiveFollowUp(used);
    if (picked.deck[0]) {
      onDeckServed(picked.seenKeys, picked.lastKey);
      setDeck((prev) => {
        const copy = [...prev];
        copy[idx + 1] = picked.deck[0];
        return copy;
      });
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
          <p className="scene-banner-sub">Pick any planet level below or launch a Random Mix — every chapter is open</p>
        </div>
        <img src={ART.hero} alt="AstroBubby" className="scene-mascot-peek" />
      </div>

      <div className="game-card-body">
        <div className="sprint-grid">
          {/* LEFT: ALL-OPEN ORBIT STEPPING-STONE PATH */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className={`btn ${activeChapterId === null ? 'btn-accent' : ''}`}
              onClick={() => startRound(null)}
              style={{ width: '100%', justifyContent: 'space-between' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Shuffle size={16} /> Random Mix (All Subjects)
              </span>
              <span style={{ fontSize: '12px', opacity: 0.8 }}>PLAY</span>
            </button>

            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 4 }}>
              Class {grade} Orbit Stations
            </div>

            {chapters.map((ch, i) => {
              const isSelected = activeChapterId === ch.id;
              const isCompleted = completedChapters.includes(ch.id);
              const subMeta = SUBJECT_META[ch.subject];
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`lab-pick-card ${isSelected ? 'active' : ''}`}
                  onClick={() => startRound(ch.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 11 }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      border: '2px solid var(--border-ink)',
                      background: isCompleted ? '#16a34a' : subMeta.colorToken,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '13px',
                      flexShrink: 0,
                    }}
                  >
                    {isCompleted ? <CheckCircle2 size={18} /> : `0${i + 1}`}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '15px', lineHeight: 1.2 }}>{ch.title}</div>
                    <div style={{ fontSize: '12px', opacity: 0.8 }}>
                      {subMeta.label} • {ch.planetName}
                      {chapterScores[`chapter:${ch.id}`] ? ` • ${formatScore(chapterScores[`chapter:${ch.id}`])}` : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* RIGHT: ACTIVE SPRINT STAGE */}
          <div
            style={{
              padding: 18,
              borderRadius: 'var(--radius-md)',
              border: '2.5px solid var(--border-ink)',
              background: 'var(--bg-elevated)',
            }}
          >
            {roundDone && finishedSet ? (
              <EndOfSetScreen
                set={finishedSet}
                overallScore={overallScore}
                actions={
                  <>
                    <button type="button" className="btn btn-primary" onClick={() => startRound(activeChapterId)}>
                      Play Fresh Round
                    </button>
                    <button type="button" className="btn btn-accent" onClick={() => startRound(null)}>
                      <Shuffle size={16} /> Random Mix
                    </button>
                  </>
                }
              />
            ) : currentQ ? (
              <div>
                {/* Progress & Combo Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--c-blue)', textTransform: 'uppercase' }}>
                    {activeChapter ? activeChapter.title : 'Random Mix'} • {SUBJECT_META[currentQ.subject].label} • {difficultyLabel(currentQ.difficulty)} • {idx + 1}/{deck.length}
                  </span>
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    <SetTimer timed={timedSets} active={!roundDone} resetKey={timerKey} />
                    <span className="stat-chip accent" style={{ padding: '4px 10px', fontSize: '12px' }}>
                      <Flame size={13} /> {roundCombo}x Combo
                    </span>
                  </span>
                </div>

                {/* Progress Track */}
                <div style={{ width: '100%', height: 9, borderRadius: 99, background: 'var(--bg-subtle)', border: '1.5px solid var(--border-ink)', overflow: 'hidden', marginBottom: 16 }}>
                  <div
                    style={{
                      width: `${((idx + (selectedOpt !== null ? 1 : 0)) / deck.length) * 100}%`,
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

                {showHint && selectedOpt === null && (
                  <div className="feedback-banner">
                    <strong>Hint:</strong> {currentQ.hint}
                  </div>
                )}

                {selectedOpt !== null && (
                  <div className={`feedback-banner ${selectedOpt === currentQ.correctIndex ? 'success' : 'error'}`}>
                    <strong>
                      {practiceOnly
                        ? 'Practice only — this question was already scored.'
                        : selectedOpt === currentQ.correctIndex
                          ? 'Spot on!'
                          : 'Good try — here’s the step:'}
                    </strong>{' '}
                    {currentQ.explanation}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-accent"
                    disabled={selectedOpt !== null}
                    onClick={() => setShowHint(true)}
                  >
                    <Lightbulb size={15} /> Hint
                  </button>

                  {selectedOpt !== null && (
                    <button type="button" className="btn btn-primary" onClick={handleNext}>
                      {idx + 1 >= deck.length ? 'Finish Orbit' : 'Next Question'} <ArrowRight size={16} />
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
