import { BookOpen, GraduationCap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { difficultyLabel, resolveAdaptiveDifficulty, type AdaptiveMap } from '../../engine/adaptive';
import { CHAPTER_MAP, getChaptersFor, getSubjectsForGrade, SUBJECT_META } from '../../engine/curriculum';
import { CONCEPTS } from '../../engine/mastery';
import { buildTrackedQuestionDeck } from '../../engine/questionBank';
import { questionKey } from '../../engine/questionPicker';
import { type ScoreBucket } from '../../engine/scoring';
import { buildCompletedSet, reviewFromQuestion } from '../../engine/setHistory';
import { elapsedSince } from '../../engine/setTimer';
import type { BoardTrack, CompletedSet, DifficultyId, GameModeId, Grade, QuizQuestion, SetReviewItem, SubjectId } from '../../types/game';
import { EndOfSetScreen } from '../EndOfSetScreen';
import { HintNudge } from '../HintNudge';
import { MathText } from '../MathText';
import { SetTimer } from '../SetTimer';

type RevisionPath = 'topic' | 'exam';
type TopicKind = 'subject' | 'chapter' | 'concept';

interface RevisionModeProps {
  path: RevisionPath;
  grade: Grade;
  board: BoardTrack;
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
  onDeckServed: (seenKeys: string[], lastKey: string | null) => void;
  onSetComplete: (set: CompletedSet) => void;
}

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function RevisionMode({
  path,
  grade,
  board,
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
  onDeckServed,
  onSetComplete,
}: RevisionModeProps) {
  const [sessionGrade, setSessionGrade] = useState<Grade>(grade);
  const [topicKind, setTopicKind] = useState<TopicKind>('concept');
  const [subject, setSubject] = useState<SubjectId>(focusSubjects[0] ?? getSubjectsForGrade(grade)[0]);
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [conceptId, setConceptId] = useState<string>('kinetic-energy');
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

  const subjectsForGrade = useMemo(() => getSubjectsForGrade(sessionGrade), [sessionGrade]);
  const chapters = useMemo(() => getChaptersFor(sessionGrade, board), [sessionGrade, board]);
  const concepts = useMemo(
    () => CONCEPTS.filter((concept) => subjectsForGrade.includes(concept.subject) || concept.subject === 'science'),
    [subjectsForGrade]
  );
  const blockedKeys = Array.from(new Set([...seenQuestionKeys, ...scoredQuestionKeys]));
  const adaptiveRef = useRef(adaptiveLevels);
  const blockedRef = useRef(blockedKeys);
  useEffect(() => {
    adaptiveRef.current = adaptiveLevels;
    blockedRef.current = blockedKeys;
  }, [adaptiveLevels, blockedKeys]);

  const currentQ = deck[idx];
  const modeId: GameModeId = path === 'exam' ? 'exam' : 'revise';
  const roundCount = questionCount;

  function sessionOptions(extraSeen: string[] = []) {
    const seenKeys = Array.from(new Set([...blockedRef.current, ...extraSeen]));
    if (path === 'exam') {
      return {
        count: roundCount,
        seenKeys,
        lastKey: lastQuestionKey,
        focusSubjects: examSubjects,
        difficulty,
        adaptiveLevels: adaptiveRef.current,
        hardUnseen: true,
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
        difficulty,
        adaptiveLevels: adaptiveRef.current,
        hardUnseen: true,
      };
    }
    if (topicKind === 'concept') {
      const concept = CONCEPTS.find((item) => item.id === conceptId);
      return {
        subject: concept?.subject,
        conceptId,
        count: roundCount,
        seenKeys,
        lastKey: lastQuestionKey,
        difficulty,
        adaptiveLevels: adaptiveRef.current,
        hardUnseen: true,
      };
    }
    return {
      subject,
      count: roundCount,
      seenKeys,
      lastKey: lastQuestionKey,
      difficulty,
      adaptiveLevels: adaptiveRef.current,
      hardUnseen: true,
    };
  }

  function startRound() {
    const picked = buildTrackedQuestionDeck(sessionGrade, board, sessionOptions());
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

  function goNext(fromAuto = false) {
    if (!fromAuto && selectedOpt === null) return;
    if (idx + 1 >= deck.length) {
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
      return;
    }
    const used = deck.map(questionKey);
    const target = resolveAdaptiveDifficulty(adaptiveRef.current, difficulty, {
      subject: currentQ?.subject,
      chapterId: currentQ?.chapterId,
    });
    const followUp = buildTrackedQuestionDeck(sessionGrade, board, {
      ...sessionOptions(used),
      count: 1,
      difficulty: target,
    });
    if (followUp.deck[0]) {
      setDeck((prev) => {
        const copy = [...prev];
        copy[idx + 1] = followUp.deck[0];
        return copy;
      });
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
        ? CONCEPTS.find((item) => item.id === conceptId)?.label ?? 'Concept revision'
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
              <button type="button" className="btn btn-primary" onClick={() => { setRoundDone(false); setStarted(false); setFinishedSet(null); }}>
                Choose another set
              </button>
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
            <p className="preference-kicker">{path === 'exam' ? 'Test prep' : 'Revise again'}</p>
            <h2 style={{ margin: '4px 0 6px' }}>{path === 'exam' ? 'Prepare for a test or exam' : 'Revise a subject, chapter, or concept'}</h2>
            <p className="preference-lead" style={{ margin: 0 }}>
              Every subject, chapter, and concept stays open. Revision prefers questions you have not seen yet. Scores still add up.
            </p>
          </div>

          <section className="preference-block">
            <h3>Class</h3>
            <div className="grade-grid">
              {GRADES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`grade-btn ${sessionGrade === item ? 'active' : ''}`}
                  onClick={() => {
                    setSessionGrade(item);
                    setChapterId(null);
                    setExamSubjects(getSubjectsForGrade(item));
                    setSubject(getSubjectsForGrade(item)[0]);
                  }}
                >
                  Class {item}
                </button>
              ))}
            </div>
          </section>

          {path === 'topic' ? (
            <>
              <section className="preference-block">
                <h3>Revise by</h3>
                <div className="preference-chip-row">
                  {([
                    ['subject', 'Subject'],
                    ['chapter', 'Chapter'],
                    ['concept', 'Concept'],
                  ] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`subject-chip ${topicKind === id ? 'active' : ''}`}
                      onClick={() => setTopicKind(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              {topicKind === 'subject' && (
                <section className="preference-block">
                  <h3>Subject</h3>
                  <div className="preference-chip-row">
                    {subjectsForGrade.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`subject-chip ${subject === item ? 'active' : ''}`}
                        onClick={() => setSubject(item)}
                      >
                        {SUBJECT_META[item].label}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {topicKind === 'chapter' && (
                <section className="preference-block">
                  <h3>Chapter</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {chapters.map((chapter) => (
                      <button
                        key={chapter.id}
                        type="button"
                        className={`lab-pick-card ${chapterId === chapter.id ? 'active' : ''}`}
                        onClick={() => setChapterId(chapter.id)}
                      >
                        <div style={{ fontWeight: 800 }}>{chapter.title}</div>
                        <div style={{ fontSize: '13px', opacity: 0.8 }}>{SUBJECT_META[chapter.subject].label}</div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {topicKind === 'concept' && (
                <section className="preference-block">
                  <h3>Concept</h3>
                  <div className="preference-chip-row">
                    {concepts.map((concept) => (
                      <button
                        key={concept.id}
                        type="button"
                        className={`subject-chip ${conceptId === concept.id ? 'active' : ''}`}
                        onClick={() => setConceptId(concept.id)}
                      >
                        {concept.label}
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <section className="preference-block">
              <h3>Subjects for this exam set</h3>
              <div className="preference-chip-row">
                {subjectsForGrade.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`subject-chip ${examSubjects.includes(item) ? 'active' : ''}`}
                    onClick={() => toggleExamSubject(item)}
                  >
                    {SUBJECT_META[item].label}
                  </button>
                ))}
              </div>
            </section>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={startRound}
            disabled={path === 'topic' && topicKind === 'chapter' && !chapterId}
          >
            {path === 'exam' ? <GraduationCap size={16} /> : <BookOpen size={16} />}
            {path === 'exam' ? 'Start exam revision' : 'Start revision'}
          </button>
        </div>
      </section>
    );
  }

  if (!currentQ) return null;

  return (
    <section className="game-card" aria-label={heading}>
      <div className="game-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--c-blue)', textTransform: 'uppercase' }}>
            {heading} • {SUBJECT_META[currentQ.subject].label} • {difficultyLabel(currentQ.difficulty)} • {idx + 1}/{deck.length}
          </span>
          <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
            <SetTimer timed={timedSets} active={started && !roundDone} resetKey={timerKey} />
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
        {selectedOpt !== null && selectedOpt !== currentQ.correctIndex && (
          <div style={{ marginTop: 16 }}>
            <button type="button" className="btn btn-primary" onClick={() => goNext()}>
              Next question
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
