import type { PlayerProgress, SubjectId } from '../types/game';
import { CHAPTER_MAP, getSubjectsForGrade, SUBJECT_META } from './curriculum';
import { CONCEPTS, masteryLabel } from './mastery';
import { questionsForConcept, questionsForSubject, type ReportQuestion } from './progressReport';
import { formatScore, normalizeScore, type ScoreBucket } from './scoring';

export type KnowledgeNodeKind = 'subject' | 'concept';

export interface KnowledgeNode {
  id: string;
  kind: KnowledgeNodeKind;
  label: string;
  subject: SubjectId;
  subjectLabel: string;
  learned: boolean;
  tested: number;
  scored: number;
  scoreLabel: string;
  mastery: string;
  chapterIds: string[];
}

export interface KnowledgeEdge {
  from: string;
  to: string;
}

export interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}

function subjectScore(progress: PlayerProgress, subject: SubjectId): ScoreBucket {
  return normalizeScore(progress.subjectScores?.[`subject:${subject}`] ?? progress.subjectScores?.[subject]);
}

function conceptQuestions(progress: PlayerProgress, conceptId: string): ReportQuestion[] {
  return questionsForConcept(progress, conceptId);
}

export function buildKnowledgeGraph(progress: PlayerProgress): KnowledgeGraph {
  const subjects = getSubjectsForGrade(progress.grade);
  const nodes: KnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];

  for (const subject of subjects) {
    const score = subjectScore(progress, subject);
    const stats = progress.subjectStats?.[subject];
    const tested = Math.max(score.attempted, stats?.answered ?? 0);
    const scored = Math.max(score.correct, stats?.correct ?? 0);
    const learned =
      scored > 0 ||
      (progress.mastery?.[`subject:${subject}`]?.correct ?? 0) > 0 ||
      CHAPTER_MAP.some((chapter) => chapter.subject === subject && (progress.completedChapters ?? []).includes(chapter.id));
    nodes.push({
      id: `subject:${subject}`,
      kind: 'subject',
      label: SUBJECT_META[subject].label,
      subject,
      subjectLabel: SUBJECT_META[subject].label,
      learned,
      tested,
      scored,
      scoreLabel: formatScore(score.attempted > 0 ? score : { correct: scored, attempted: tested, attempts: tested, points: scored }),
      mastery: learned ? 'Learned' : tested > 0 ? 'Tested' : 'Not started',
      chapterIds: CHAPTER_MAP.filter((chapter) => chapter.subject === subject).map((chapter) => chapter.id),
    });

    const concepts = CONCEPTS.filter((concept) => concept.subject === subject);
    for (const concept of concepts) {
      const entry = progress.mastery?.[concept.id];
      const saved = conceptQuestions(progress, concept.id);
      const testedCount = Math.max(entry?.correct ?? 0, saved.length);
      const scoredCount = saved.filter((row) => row.item.isCorrect).length || (entry?.correct ?? 0);
      const conceptLearned = (entry?.correct ?? 0) > 0 || scoredCount > 0;
      nodes.push({
        id: `concept:${concept.id}`,
        kind: 'concept',
        label: concept.label,
        subject,
        subjectLabel: SUBJECT_META[subject].label,
        learned: conceptLearned,
        tested: testedCount,
        scored: scoredCount,
        scoreLabel: `${scoredCount} scored`,
        mastery: masteryLabel(entry?.level ?? 0),
        chapterIds: concept.chapterIds ?? [],
      });
      edges.push({ from: `subject:${subject}`, to: `concept:${concept.id}` });
    }
  }

  return { nodes, edges };
}

export function findKnowledgeNode(graph: KnowledgeGraph, nodeId: string): KnowledgeNode | undefined {
  return graph.nodes.find((node) => node.id === nodeId);
}

export function relatedKnowledgeNodes(graph: KnowledgeGraph, nodeId: string): KnowledgeNode[] {
  const node = findKnowledgeNode(graph, nodeId);
  if (!node) return [];
  if (node.kind === 'subject') {
    return graph.nodes.filter((item) => item.kind === 'concept' && item.subject === node.subject);
  }
  return graph.nodes.filter((item) => item.id === `subject:${node.subject}`);
}

export function questionsForKnowledgeNode(progress: PlayerProgress, node: KnowledgeNode): ReportQuestion[] {
  if (node.kind === 'subject') return questionsForSubject(progress, node.subject);
  return questionsForConcept(progress, node.id.replace(/^concept:/, ''));
}
