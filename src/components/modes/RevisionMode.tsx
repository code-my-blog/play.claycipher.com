import { BookOpen, GraduationCap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { difficultyLabel, type AdaptiveMap } from '../../engine/adaptive';
import { difficultyForPlayLevel, nextPlayLevel } from '../../engine/promotion';
import { CHAPTER_MAP, getChaptersFor, getSubjectsForGrade, SUBJECT_META } from '../../engine/curriculum';
import { playableTracks } from '../../engine/curriculumSelection';
import { CONCEPTS } from '../../engine/mastery';
import { conceptsForPool } from '../../engine/questionPools';
import { buildTrackedQuestionDeck } from '../../engine/questionBank';
import { questionKey } from '../../engine/questionPicker';
import { type ScoreBucket } from '../../engine/scoring';
import { buildCompletedSet, reviewFromQuestion } from '../../engine/setHistory';
import { elapsedSince } from '../../engine/setTimer';
import { sessionProgressLabel } from '../../engine/sessionLength';
import type { BoardTrack, CompletedSet, CurriculumMode, CurriculumTrackId, DifficultyId, GameModeId, Grade, QuizQuestion, SetReviewItem, SubjectId } from '../../types/game';
import { examMission, reviseMission } from '../../engine/story';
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

type RevisionPath = 'topic' | 'exam';
type TopicKind = 'subject' | 'chapter' | 'concept';

interface RevisionModeProps {
  path: RevisionPath;
  grade: Grade;
  board: BoardTrack;
  curriculumMode?: CurriculumMode;
  curriculumTracks?: CurriculumTrackId[];
  onAnswer: (
    subject: SubjectId,
    isCorrect: boolean,
    bonusXp?: number,
    question?: Pick<QuizQuestion, 'subject' | 'chapterId' | 'prompt' | 'explanation'>,
    scoreKey?: string
  ) => void;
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

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function RevisionMode({
  path,
  grade,
  board,
  curriculumMode,
  curriculumTracks,
  onAnswer,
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
}: RevisionModeProps) {
  const playDifficulty = difficultyForPlayLevel(difficulty, playLevel);
  const [sessionGrade, setSessionGrade] = useState<Grade>(grade);
  const [topicKind, setTopicKind] = useState<TopicKind>('concept');
  const [subject, setSubject] = useState<SubjectId>(focusSubjects[0] ?? getSubjectsForGrade(grade)[0]);
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [conceptId, setConceptId] = useState<string>(
    () => conceptsForPool(focusSubjects[0] ?? getSubjectsForGrade(grade)[0], grade)[0] ?? 'number-sense'
  );
  const [examSubjects, setExamSubjects] = useState<SubjectId[]>(
    focusSubjects.length > 0 ? focusSubjects : getSubjectsForGrade(grade)
  );
  const [started, setStarted] = useState(false);
  const [deck, setDeck] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [practiceOnly, setPracticeOnly] = useState(false);
  const [finishedSet, setFinishedSet] = useState<CompletedSet | null>(null);
  const reviewRef = useRef<SetReviewItem[]>([]);
  const startedAtRef = useRef(0);
  const [timerKey, setTimerKey] = useState('revise-start');
  const { showMission, startSet } = useMissionGate(timerKey);

  const subjectsForGrade = useMemo(() => getSubjectsForGrade(sessionGrade), [sessionGrade]);
  const chapters = useMemo(() => getChaptersFor(sessionGrade, board, curriculumTracks), [sessionGrade, board, curriculumTracks]);
  const trackOptions = { curriculumMode, curriculumTracks };
  const concepts = useMemo(
    () => CONCEPTS.filter((concept) => subjectsForGrade.includes(concept.subject) || concept.subject === 'science'),
    [subjectsForGrade]
  );
  const activeConceptId = concepts.some((concept) => concept.id === conceptId)
    ? conceptId
    : (concepts[0]?.id ?? conceptsForPool(subjectsForGrade[0], sessionGrade)[0] ?? conceptId);
  const blockedKeys = Array.from(new Set([...seenQuestionKeys, ...scoredQuestionKeys]));
  const adaptiveRef = useRef(adaptiveLevels);
  const blockedRef = useRef(blockedKeys);
  useEffect(() => {
    adaptiveRef.current = adaptiveLevels;
    blockedRef.current = blockedKeys;
  }, [adaptiveLevels, blockedKeys]);

  const currentQ = deck[idx];
  const modeId: GameModeId = path === 'exam' ? 'exam' : 'revise';
  const roundCount = perpetual ? 1 : questionCount;

  function sessionOptions(extraSeen: string[] = [], level = playLevel) {
    const seenKeys = Array.from(new Set([...blockedRef.current, ...extraSeen]));
    const startDifficulty = difficultyForPlayLevel(difficulty, level);
    if (path === 'exam') {
      return {
        count: roundCount,
        seenKeys,
        lastKey: lastQuestionKey,
        focusSubjects: examSubjects,
        difficulty: startDifficulty,
        adaptiveLevels: adaptiveRef.current,
        hardUnseen: true,
        ...trackOptions,
      };
    }
    if (topicKind === 'chapter' && chapterId) {
      const chapter = CHAPTER_MAP.find((item) => item.id === chapterId);
      return {
        subject: chapter?.subject,
        chapterId,
        count: roundCount,
        seenKeys,
        lastKey: lastQuestionKey,
        difficulty: startDifficulty,
        adaptiveLevels: adaptiveRef.current,
        hardUnseen: true,
        ...trackOptions,
      };
    }
    if (topicKind === 'concept') {
      const concept = CONCEPTS.find((item) => item.id === activeConceptId);
      return {
        subject: concept?.subject,
        conceptId: activeConceptId,
        count: roundCount,
        seenKeys,
        lastKey: lastQuestionKey,
        difficulty: startDifficulty,
        adaptiveLevels: adaptiveRef.current,
        hardUnseen: true,
        ...trackOptions,
      };
    }
    return {
      subject,
      count: roundCount,
      seenKeys,
      lastKey: lastQuestionKey,
      difficulty: startDifficulty,
      adaptiveLevels: adaptiveRef.current,
      hardUnseen: true,
      ...trackOptions,
    };
  }

  function startRound(level = playLevel) {
    const picked = buildTrackedQuestionDeck(sessionGrade, board, sessionOptions([], level));
    if (picked.deck.length === 0) {
      setDeck([]);
      setIdx(0);
      setSelectedOpt(null);
      setShowHint(false);
      setRoundDone(false);
      setPracticeOnly(false);
      reviewRef.current = [];
      setFinishedSet(null);
      setStarted(true);
      return;
    }
    setDeck(picked.deck);
    setIdx(0);
    setSelectedOpt(null);
    setShowHint(false);
    setRoundDone(false);
    setPracticeOnly(false);
    reviewRef.current = [];
    setFinishedSet(null);
    startedAtRef.current = Date.now();
    setTimerKey(`revise-${Date.now()}`);
    setStarted(true);
  }

  useEffect(() => {
    if (!started || deck.length === 0) return;
    const keys = deck.map(questionKey);
    onDeckServed(Array.from(new Set([...seenQuestionKeys, ...keys])), keys[keys.length - 1] ?? lastQuestionKey);
    // Persist shown questions so the next revision round prefers unused items.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck, started]);

  function handleSelect(optIdx: number) {
    if (selectedOpt !== null || !currentQ) return;
    setSelectedOpt(optIdx);
    const correct = optIdx === currentQ.correctIndex;
    const key = questionKey(currentQ);
    const alreadyScored = scoredQuestionKeys.includes(key);
    setPracticeOnly(alreadyScored);
    if (!alreadyScored) onAnswer(currentQ.subject, correct, 0, currentQ, key);
    reviewRef.current = [...reviewRef.current, reviewFromQuestion(currentQ, optIdx, alreadyScored)];
    onDeckServed(seenQuestionKeys.includes(key) ? seenQuestionKeys : [...seenQuestionKeys, key], key);
    if (correct) {
      window.setTimeout(() => goNext(true), 1100);
    }
  }

  function finishRound() {
    const set = buildCompletedSet({
      mode: modeId,
      title: path === 'exam' ? 'Exam Prep set' : `Revise • ${heading}`,
      items: reviewRef.current,
      negativeMarking,
      elapsedSeconds: timedSets ? elapsedSince(startedAtRef.current) : undefined,
    });
    setFinishedSet(set);
    setRoundDone(true);
    onSetComplete(set);
    onAttemptComplete({
      subject: path === 'topic' && topicKind === 'subject' ? subject : currentQ?.subject,
      chapterId: path === 'topic' && topicKind === 'chapter' ? chapterId : currentQ?.chapterId,
      mode: modeId,
    });
  }

  function handleStop() {
    if (roundDone) return;
    finishRound();
  }

  function goNext(fromAuto = false) {
    if (!fromAuto && selectedOpt === null) return;
    if (!perpetual && idx + 1 >= questionCount) {
      finishRound();
      return;
    }
    const used = deck.map(questionKey);
    const followUp = buildTrackedQuestionDeck(sessionGrade, board, {
      ...sessionOptions(used),
      count: 1,
      difficulty: playDifficulty,
    });
    if (followUp.deck[0]) {
      setDeck((prev) => {
        const copy = [...prev];
        if (perpetual) copy.push(followUp.deck[0]);
        else copy[idx + 1] = followUp.deck[0];
        return copy;
      });
    } else if (perpetual) {
      finishRound();
      return;
    }
    setIdx((value) => value + 1);
    setSelectedOpt(null);
    setShowHint(false);
    setPracticeOnly(false);
  }

  function toggleExamSubject(next: SubjectId) {
    setExamSubjects((current) => {
      if (current.includes(next)) {
        const kept = current.filter((item) => item !== next);
        return kept.length > 0 ? kept : current;
      }
      return [...current, next];
    });
  }

  const heading =
    path === 'exam'
      ? 'Exam revision'
      : topicKind === 'concept'
        ? CONCEPTS.find((item) => item.id === activeConceptId)?.label ?? 'Concept revision'
        : topicKind === 'chapter'
          ? CHAPTER_MAP.find((item) => item.id === chapterId)?.title ?? 'Chapter revision'
          : SUBJECT_META[subject].label;

  if (roundDone && finishedSet) {
    return (
      <section className="game-card" aria-label={path === 'exam' ? 'Exam set review' : 'Revision set review'}>
        <div className="game-card-body">
          <EndOfSetScreen
            set={finishedSet}
            overallScore={overallScore}
            actions={
              <PostSetActions
                set={finishedSet}
                promotionBarPercent={promotionBarPercent}
                playLevel={playLevel}
                onMasterMore={() => startRound()}
                onLevelUp={() => {
                  onLevelUp();
                  startRound(nextPlayLevel(playLevel));
                }}
                extra={
                  <button type="button" className="btn" onClick={() => { setRoundDone(false); setStarted(false); setFinishedSet(null); }}>
                    Choose another set with me
                  </button>
                }
              />
            }
          />
        </div>
      </section>
    );
  }

  if (!started) {
    return (
      <section className="game-card" aria-label={path === 'exam' ? 'Exam revision' : 'Topic revision'}>
        <div className="game-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <p className="preference-kicker">{path === 'exam' ? "Let's prep for a test" : 'Come revise with me'}</p>
            <h2 style={{ margin: '4px 0 6px' }}>{path === 'exam' ? "I'll help you get ready for a test" : 'Pick a subject, chapter, or concept to revise'}</h2>
            <p className="preference-lead" style={{ margin: 0 }}>
              Pick any subject, chapter, or concept. I&apos;ll look for questions you have not seen yet. You can play any class, lab, or boss. Nothing is locked. Your scores still add up.
            </p>
          </div>

          <ChoiceToggle
            id="revise-class-toggle-btn"
            label="Class"
            valueLabel={`Class ${sessionGrade}`}
            selectedId={String(sessionGrade)}
            options={GRADES.map((item) => ({ id: String(item), label: `Class ${item}` }))}
            onSelect={(id) => {
              const item = Number(id) as Grade;
              setSessionGrade(item);
              setChapterId(null);
              setExamSubjects(getSubjectsForGrade(item));
              setSubject(getSubjectsForGrade(item)[0]);
              setConceptId(conceptsForPool(getSubjectsForGrade(item)[0], item)[0] ?? 'number-sense');
            }}
          />

          {path === 'topic' ? (
            <>
              <ChoiceToggle
                id="revise-kind-toggle-btn"
                label="Revise by"
                valueLabel={topicKind === 'subject' ? 'Subject' : topicKind === 'chapter' ? 'Chapter' : 'Concept'}
                selectedId={topicKind}
                options={[
                  { id: 'subject', label: 'Subject' },
                  { id: 'chapter', label: 'Chapter' },
                  { id: 'concept', label: 'Concept' },
                ]}
                onSelect={(id) => setTopicKind(id as TopicKind)}
              />

              {topicKind === 'subject' && (
                <ChoiceToggle
                  id="revise-subject-toggle-btn"
                  label="Subject"
                  valueLabel={SUBJECT_META[subject].label}
                  selectedId={subject}
                  options={subjectsForGrade.map((item) => ({ id: item, label: SUBJECT_META[item].label }))}
                  onSelect={(id) => setSubject(id as SubjectId)}
                />
              )}

              {topicKind === 'chapter' && (
                <ChoiceToggle
                  id="revise-chapter-toggle-btn"
                  label="Chapter"
                  valueLabel={chapters.find((chapter) => chapter.id === chapterId)?.title ?? 'Choose a chapter'}
                  selectedId={chapterId}
                  options={chapters.map((chapter) => ({
                    id: chapter.id,
                    label: chapter.title,
                    detail: SUBJECT_META[chapter.subject].label,
                  }))}
                  onSelect={setChapterId}
                />
              )}

              {topicKind === 'concept' && (
                <ChoiceToggle
                  id="revise-concept-toggle-btn"
                  label="Concept"
                  valueLabel={concepts.find((concept) => concept.id === activeConceptId)?.label ?? 'Choose a concept'}
                  selectedId={activeConceptId}
                  options={concepts.map((concept) => ({ id: concept.id, label: concept.label }))}
                  onSelect={setConceptId}
                />
              )}
            </>
          ) : (
            <ChoiceToggle
              id="exam-subject-toggle-btn"
              label="Subjects"
              valueLabel={examSubjects.map((item) => SUBJECT_META[item].shortLabel).join(', ') || 'Choose subjects'}
              multiple
              selectedIds={examSubjects}
              options={subjectsForGrade.map((item) => ({ id: item, label: SUBJECT_META[item].label }))}
              onSelect={(id) => toggleExamSubject(id as SubjectId)}
            />
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => startRound()}
            disabled={path === 'topic' && topicKind === 'chapter' && !chapterId}
          >
            {path === 'exam' ? <GraduationCap size={16} /> : <BookOpen size={16} />}
            {path === 'exam' ? 'Start exam prep with me' : 'Start revising with me'}
          </button>
        </div>
      </section>
    );
  }

  if (!currentQ) {
    const selectedTracks = curriculumTracks ?? [];
    if (selectedTracks.length > 0 && playableTracks(selectedTracks).length === 0) return <TrackNotReady />;
    return (
      <section className="game-card" aria-label="Revision needs another topic">
        <div className="game-card-body">
          <p>I could not find a fresh question for that topic yet. Pick another subject, chapter, or concept and I will try again.</p>
          <button type="button" className="btn btn-primary" onClick={() => { setStarted(false); setDeck([]); }}>
            Choose another topic with me
          </button>
        </div>
      </section>
    );
  }

  if (showMission) {
    const mission = path === 'exam' ? examMission() : reviseMission(heading, currentQ.subject);
    return (
      <section className="game-card" aria-label="Mission before this set">
        <div className="game-card-body">
          <MissionBrief
            {...mission}
            onStart={() => {
              startedAtRef.current = Date.now();
              startSet();
            }}
          />
        </div>
      </section>
    );
  }

  return (
    <section className="game-card" aria-label={heading}>
      <div className="game-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--c-blue)', textTransform: 'uppercase' }}>
            {heading} • {SUBJECT_META[currentQ.subject].label} • {difficultyLabel(currentQ.difficulty)} • {sessionProgressLabel(idx, questionCount, perpetual)}
          </span>
          <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
            <SetTimer timed={timedSets} active={started && !roundDone && !showMission} resetKey={timerKey} />
            <span className="stat-chip accent" style={{ padding: '4px 10px', fontSize: '12px' }}>
              Class {sessionGrade}
            </span>
          </span>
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
        <HintNudge resetKey={currentQ.id + String(idx)} active={selectedOpt === null && !showHint} onAccept={() => setShowHint(true)} />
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
        {selectedOpt !== null && selectedOpt !== currentQ.correctIndex && (
          <div style={{ marginTop: 16 }}>
            <button type="button" className="btn btn-primary" onClick={() => goNext()}>
              {!perpetual && idx + 1 >= questionCount ? 'Finish set' : 'Next question'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
