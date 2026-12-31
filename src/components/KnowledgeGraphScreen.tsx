import { useMemo, useState } from 'react';
import {
  buildKnowledgeGraph,
  findKnowledgeNode,
  questionsForKnowledgeNode,
  relatedKnowledgeNodes,
  type KnowledgeNode,
} from '../engine/knowledgeGraph';
import { reviewQuestionText } from '../engine/setHistory';
import type { PlayerProgress } from '../types/game';
import { ReviewQuestion } from './ReviewQuestion';

interface KnowledgeGraphScreenProps {
  progress: PlayerProgress;
  onClose: () => void;
}

interface PlacedNode extends KnowledgeNode {
  x: number;
  y: number;
  r: number;
}

function placeNodes(nodes: KnowledgeNode[]): PlacedNode[] {
  const subjects = nodes.filter((node) => node.kind === 'subject');
  const placed: PlacedNode[] = [];
  const cx = 360;
  const cy = 250;
  subjects.forEach((subject, index) => {
    const angle = (Math.PI * 2 * index) / Math.max(subjects.length, 1) - Math.PI / 2;
    const sx = cx + Math.cos(angle) * 118;
    const sy = cy + Math.sin(angle) * 88;
    placed.push({ ...subject, x: sx, y: sy, r: 34 });
    const concepts = nodes.filter((node) => node.kind === 'concept' && node.subject === subject.subject);
    concepts.forEach((concept, conceptIndex) => {
      const spread = concepts.length === 1 ? 0 : (conceptIndex - (concepts.length - 1) / 2) * 0.42;
      const conceptAngle = angle + spread;
      placed.push({
        ...concept,
        x: cx + Math.cos(conceptAngle) * 210,
        y: cy + Math.sin(conceptAngle) * 168,
        r: 24,
      });
    });
  });
  return placed;
}

export function KnowledgeGraphScreen({ progress, onClose }: KnowledgeGraphScreenProps) {
  const graph = useMemo(() => buildKnowledgeGraph(progress), [progress]);
  const placed = useMemo(() => placeNodes(graph.nodes), [graph.nodes]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [questionKey, setQuestionKey] = useState<string | null>(null);
  const selected = selectedId ? findKnowledgeNode(graph, selectedId) : undefined;
  const related = selectedId ? relatedKnowledgeNodes(graph, selectedId) : [];
  const questions = selected ? questionsForKnowledgeNode(progress, selected) : [];
  const openQuestion = questions.find((row) => `${row.setId}-${row.index}` === questionKey);

  return (
    <div className="preference-screen knowledge-screen" role="dialog" aria-modal="true" aria-label="My knowledge graph">
      <div className="knowledge-card">
        <div className="achievements-top">
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Back to play
          </button>
          <p className="preference-kicker">My knowledge graph</p>
        </div>
        <h1>What I have learned, tested, and scored</h1>
        <p className="achievements-copy">
          I draw each subject and concept from my play. Tap a node to see its score and the questions I saved for it.
        </p>
        <div className="knowledge-graph-wrap">
          <svg className="knowledge-graph" viewBox="0 0 720 500" role="img" aria-label="Subjects and concepts">
            {graph.edges.map((edge) => {
              const from = placed.find((node) => node.id === edge.from);
              const to = placed.find((node) => node.id === edge.to);
              if (!from || !to) return null;
              const active = selectedId === edge.from || selectedId === edge.to;
              return (
                <line
                  key={`${edge.from}-${edge.to}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  className={active ? 'knowledge-edge active' : 'knowledge-edge'}
                />
              );
            })}
            {placed.map((node) => (
              <g
                key={node.id}
                className={`knowledge-node ${node.kind} ${node.learned ? 'learned' : ''} ${selectedId === node.id ? 'selected' : ''}`}
                transform={`translate(${node.x} ${node.y})`}
                onClick={() => {
                  setSelectedId(node.id);
                  setQuestionKey(null);
                }}
              >
                <circle r={node.r} />
                <text y={node.kind === 'subject' ? 4 : 3}>{node.kind === 'subject' ? node.label : node.scored}</text>
                <title>
                  {node.label} • tested {node.tested} • scored {node.scored}
                </title>
              </g>
            ))}
          </svg>
        </div>
        <div className="knowledge-legend">
          {graph.nodes
            .filter((node) => node.kind === 'subject')
            .map((node) => (
              <button
                key={node.id}
                type="button"
                className={`btn btn-sm ${selectedId === node.id ? 'btn-active' : ''}`}
                onClick={() => {
                  setSelectedId(node.id);
                  setQuestionKey(null);
                }}
              >
                {node.label} • {node.scoreLabel}
              </button>
            ))}
        </div>

        {selected ? (
          <section className="knowledge-drill" aria-label={`${selected.label} details`}>
            <h2>{selected.label}</h2>
            <p className="achievements-copy">
              {selected.kind === 'subject' ? 'Subject' : `Concept in ${selected.subjectLabel}`} • {selected.mastery} • tested {selected.tested} • scored{' '}
              {selected.scored} • {selected.scoreLabel}
            </p>
            {related.length > 0 ? (
              <div className="knowledge-related">
                {related.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setSelectedId(node.id);
                      setQuestionKey(null);
                    }}
                  >
                    {node.label} • {node.scoreLabel}
                  </button>
                ))}
              </div>
            ) : null}
            {openQuestion ? (
              <article className={`end-set-item ${openQuestion.item.isCorrect ? 'right' : 'wrong'}`}>
                <ReviewQuestion item={openQuestion.item} />
                <p>
                  <strong>My answer:</strong> {openQuestion.item.kidAnswer}
                </p>
                <p>
                  <strong>The right answer:</strong> {openQuestion.item.correctAnswer}
                </p>
                <button type="button" className="btn btn-sm" onClick={() => setQuestionKey(null)}>
                  Back to this node
                </button>
              </article>
            ) : (
              <div className="archive-list">
                {questions.length === 0 ? (
                  <p className="achievements-copy">I have no saved questions for this node yet.</p>
                ) : (
                  questions.map((row) => (
                    <button
                      key={`${row.setId}-${row.index}`}
                      type="button"
                      className={`achievements-row ${row.item.isCorrect ? 'right' : 'wrong'}`}
                      onClick={() => setQuestionKey(`${row.setId}-${row.index}`)}
                    >
                      <strong>
                        {row.item.isCorrect ? 'I got this right' : 'I got this wrong'} • {reviewQuestionText(row.item)}
                      </strong>
                      <span>
                        My answer: {row.item.kidAnswer} • The right answer: {row.item.correctAnswer}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </section>
        ) : (
          <p className="achievements-copy">Tap a subject or concept to drill in.</p>
        )}
      </div>
    </div>
  );
}
