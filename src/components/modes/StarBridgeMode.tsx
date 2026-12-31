import { Lightbulb, Shield, Swords } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ART } from '../../assets/art';
import { difficultyLabel, type AdaptiveMap } from '../../engine/adaptive';
import { difficultyForPlayLevel, nextPlayLevel } from '../../engine/promotion';
import { BOSS_ROSTER, getSubjectsForGrade, SUBJECT_META } from '../../engine/curriculum';
import { buildTrackedQuestionDeck } from '../../engine/questionBank';
import { questionKey } from '../../engine/questionPicker';
import { type ScoreBucket } from '../../engine/scoring';
import { buildCompletedSet, reviewFromQuestion } from '../../engine/setHistory';
import { elapsedSince } from '../../engine/setTimer';
import { sessionProgressLabel } from '../../engine/sessionLength';
import type { BoardTrack, CompletedSet, CurriculumMode, CurriculumTrackId, DifficultyId, GameModeId, Grade, QuizQuestion, SetReviewItem, SubjectId } from '../../types/game';
import { bossMission } from '../../engine/story';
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

interface StarBridgeModeProps {
  grade: Grade;
  board: BoardTrack;
  curriculumMode?: CurriculumMode;
  curriculumTracks?: CurriculumTrackId[];
  defeatedBosses: string[];
  onAnswer: (
    subject: SubjectId,
    isCorrect: boolean,
    bonusXp?: number,
    question?: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
    scoreKey?: string
  ) => void;
  onBossDefeated: (bossId: string) => void;
  onAttemptComplete: (options: { subject?: SubjectId; chapterId?: string | null; mode: GameModeId }) => void;
  scoredQuestionKeys: string[];
  overallScore: ScoreBucket;
  modeScore?: ScoreBucket;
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

export function StarBridgeMode({
  grade,
  board,
  curriculumMode,
  curriculumTracks,
  defeatedBosses,
  onAnswer,
  onBossDefeated,
  onAttemptComplete,
  scoredQuestionKeys,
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
}: StarBridgeModeProps) {
  const playDifficulty = difficultyForPlayLevel(difficulty, playLevel);
  const dealCount = perpetual ? 1 : questionCount;
  const trackOptions = { curriculumMode, curriculumTracks };
  const blockedKeys = Array.from(new Set([...seenQuestionKeys, ...scoredQuestionKeys]));
  const adaptiveRef = useRef(adaptiveLevels);
  const blockedRef = useRef(blockedKeys);
  useEffect(() => {
    adaptiveRef.current = adaptiveLevels;
    blockedRef.current = blockedKeys;
  }, [adaptiveLevels, blockedKeys]);
  function dealDeck(sub: SubjectId | 'all', level = playLevel) {
    const startDifficulty = difficultyForPlayLevel(difficulty, level);
    const picked = buildTrackedQuestionDeck(grade, board, {
      subject: sub === 'all' ? undefined : sub,
      count: dealCount,
      seenKeys: blockedKeys,
      lastKey: lastQuestionKey,
      focusSubjects: sub === 'all' ? focusSubjects : undefined,
      difficulty: startDifficulty,
      adaptiveLevels,
      hardUnseen: true,
      ...trackOptions,
    });
    onDeckServed(picked.seenKeys, picked.lastKey);
    return picked.deck;
  }
  const battleKey = `${grade}:${board}:${curriculumMode ?? ''}:${(curriculumTracks ?? []).join(',')}:${difficulty}:${focusSubjects.join(',')}:${questionCount}:${perpetual ? 'p' : 'f'}`;
  const [bossIdx, setBossIdx] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');

  const [heroHp, setHeroHp] = useState(100);
  const [bossHp, setBossHp] = useState(BOSS_ROSTER[0].maxHp);
  const [deck, setDeck] = useState<QuizQuestion[]>(() =>
    buildTrackedQuestionDeck(grade, board, {
      count: dealCount,
      seenKeys: [...seenQuestionKeys, ...scoredQuestionKeys],
      lastKey: lastQuestionKey,
      focusSubjects,
      difficulty: playDifficulty,
      adaptiveLevels,
      hardUnseen: true,
      ...trackOptions,
    }).deck
  );
  const [qIdx, setQIdx] = useState(0);
  const [locked, setLocked] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [beamKey, setBeamKey] = useState(0);
  const [heroShake, setHeroShake] = useState(false);
  const [bossShake, setBossShake] = useState(false);
  const [battleLog, setBattleLog] = useState(BOSS_ROSTER[0].taunt);
  const [finishedSet, setFinishedSet] = useState<CompletedSet | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [bossCleared, setBossCleared] = useState(false);
  const stoppedRef = useRef(false);
  const reviewRef = useRef<SetReviewItem[]>([]);
  const startedAtRef = useRef(0);
  const [timerKey, setTimerKey] = useState('bridge-start');
  const [loadedBattleKey, setLoadedBattleKey] = useState(battleKey);
  const { showMission, startSet } = useMissionGate(`${battleKey}:${timerKey}`);

  const activeBossIdx = loadedBattleKey !== battleKey ? 0 : bossIdx;
  const boss = BOSS_ROSTER[activeBossIdx];

  if (loadedBattleKey !== battleKey) {
    setLoadedBattleKey(battleKey);
    setBossIdx(0);
    setSubjectFilter('all');
    setHeroHp(100);
    setBossHp(BOSS_ROSTER[0].maxHp);
    setDeck(dealDeck('all'));
    setQIdx(0);
    setLocked(false);
    setShowHint(false);
    setBeamKey(0);
    setBattleLog(BOSS_ROSTER[0].taunt);
    setFinishedSet(null);
    setAnsweredCount(0);
    setBossCleared(false);
  }

  useEffect(() => {
    reviewRef.current = [];
    stoppedRef.current = false;
    startedAtRef.current = Date.now();
  }, [battleKey]);

  const availableSubjects = getSubjectsForGrade(grade);

  function initBattle(nextBossIdx: number, sub: SubjectId | 'all', level = playLevel) {
    const b = BOSS_ROSTER[nextBossIdx];
    const fresh = dealDeck(sub, level);
    setBossIdx(nextBossIdx);
    setSubjectFilter(sub);
    setHeroHp(100);
    setBossHp(b.maxHp);
    setDeck(fresh);
    setQIdx(0);
    setLocked(false);
    setShowHint(false);
    setBattleLog(b.taunt);
    reviewRef.current = [];
    setFinishedSet(null);
    setAnsweredCount(0);
    setBossCleared(false);
    stoppedRef.current = false;
    startedAtRef.current = Date.now();
    setTimerKey(`bridge-${Date.now()}`);
  }

  const currentQ = deck[qIdx] ?? deck[0];
  const setDone = Boolean(finishedSet);
  const isVictory = setDone && (bossCleared || bossHp <= 0);

  useEffect(() => {
    if (deck.length === 0) return;
    const keys = deck.map(questionKey);
    onDeckServed(Array.from(new Set([...seenQuestionKeys, ...keys])), keys[keys.length - 1] ?? lastQuestionKey);
    // Persist the battle questions so a rematch draws unused items.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck]);

  function finishBattle() {
    if (stoppedRef.current) return;
    stoppedRef.current = true;
    const set = buildCompletedSet({
      mode: 'bridge',
      title: `Star Bridge • ${boss.name}`,
      items: reviewRef.current,
      negativeMarking,
      elapsedSeconds: timedSets ? elapsedSince(startedAtRef.current) : undefined,
    });
    setFinishedSet(set);
    onSetComplete(set);
    onAttemptComplete({ subject: currentQ?.subject, chapterId: currentQ?.chapterId, mode: 'bridge' });
    setBattleLog(bossCleared || bossHp <= 0 ? boss.victoryLine : 'This Star Bridge set is done. Here is my score and review.');
  }

  function handleStop() {
    finishBattle();
  }

  function advanceAfterHit() {
    if (stoppedRef.current) return;
    const nextAnswered = reviewRef.current.length;
    setAnsweredCount(nextAnswered);
    if (!perpetual && nextAnswered >= questionCount) {
      finishBattle();
      return;
    }
    const used = deck.map(questionKey);
    const picked = buildTrackedQuestionDeck(grade, board, {
      subject: subjectFilter === 'all' ? undefined : subjectFilter,
      count: 1,
      seenKeys: Array.from(new Set([...blockedRef.current, ...used])),
      lastKey: lastQuestionKey,
      focusSubjects: subjectFilter === 'all' ? focusSubjects : undefined,
      difficulty: playDifficulty,
      adaptiveLevels: adaptiveRef.current,
      hardUnseen: true,
      ...trackOptions,
    });
    if (picked.deck[0]) onDeckServed(picked.seenKeys, picked.lastKey);

    if (picked.deck[0]) {
      setDeck((prev) => {
        const copy = [...prev];
        if (perpetual || qIdx + 1 >= copy.length) copy.push(picked.deck[0]);
        else copy[qIdx + 1] = picked.deck[0];
        return copy;
      });
      setQIdx(qIdx + 1);
    } else if (perpetual) {
      finishBattle();
      return;
    } else {
      setQIdx(qIdx + 1);
    }
    setLocked(false);
    setShowHint(false);
  }

  function handleAttack(optIdx: number) {
    if (!currentQ || setDone || locked) return;
    const isCorrect = optIdx === currentQ.correctIndex;
    const key = questionKey(currentQ);
    const alreadyScored = scoredQuestionKeys.includes(key);
    setLocked(true);
    reviewRef.current = [...reviewRef.current, reviewFromQuestion(currentQ, optIdx, alreadyScored)];
    setAnsweredCount(reviewRef.current.length);
    onDeckServed(
      seenQuestionKeys.includes(key) ? seenQuestionKeys : [...seenQuestionKeys, key],
      key
    );

    if (alreadyScored) {
      setBattleLog("This is practice. I already counted this question, so the stored total stays the same. Hit my shield if you want another go.");
      window.setTimeout(() => {
        if (isCorrect) advanceAfterHit();
        else setLocked(false);
      }, 900);
      return;
    }

    if (isCorrect) {
      const dmg = 30;
      const nextBossHp = Math.max(0, bossHp - dmg);
      setBossHp(nextBossHp);
      setBeamKey((k) => k + 1);
      setBossShake(true);
      setTimeout(() => setBossShake(false), 380);
      setShowHint(false);

      if (nextBossHp <= 0) {
        onAnswer(currentQ.subject, true, 50, currentQ, key);
        onBossDefeated(boss.id);
        setBossCleared(true);
        setBattleLog(`${boss.victoryLine} ${perpetual ? 'I can keep going until I tap Stop.' : 'I still have more questions in this set.'}`);
        window.setTimeout(() => {
          if (perpetual) setBossHp(boss.maxHp);
          advanceAfterHit();
        }, 1100);
      } else {
        onAnswer(currentQ.subject, true, 0, currentQ, key);
        setBattleLog(`You hit my shield! That took ${dmg} HP. ${currentQ.explanation}`);
        window.setTimeout(() => advanceAfterHit(), 1100);
      }
    } else {
      onAnswer(currentQ.subject, false, 0, currentQ, key);
      // Never lock out the player — hero shield always holds at 15 HP minimum so kids can recover!
      setHeroHp((hp) => Math.max(15, hp - 15));
      setHeroShake(true);
      setTimeout(() => setHeroShake(false), 380);
      setBattleLog(`I blocked that! I'm still here. Try me again. Tip: ${currentQ.hint}`);
      window.setTimeout(() => advanceAfterHit(), 1400);
    }
  }

  if (deck.length === 0 || !currentQ) {
    return <TrackNotReady />;
  }

  return (
    <div className="game-card">
      {/* 2D Illustrated Observatory Battle Stage */}
      <div className="battle-stage" style={{ backgroundImage: `url(${ART.arenaBg})` }}>
        <div className="battle-hud-row">
          <div className="hp-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontWeight: 800, fontSize: '13px' }}>
              <span>AstroBubby</span>
              <span className="mono">{heroHp}/100</span>
            </div>
            <div className="hp-bar-track">
              <div className="hp-bar-fill" style={{ width: `${heroHp}%`, background: '#22c55e' }} />
            </div>
          </div>

          <div style={{ textAlign: 'center', color: '#ffffff' }}>
            <div className="stat-chip accent" style={{ fontSize: '12px' }}>
              <Swords size={13} /> {boss.sector}
            </div>
          </div>

          <div className="hp-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontWeight: 800, fontSize: '13px' }}>
              <span>{boss.name}</span>
              <span className="mono">
                {bossHp}/{boss.maxHp}
              </span>
            </div>
            <div className="hp-bar-track">
              <div className="hp-bar-fill" style={{ width: `${(bossHp / boss.maxHp) * 100}%`, background: '#ff4d4f' }} />
            </div>
          </div>
        </div>

        {/* Animated Laser Beam SVG Overlay */}
        {beamKey > 0 && (
          <svg key={beamKey} viewBox="0 0 600 220" className="battle-beam-svg" preserveAspectRatio="none">
            <path
              d="M 130 145 Q 300 95 470 135"
              fill="none"
              stroke="#ffd43b"
              strokeWidth="10"
              strokeLinecap="round"
              className="anim-laser"
            />
            <path
              d="M 130 145 Q 300 95 470 135"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4"
              strokeLinecap="round"
              className="anim-laser"
            />
          </svg>
        )}

        {/* Transparent Nano Banana Character Sprites Standing on the Bridge */}
        <div className="battle-fighters">
          <img
            src={ART.hero}
            alt="AstroBubby Hero"
            className={`fighter-sprite fighter-hero ${heroShake ? 'anim-shake' : ''}`}
          />
          <img
            src={boss.sprite}
            alt={boss.name}
            className={`fighter-sprite fighter-boss ${bossShake ? 'anim-shake' : ''}`}
            style={{ opacity: isVictory ? 0.25 : 1, transition: 'opacity 0.5s ease' }}
          />
        </div>
      </div>

      {/* Battle Command Deck */}
      <div className="game-card-body">
        <section className="boss-intro" aria-label="What a boss fight is">
          <p className="preference-kicker">Star Bridge</p>
          <h2>I&apos;m {boss.name}</h2>
          <p>
            Hit my shield with a correct answer. Miss, and I&apos;m still here. Try me again. I stay open, and there is no paywall.{' '}
            {BOSS_ROSTER.filter((item) => item.id !== boss.id)
              .map((item) => item.name)
              .join(' and ')}{' '}
            stays open too.
          </p>
          <div className="boss-shelf" aria-label="Bosses already beaten">
            {BOSS_ROSTER.map((item) => {
              const beaten = defeatedBosses.includes(item.id);
              return (
                <article key={item.id} className={`boss-shelf-card ${beaten ? 'beaten' : ''}`}>
                  <img src={item.sprite} alt="" />
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.sector}</span>
                    <span>{beaten ? "You beat me. I'm still here if you want another try." : "I'm open now. Hit my shield with a correct answer."}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <div className="play-toggle-row" style={{ marginBottom: 14 }}>
          <ChoiceToggle
            id="boss-toggle-btn"
            label="Boss"
            valueLabel={boss.name}
            selectedId={boss.id}
            options={BOSS_ROSTER.map((item) => ({
              id: item.id,
              label: item.name,
              detail: defeatedBosses.includes(item.id) ? 'You beat me. Try me again.' : "I'm open now",
            }))}
            onSelect={(id) => initBattle(BOSS_ROSTER.findIndex((item) => item.id === id), subjectFilter)}
          />
          <ChoiceToggle
            id="bridge-subject-toggle-btn"
            label="Subject"
            valueLabel={subjectFilter === 'all' ? 'Random Mix' : SUBJECT_META[subjectFilter].label}
            selectedId={subjectFilter}
            options={[
              { id: 'all', label: 'Random Mix' },
              ...availableSubjects.map((sub) => ({ id: sub, label: SUBJECT_META[sub].label })),
            ]}
            onSelect={(id) => initBattle(bossIdx, id as SubjectId | 'all')}
          />
        </div>

        {/* Battle Log */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <SetTimer timed={timedSets} active={!setDone && !showMission} resetKey={timerKey} />
        </div>
        {!showMission && (
        <div className={`feedback-banner ${isVictory ? 'success' : ''}`} style={{ marginTop: 0, marginBottom: 16 }}>
          <strong>{isVictory ? 'You won: ' : 'I say: '}</strong>
          {battleLog}
        </div>
        )}

        {showMission && !setDone ? (
          <MissionBrief
            {...bossMission(boss.id, boss.name)}
            onStart={() => {
              startedAtRef.current = Date.now();
              startSet();
            }}
          />
        ) : setDone && finishedSet ? (
          <div className={isVictory ? 'boss-victory' : ''}>
            {isVictory ? (
              <>
                <p className="preference-kicker">You did it</p>
                <h2>You beat me!</h2>
                <p>{boss.victoryLine} I stay open if you want a rematch. There is still no paywall.</p>
              </>
            ) : null}
          <EndOfSetScreen
            set={finishedSet}
            overallScore={overallScore}
            actions={
              <PostSetActions
                set={finishedSet}
                promotionBarPercent={promotionBarPercent}
                playLevel={playLevel}
                onMasterMore={() => initBattle(bossIdx, subjectFilter)}
                onLevelUp={() => {
                  onLevelUp();
                  initBattle((bossIdx + 1) % BOSS_ROSTER.length, subjectFilter, nextPlayLevel(playLevel));
                }}
              />
            }
          />
          </div>
        ) : currentQ ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--c-blue)', textTransform: 'uppercase' }}>
                <Shield size={13} style={{ verticalAlign: 'middle' }} /> {SUBJECT_META[currentQ.subject].label} • {difficultyLabel(currentQ.difficulty)} • 30 DMG • {sessionProgressLabel(answeredCount, questionCount, perpetual)}
              </span>
              <button type="button" className="btn btn-sm btn-accent" onClick={() => setShowHint(true)}>
                <Lightbulb size={14} /> Hint
              </button>
            </div>
            <SessionStopBar perpetual={perpetual} answered={answeredCount} onStop={handleStop} />

            <h2 style={{ margin: '0 0 8px', fontSize: '18px', lineHeight: 1.4 }}>{currentQ.prompt}</h2>

            {currentQ.formula && (
              <div className="formula-box">
                <MathText latex={currentQ.formula} displayMode />
              </div>
            )}

            <HintNudge
              resetKey={`${currentQ.id}-${qIdx}`}
              active={!locked && !showHint && !setDone}
              onAccept={() => setShowHint(true)}
            />

            {showHint && <HintReveal hint={currentQ.hint} />}

            <div className="options-grid" style={{ marginTop: 12 }}>
              {currentQ.options.map((opt, idx) => (
                <button
                  key={opt + idx}
                  type="button"
                  className="option-tile"
                  disabled={locked}
                  onClick={() => handleAttack(idx)}
                >
                  <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                  <span>{opt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
