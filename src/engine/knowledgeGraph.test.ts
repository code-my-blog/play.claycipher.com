import { describe, expect, it } from 'vitest';
import { createDefaultProgress, recordAnswer } from './storage';
import { buildCompletedSet, reviewFromQuestion } from './setHistory';
import { buildKnowledgeGraph, findKnowledgeNode, questionsForKnowledgeNode, relatedKnowledgeNodes } from './knowledgeGraph';
import type { PlayerProgress, QuizQuestion } from '../types/game';

const force: QuizQuestion = {
  id: 'q-graph-force',
  subject: 'physics',
  chapterId: 'ch-e-force',
  prompt: 'The SI unit of force is:',
  options: ['newton (N)', 'joule (J)', 'pascal (Pa)', 'watt (W)'],
  correctIndex: 0,
  hint: 'Named after Isaac Newton.',
  explanation: 'Force is measured in newtons.',
  difficulty: 1,
  grades: [6, 8],
  boards: ['cbse'],
};

describe('knowledge graph', () => {
  it('builds subject and concept nodes from learned, tested, and scored play', () => {
    let progress = { ...createDefaultProgress(), grade: 8 as PlayerProgress['grade'] };
    progress = recordAnswer(progress, 'physics', true, 0, force, 'q-graph-force', 'sprint');
    const set = buildCompletedSet({
      id: 'set-graph',
      mode: 'sprint',
      title: 'Orbit Sprint • Random Mix',
      items: [reviewFromQuestion(force, 0)],
    });
    progress = { ...progress, completedSets: [set] };

    const graph = buildKnowledgeGraph(progress);
    const physics = findKnowledgeNode(graph, 'subject:physics');
    const motion = findKnowledgeNode(graph, 'concept:kinetic-energy');
    expect(physics?.tested).toBeGreaterThan(0);
    expect(physics?.scored).toBeGreaterThan(0);
    expect(physics?.learned).toBe(true);
    expect(motion?.subject).toBe('physics');
    expect(relatedKnowledgeNodes(graph, 'subject:physics').some((node) => node.id === 'concept:kinetic-energy')).toBe(true);
    expect(questionsForKnowledgeNode(progress, motion!).length).toBeGreaterThan(0);
    expect(graph.edges.some((edge) => edge.from === 'subject:physics' && edge.to === 'concept:kinetic-energy')).toBe(true);
  });
});
