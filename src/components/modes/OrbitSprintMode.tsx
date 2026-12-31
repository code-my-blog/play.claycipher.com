import { ArrowRight, CheckCircle2, Flame, Lightbulb, Shuffle, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ART } from '../../assets/art';
import { getChaptersFor, SUBJECT_META } from '../../engine/curriculum';
import { buildQuestionDeck } from '../../engine/questionBank';
import type { BoardTrack, Grade, QuizQuestion, SubjectId } from '../../types/game';
import { MathText } from '../MathText';

interface OrbitSprintModeProps {
  grade: Grade;
  board: BoardTrack;
  completedChapters: string[];
  onAnswer: (subject: SubjectId, isCorrect: boolean) => void;
  onChapterComplete: (chapterId: string) => void;
}

export function OrbitSprintMode({
  grade,
  board,
  completedChapters,
  onAnswer,
  onChapterComplete,
}: OrbitSprintModeProps) {
  const chapters = useMemo(() => getChaptersFor(grade, board), [grade, board]);
  const roundKey = `${grade}:${board}`;
  // null means "Random All-Subjects Mix"
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [deck, setDeck] = useState<QuizQuestion[]>(() => buildQuestionDeck(grade, board, { count: 5 }));
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [roundScore, setRoundScore] = useState(0);
  const [roundCombo, setRoundCombo] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [loadedRoundKey, setLoadedRoundKey] = useState(roundKey);

  if (loadedRoundKey !== roundKey) {
    setLoadedRoundKey(roundKey);
    setActiveChapterId(null);
    setDeck(buildQuestionDeck(grade, board, { count: 5 }));
    setIdx(0);
    setSelectedOpt(null);
    setShowHint(false);
    setRoundScore(0);
    setRoundCombo(0);
    setRoundDone(false);
  }

  const activeChapter = chapters.find((c) => c.id === activeChapterId) ?? null;

  function startRound(chapterId: string | null) {
    const ch = chapters.find((c) => c.id === chapterId);
    const fresh = buildQuestionDeck(grade, board, {
      subject: ch?.subject,
      chapterId: ch?.id,
      count: 5,
    });
    setActiveChapterId(chapterId);
    setDeck(fresh);
    setIdx(0);
    setSelectedOpt(null);
    setShowHint(false);
    setRoundScore(0);
    setRoundCombo(0);
    setRoundDone(false);
  }

  const currentQ = deck[idx];

  function handleSelect(optIdx: number) {
    if (selectedOpt !== null || !currentQ) return;
    setSelectedOpt(optIdx);
    const correct = optIdx === currentQ.correctIndex;
    onAnswer(currentQ.subject, correct);
    if (correct) {
      setRoundScore((s) => s + 1);
      setRoundCombo((c) => c + 1);
    } else {
      setRoundCombo(0);
    }
  }

  function handleNext() {
    if (idx + 1 >= deck.length) {
      setRoundDone(true);
      if (activeChapterId && roundScore >= 3) {
        onChapterComplete(activeChapterId);
      }
      return;
    }
    setIdx((i) => i + 1);
    setSelectedOpt(null);
    setShowHint(false);
  }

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
              <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>PLAY</span>
            </button>

            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 4 }}>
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
                      fontWeight: 900,
                      fontSize: '0.82rem',
                      flexShrink: 0,
                    }}
                  >
                    {isCompleted ? <CheckCircle2 size={18} /> : `0${i + 1}`}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem', lineHeight: 1.2 }}>{ch.title}</div>
                    <div style={{ fontSize: '0.74rem', opacity: 0.8 }}>{subMeta.label} • {ch.planetName}</div>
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
            {roundDone ? (
              <div style={{ textAlign: 'center', padding: '18px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <Sparkles size={40} color="#f59e0b" />
                <h2 style={{ margin: 0, fontSize: '1.45rem' }}>
                  Orbit Complete! {roundScore} / {deck.length} Correct
                </h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: 400 }}>
                  {roundScore >= 4
                    ? 'Blazing fast precision! Jump to another planet or spin a fresh Random Mix.'
                    : 'Great warm-up! Every replay mixes fresh procedural problems to sharpen your speed.'}
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
                  <button type="button" className="btn btn-primary" onClick={() => startRound(activeChapterId)}>
                    Play Fresh Round
                  </button>
                  <button type="button" className="btn btn-accent" onClick={() => startRound(null)}>
                    <Shuffle size={16} /> Random Mix
                  </button>
                </div>
              </div>
            ) : currentQ ? (
              <div>
                {/* Progress & Combo Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 900, color: 'var(--c-blue)', textTransform: 'uppercase' }}>
                    {activeChapter ? activeChapter.title : 'Random Mix'} • {SUBJECT_META[currentQ.subject].label} • {idx + 1}/{deck.length}
                  </span>
                  <span className="stat-chip accent" style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                    <Flame size={13} /> {roundCombo}x Combo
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

                <h2 style={{ margin: '0 0 8px', fontSize: '1.12rem', lineHeight: 1.4 }}>{currentQ.prompt}</h2>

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

                {showHint && selectedOpt === null && (
                  <div className="feedback-banner">
                    <strong>Hint:</strong> {currentQ.hint}
                  </div>
                )}

                {selectedOpt !== null && (
                  <div className={`feedback-banner ${selectedOpt === currentQ.correctIndex ? 'success' : 'error'}`}>
                    <strong>{selectedOpt === currentQ.correctIndex ? 'Spot on!' : 'Good try — here’s the step:'}</strong>{' '}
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
