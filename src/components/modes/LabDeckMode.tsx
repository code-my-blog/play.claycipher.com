import { CheckCircle2, Lightbulb, RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ART } from '../../assets/art';
import { LAB_PUZZLES } from '../../engine/questionBank';
import { formatScore, type ScoreBucket } from '../../engine/scoring';
import type {
  ChemLabPuzzle,
  ForceLabPuzzle,
  Grade,
  LabPuzzle,
  RupeeLabPuzzle,
  SentenceLabPuzzle,
  SubjectId,
} from '../../types/game';
import { HintNudge } from '../HintNudge';

interface LabDeckModeProps {
  grade: Grade;
  completedLabs: string[];
  focusSubjects?: SubjectId[];
  labScore?: ScoreBucket;
  overallScore?: ScoreBucket;
  onCompleteLab: (labId: string, subject: SubjectId, labTitle: string) => void;
}

const LAB_KIND_LABELS: Record<LabPuzzle['kind'], { tag: string; subject: SubjectId }> = {
  'chem-balance': { tag: 'Chemistry Lab', subject: 'chemistry' },
  'physics-force': { tag: 'Physics Lab', subject: 'physics' },
  'rupee-shop': { tag: 'Math Market', subject: 'math' },
  'english-forge': { tag: 'Word Forge', subject: 'english' },
};

export function LabDeckMode({
  grade,
  completedLabs,
  focusSubjects = [],
  labScore,
  overallScore,
  onCompleteLab,
}: LabDeckModeProps) {
  // Show every lab open anytime, ordering preferred subjects and current class first
  const orderedLabs = useMemo(() => {
    return [...LAB_PUZZLES].sort((a, b) => {
      const aMatch = grade >= a.grades[0] && grade <= a.grades[1] ? 0 : 1;
      const bMatch = grade >= b.grades[0] && grade <= b.grades[1] ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      const aFocus = focusSubjects.includes(LAB_KIND_LABELS[a.kind].subject) ? 0 : 1;
      const bFocus = focusSubjects.includes(LAB_KIND_LABELS[b.kind].subject) ? 0 : 1;
      return aFocus - bFocus;
    });
  }, [grade, focusSubjects]);

  const [selectedId, setSelectedId] = useState<string>(orderedLabs[0].id);
  const activeLab = orderedLabs.find((l) => l.id === selectedId) ?? orderedLabs[0];

  return (
    <div className="game-card">
      {/* Illustrated Nano Banana Lab Banner */}
      <div className="scene-banner" style={{ backgroundImage: `url(${ART.labBg})` }}>
        <div className="scene-banner-content">
          <h1 className="scene-banner-title">Lab Deck</h1>
          <p className="scene-banner-sub">Hands-on reactions, forces, coins &amp; word puzzles — pick any station</p>
        </div>
        <img src={ART.hero} alt="AstroBubby" className="scene-mascot-peek" />
      </div>

      <div className="game-card-body">
        {/* All Labs Open Picker */}
        <div className="lab-selector-grid">
          {orderedLabs.map((lab) => {
            const done = completedLabs.includes(lab.id);
            const meta = LAB_KIND_LABELS[lab.kind];
            return (
              <button
                key={lab.id}
                type="button"
                className={`lab-pick-card ${lab.id === activeLab.id ? 'active' : ''}`}
                onClick={() => setSelectedId(lab.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', fontWeight: 800, opacity: 0.85 }}>
                  <span>{meta.tag}</span>
                  {done && <CheckCircle2 size={14} color="#16a34a" />}
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', marginTop: 3 }}>{lab.title}</div>
              </button>
            );
          })}
        </div>

        {/* Active Interactive Lab Workbench */}
        {activeLab.kind === 'chem-balance' && (
          <ChemBalancerWorkbench
            key={activeLab.id}
            puzzle={activeLab}
            onSolved={() => onCompleteLab(activeLab.id, 'chemistry', activeLab.title)}
            alreadyScored={completedLabs.includes(activeLab.id)}
            labScore={labScore}
            overallScore={overallScore}
          />
        )}
        {activeLab.kind === 'physics-force' && (
          <ForceBalanceWorkbench
            key={activeLab.id}
            puzzle={activeLab}
            onSolved={() => onCompleteLab(activeLab.id, 'physics', activeLab.title)}
            alreadyScored={completedLabs.includes(activeLab.id)}
            labScore={labScore}
            overallScore={overallScore}
          />
        )}
        {activeLab.kind === 'rupee-shop' && (
          <RupeeMarketWorkbench
            key={activeLab.id}
            puzzle={activeLab}
            onSolved={() => onCompleteLab(activeLab.id, 'math', activeLab.title)}
            alreadyScored={completedLabs.includes(activeLab.id)}
            labScore={labScore}
            overallScore={overallScore}
          />
        )}
        {activeLab.kind === 'english-forge' && (
          <SentenceForgeWorkbench
            key={activeLab.id}
            puzzle={activeLab}
            onSolved={() => onCompleteLab(activeLab.id, 'english', activeLab.title)}
            alreadyScored={completedLabs.includes(activeLab.id)}
            labScore={labScore}
            overallScore={overallScore}
          />
        )}
      </div>
    </div>
  );
}

function LabAssistFooter({
  puzzleId,
  solved,
  hintOpen,
  alreadyScored,
  labScore,
  overallScore,
  onHint,
}: {
  puzzleId: string;
  solved: boolean;
  hintOpen: boolean;
  alreadyScored?: boolean;
  labScore?: ScoreBucket;
  overallScore?: ScoreBucket;
  onHint: () => void;
}) {
  return (
    <>
      <HintNudge resetKey={puzzleId} active={!solved && !hintOpen} usualMs={11000} onAccept={onHint} />
      {solved && (
        <div className="score-panel">
          <div><strong>{alreadyScored ? 0 : 1}</strong><span>This attempt</span></div>
          <div><strong>{formatScore(labScore)}</strong><span>Lab total</span></div>
          <div><strong>{formatScore(overallScore)}</strong><span>Overall total</span></div>
        </div>
      )}
      {solved && alreadyScored ? (
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Practice replay. The stored lab total stays the same.
        </p>
      ) : null}
    </>
  );
}

/* ==================== 1. CHEMISTRY EQUATION BALANCER ==================== */
function ChemBalancerWorkbench({
  puzzle,
  onSolved,
  alreadyScored,
  labScore,
  overallScore,
}: {
  puzzle: ChemLabPuzzle;
  onSolved: () => void;
  alreadyScored?: boolean;
  labScore?: ScoreBucket;
  overallScore?: ScoreBucket;
}) {
  const [coeffs, setCoeffs] = useState<number[]>(puzzle.terms.map(() => 1));
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'hint' | 'ok' | 'err'; text: string }>({
    type: 'idle',
    text: '',
  });
  const [rewarded, setRewarded] = useState(false);
  const [scoredAtStart] = useState(Boolean(alreadyScored));

  const { left, right, elements, isBalanced, tiltDeg } = useMemo(() => {
    const L: Record<string, number> = {};
    const R: Record<string, number> = {};
    puzzle.terms.forEach((term, idx) => {
      const target = term.side === 'L' ? L : R;
      Object.entries(term.atoms).forEach(([el, count]) => {
        target[el] = (target[el] || 0) + count * coeffs[idx];
      });
    });
    const els = Array.from(new Set([...Object.keys(L), ...Object.keys(R)]));
    const bal = els.every((el) => (L[el] || 0) === (R[el] || 0));
    const lSum = Object.values(L).reduce((a, b) => a + b, 0);
    const rSum = Object.values(R).reduce((a, b) => a + b, 0);
    const tilt = bal ? 0 : Math.max(-10, Math.min(10, (rSum - lSum) * 2.4));
    return { left: L, right: R, elements: els, isBalanced: bal, tiltDeg: tilt };
  }, [puzzle, coeffs]);

  function adjust(idx: number, delta: number) {
    setCoeffs((prev) => prev.map((v, i) => (i === idx ? Math.max(1, Math.min(6, v + delta)) : v)));
    setFeedback({ type: 'idle', text: '' });
  }

  function handleCheck() {
    if (isBalanced) {
      setFeedback({ type: 'ok', text: `Balanced! ${puzzle.explanation}` });
      if (!rewarded) {
        setRewarded(true);
        onSolved();
      }
    } else {
      setFeedback({ type: 'err', text: 'Not quite balanced yet — compare each element on Left vs. Right pans!' });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{puzzle.title}</h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>{puzzle.subtitle}</p>
      </div>

      {/* Live Visual Balance Beam */}
      <div style={{ background: 'var(--bg-subtle)', border: '2px solid var(--border-ink)', borderRadius: 'var(--radius-md)', padding: 14 }}>
        <svg viewBox="0 0 560 150" style={{ width: '100%', maxHeight: 160, display: 'block' }}>
          <polygon points="280,108 260,144 300,144" fill="#64748b" />
          <g style={{ transform: `rotate(${tiltDeg}deg)`, transformOrigin: '280px 104px', transition: 'transform 0.35s cubic-bezier(.22,1,.36,1)' }}>
            <rect x="75" y="100" width="410" height="9" rx="4" fill="#0f172a" />
            <rect x="55" y="56" width="175" height="38" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
            <text x="142" y="80" textAnchor="middle" fontSize="14" fontWeight="800" fill="#0f172a">
              {elements.map((e) => `${left[e] || 0}${e}`).join('  •  ')}
            </text>
            <text x="142" y="130" textAnchor="middle" fontSize="12" fontWeight="700" fill="#475569">
              Reactants
            </text>
            <rect x="330" y="56" width="175" height="38" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
            <text x="417" y="80" textAnchor="middle" fontSize="14" fontWeight="800" fill="#0f172a">
              {elements.map((e) => `${right[e] || 0}${e}`).join('  •  ')}
            </text>
            <text x="417" y="130" textAnchor="middle" fontSize="12" fontWeight="700" fill="#475569">
              Products
            </text>
          </g>
          <rect
            x="212"
            y="10"
            width="136"
            height="30"
            rx="15"
            fill={isBalanced ? '#16a34a' : '#ffd43b'}
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          <text x="280" y="30" textAnchor="middle" fontSize="12" fontWeight="900" fill={isBalanced ? '#ffffff' : '#0f172a'}>
            {isBalanced ? 'BALANCED ✓' : 'UNBALANCED'}
          </text>
        </svg>
      </div>

      {/* Tactile Coefficient Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        {puzzle.terms.map((term, idx) => (
          <div key={term.formula + idx} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {idx > 0 && (
              <span style={{ fontSize: '1.35rem', fontWeight: 900 }}>
                {puzzle.terms[idx - 1].side === 'L' && term.side === 'R' ? '→' : '+'}
              </span>
            )}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 'var(--radius-md)',
                border: '2px solid var(--border-ink)',
                background: 'var(--bg-subtle)',
              }}
            >
              <button type="button" className="btn btn-sm" onClick={() => adjust(idx, -1)} aria-label={`Decrease ${term.name}`}>
                −
              </button>
              <span className="mono" style={{ minWidth: 22, textAlign: 'center', fontSize: '1.15rem', fontWeight: 900 }}>
                {coeffs[idx]}
              </span>
              <button type="button" className="btn btn-sm btn-accent" onClick={() => adjust(idx, 1)} aria-label={`Increase ${term.name}`}>
                +
              </button>
              <div style={{ paddingLeft: 4 }}>
                <div style={{ fontWeight: 900, fontSize: '1.1rem', lineHeight: 1 }}>{term.formula}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>{term.name}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-sm btn-accent" onClick={() => setFeedback({ type: 'hint', text: puzzle.hint })}>
            <Lightbulb size={15} /> Hint
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setCoeffs(puzzle.terms.map(() => 1));
              setFeedback({ type: 'idle', text: '' });
            }}
          >
            <RotateCcw size={15} /> Reset
          </button>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleCheck}>
          <Sparkles size={16} /> Check Balance
        </button>
      </div>

      {feedback.text && (
        <div className={`feedback-banner ${feedback.type === 'ok' ? 'success' : feedback.type === 'err' ? 'error' : ''}`}>
          {feedback.text}
        </div>
      )}

      <LabAssistFooter
        puzzleId={puzzle.id}
        solved={feedback.type === 'ok'}
        hintOpen={feedback.type === 'hint'}
        alreadyScored={scoredAtStart}
        labScore={labScore}
        overallScore={overallScore}
        onHint={() => setFeedback({ type: 'hint', text: puzzle.hint })}
      />
    </div>
  );
}

/* ==================== 2. PHYSICS FORCE THRUSTER LAB ==================== */
function ForceBalanceWorkbench({
  puzzle,
  onSolved,
  alreadyScored,
  labScore,
  overallScore,
}: {
  puzzle: ForceLabPuzzle;
  onSolved: () => void;
  alreadyScored?: boolean;
  labScore?: ScoreBucket;
  overallScore?: ScoreBucket;
}) {
  const [leftF, setLeftF] = useState(puzzle.leftForce);
  const [rightF, setRightF] = useState(puzzle.rightForce);
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'hint' | 'ok' | 'err'; text: string }>({
    type: 'idle',
    text: '',
  });
  const [rewarded, setRewarded] = useState(false);
  const [scoredAtStart] = useState(Boolean(alreadyScored));

  const net = rightF - leftF;
  const shiftX = Math.max(-70, Math.min(70, net * 6));

  function handleCheck() {
    if (net === puzzle.targetNet) {
      setFeedback({ type: 'ok', text: `Thrusters locked! ${puzzle.explanation}` });
      if (!rewarded) {
        setRewarded(true);
        onSolved();
      }
    } else {
      setFeedback({
        type: 'err',
        text: `Current net force is ${net === 0 ? '0 N' : `${Math.abs(net)} N ${net > 0 ? 'Right' : 'Left'}`}. Keep tuning!`,
      });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{puzzle.title}</h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>{puzzle.scenario}</p>
      </div>

      <div style={{ background: 'var(--bg-subtle)', border: '2px solid var(--border-ink)', borderRadius: 'var(--radius-md)', padding: 16 }}>
        <svg viewBox="0 0 560 130" style={{ width: '100%', maxHeight: 145, display: 'block' }}>
          <line x1="40" y1="102" x2="520" y2="102" stroke="#94a3b8" strokeWidth="4" strokeDasharray="8 6" />
          <g style={{ transform: `translateX(${shiftX}px)`, transition: 'transform 0.3s ease' }}>
            {/* Left Force Arrow */}
            <line x1="230" y1="68" x2={Math.max(70, 230 - leftF * 7)} y2="68" stroke="#ff4d4f" strokeWidth="7" strokeLinecap="round" />
            <text x="165" y="48" textAnchor="middle" fontSize="13" fontWeight="900" fill="#dc2626">
              ← {leftF} N
            </text>
            {/* Cargo Pod */}
            <rect x="235" y="38" width="90" height="60" rx="12" fill="#0057ff" stroke="#0f172a" strokeWidth="3" />
            <text x="280" y="73" textAnchor="middle" fontSize="13" fontWeight="900" fill="#ffffff">
              POD
            </text>
            {/* Right Force Arrow */}
            <line x1="330" y1="68" x2={Math.min(490, 330 + rightF * 7)} y2="68" stroke="#16a34a" strokeWidth="7" strokeLinecap="round" />
            <text x="395" y="48" textAnchor="middle" fontSize="13" fontWeight="900" fill="#15803d">
              {rightF} N →
            </text>
          </g>
          <text x="280" y="122" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0f172a">
            Net Force: {net === 0 ? '0 N (Balanced)' : `${Math.abs(net)} N ${net > 0 ? 'Right' : 'Left'}`}
          </text>
        </svg>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong style={{ fontSize: '0.86rem' }}>Left Thruster:</strong>
          <button
            type="button"
            className="btn btn-sm"
            disabled={puzzle.adjustableSide !== 'left'}
            onClick={() => setLeftF((v) => Math.max(0, v - 1))}
          >
            −
          </button>
          <span className="mono" style={{ minWidth: 44, textAlign: 'center', fontWeight: 900 }}>
            {leftF} N
          </span>
          <button
            type="button"
            className="btn btn-sm btn-accent"
            disabled={puzzle.adjustableSide !== 'left'}
            onClick={() => setLeftF((v) => Math.min(24, v + 1))}
          >
            +
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong style={{ fontSize: '0.86rem' }}>Right Thruster:</strong>
          <button
            type="button"
            className="btn btn-sm"
            disabled={puzzle.adjustableSide !== 'right'}
            onClick={() => setRightF((v) => Math.max(0, v - 1))}
          >
            −
          </button>
          <span className="mono" style={{ minWidth: 44, textAlign: 'center', fontWeight: 900 }}>
            {rightF} N
          </span>
          <button
            type="button"
            className="btn btn-sm btn-accent"
            disabled={puzzle.adjustableSide !== 'right'}
            onClick={() => setRightF((v) => Math.min(24, v + 1))}
          >
            +
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="btn btn-sm btn-accent" onClick={() => setFeedback({ type: 'hint', text: puzzle.hint })}>
          <Lightbulb size={15} /> Hint
        </button>
        <button type="button" className="btn btn-primary" onClick={handleCheck}>
          <Sparkles size={16} /> Fire Thrusters
        </button>
      </div>

      {feedback.text && (
        <div className={`feedback-banner ${feedback.type === 'ok' ? 'success' : feedback.type === 'err' ? 'error' : ''}`}>
          {feedback.text}
        </div>
      )}

      <LabAssistFooter
        puzzleId={puzzle.id}
        solved={feedback.type === 'ok'}
        hintOpen={feedback.type === 'hint'}
        alreadyScored={scoredAtStart}
        labScore={labScore}
        overallScore={overallScore}
        onHint={() => setFeedback({ type: 'hint', text: puzzle.hint })}
      />
    </div>
  );
}

/* ==================== 3. JUNIOR INDIAN RUPEE SPACE MARKET ==================== */
function RupeeMarketWorkbench({
  puzzle,
  onSolved,
  alreadyScored,
  labScore,
  overallScore,
}: {
  puzzle: RupeeLabPuzzle;
  onSolved: () => void;
  alreadyScored?: boolean;
  labScore?: ScoreBucket;
  overallScore?: ScoreBucket;
}) {
  const [tray, setTray] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'hint' | 'ok' | 'err'; text: string }>({
    type: 'idle',
    text: '',
  });
  const [scoredAtStart] = useState(Boolean(alreadyScored));
  const [rewarded, setRewarded] = useState(false);

  const total = tray.reduce((a, b) => a + b, 0);

  function addCoin(val: number) {
    setTray((prev) => [...prev, val]);
    setFeedback({ type: 'idle', text: '' });
  }

  function removeCoin(idx: number) {
    setTray((prev) => prev.filter((_, i) => i !== idx));
    setFeedback({ type: 'idle', text: '' });
  }

  function handlePay() {
    if (total === puzzle.targetRupees) {
      setFeedback({ type: 'ok', text: `Awesome! You paid exact change ₹${puzzle.targetRupees} for the ${puzzle.itemName}!` });
      if (!rewarded) {
        setRewarded(true);
        onSolved();
      }
    } else if (total < puzzle.targetRupees) {
      setFeedback({ type: 'err', text: `You have ₹${total}. Add ₹${puzzle.targetRupees - total} more!` });
    } else {
      setFeedback({ type: 'err', text: `Oops! ₹${total} is ₹${total - puzzle.targetRupees} too much. Tap a coin on the tray to remove it.` });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
            {puzzle.itemEmoji} Buy the {puzzle.itemName} for ₹{puzzle.targetRupees}!
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            Tap coins below to build exact Indian Rupee change (practice puzzle — never real money).
          </p>
        </div>
        <div
          className="mono"
          style={{
            padding: '10px 16px',
            borderRadius: 'var(--radius-md)',
            border: '2.5px solid var(--border-ink)',
            background: total === puzzle.targetRupees ? '#dcfce7' : 'var(--btn-accent-bg)',
            fontWeight: 900,
            fontSize: '1.1rem',
          }}
        >
          ₹{total} / ₹{puzzle.targetRupees}
        </div>
      </div>

      {/* Coin Tray */}
      <div
        style={{
          minHeight: 68,
          padding: 12,
          borderRadius: 'var(--radius-md)',
          border: '2px dashed var(--border-soft)',
          background: 'var(--bg-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {tray.length === 0 ? (
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Tap coins below to place them on your tray...
          </span>
        ) : (
          tray.map((c, idx) => (
            <button
              key={`${c}-${idx}`}
              type="button"
              className="btn btn-sm btn-accent"
              onClick={() => removeCoin(idx)}
              title="Tap to remove coin"
            >
              ₹{c} ×
            </button>
          ))
        )}
      </div>

      {/* Coin Buttons */}
      <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 14 }}>
        {puzzle.coins.map((c) => (
          <button key={c} type="button" className="coin-btn" onClick={() => addCoin(c)}>
            ₹{c}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-sm btn-accent" onClick={() => setFeedback({ type: 'hint', text: puzzle.hint })}>
            <Lightbulb size={15} /> Hint
          </button>
          <button type="button" className="btn btn-sm" onClick={() => { setTray([]); setFeedback({ type: 'idle', text: '' }); }}>
            <RotateCcw size={15} /> Clear
          </button>
        </div>
        <button type="button" className="btn btn-primary" onClick={handlePay}>
          <Sparkles size={16} /> Check Exact Change
        </button>
      </div>

      {feedback.text && (
        <div className={`feedback-banner ${feedback.type === 'ok' ? 'success' : feedback.type === 'err' ? 'error' : ''}`}>
          {feedback.text}
        </div>
      )}

      <LabAssistFooter
        puzzleId={puzzle.id}
        solved={feedback.type === 'ok'}
        hintOpen={feedback.type === 'hint'}
        alreadyScored={scoredAtStart}
        labScore={labScore}
        overallScore={overallScore}
        onHint={() => setFeedback({ type: 'hint', text: puzzle.hint })}
      />
    </div>
  );
}

/* ==================== 4. ENGLISH SENTENCE & VOICE FORGE ==================== */
function SentenceForgeWorkbench({
  puzzle,
  onSolved,
  alreadyScored,
  labScore,
  overallScore,
}: {
  puzzle: SentenceLabPuzzle;
  onSolved: () => void;
  alreadyScored?: boolean;
  labScore?: ScoreBucket;
  overallScore?: ScoreBucket;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'hint' | 'ok' | 'err'; text: string }>({
    type: 'idle',
    text: '',
  });
  const [rewarded, setRewarded] = useState(false);
  const [scoredAtStart] = useState(Boolean(alreadyScored));

  const remaining = puzzle.wordBank.filter((w) => !chosen.includes(w));

  function handleCheck() {
    const ok =
      chosen.length === puzzle.expectedTokens.length &&
      chosen.every((tok, idx) => tok === puzzle.expectedTokens[idx]);
    if (ok) {
      setFeedback({ type: 'ok', text: `Spot on! ${puzzle.explanation}` });
      if (!rewarded) {
        setRewarded(true);
        onSolved();
      }
    } else {
      setFeedback({ type: 'err', text: 'Check the word order or verb form — tap any placed tile to remove it.' });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{puzzle.title}</h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>{puzzle.instruction}</p>
        <div className="formula-box" style={{ fontSize: '1rem', fontWeight: 800 }}>
          “{puzzle.sourceSentence}”
        </div>
      </div>

      {/* Assembled Answer Line */}
      <div
        style={{
          minHeight: 62,
          padding: 12,
          borderRadius: 'var(--radius-md)',
          border: '2px solid var(--border-ink)',
          background: 'var(--bg-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
        }}
      >
        {chosen.length === 0 ? (
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Tap word tiles below in order...
          </span>
        ) : (
          chosen.map((word) => (
            <button
              key={word}
              type="button"
              className="btn btn-sm btn-blue"
              onClick={() => setChosen((prev) => prev.filter((w) => w !== word))}
            >
              {word}
            </button>
          ))
        )}
      </div>

      {/* Word Bank */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {remaining.map((word) => (
          <button
            key={word}
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setChosen((prev) => [...prev, word]);
              setFeedback({ type: 'idle', text: '' });
            }}
          >
            {word}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-sm btn-accent" onClick={() => setFeedback({ type: 'hint', text: puzzle.hint })}>
            <Lightbulb size={15} /> Hint
          </button>
          <button type="button" className="btn btn-sm" onClick={() => { setChosen([]); setFeedback({ type: 'idle', text: '' }); }}>
            <RotateCcw size={15} /> Clear
          </button>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleCheck}>
          <Sparkles size={16} /> Check Sentence
        </button>
      </div>

      {feedback.text && (
        <div className={`feedback-banner ${feedback.type === 'ok' ? 'success' : feedback.type === 'err' ? 'error' : ''}`}>
          {feedback.text}
        </div>
      )}

      <LabAssistFooter
        puzzleId={puzzle.id}
        solved={feedback.type === 'ok'}
        hintOpen={feedback.type === 'hint'}
        alreadyScored={scoredAtStart}
        labScore={labScore}
        overallScore={overallScore}
        onHint={() => setFeedback({ type: 'hint', text: puzzle.hint })}
      />
    </div>
  );
}
