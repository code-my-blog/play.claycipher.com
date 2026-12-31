import type {
  ChemLabPuzzle,
  CompletedSet,
  ForceLabPuzzle,
  GameModeId,
  LabPuzzle,
  QuizQuestion,
  RupeeLabPuzzle,
  SentenceLabPuzzle,
  SetReviewItem,
  SubjectId,
} from '../types/game';
import { conceptsForQuestion } from './mastery';
import { questionKey } from './questionPicker';

export const MAX_COMPLETED_SETS = 40;
export const MAX_SET_ITEMS = 500;

export const MODE_LABELS: Record<GameModeId, string> = {
  lab: 'Lab Deck',
  sprint: 'Orbit Sprint',
  bridge: 'Star Bridge',
  revise: 'Revise',
  exam: 'Exam Prep',
};

export function newSetId(mode: GameModeId, finishedAt = Date.now()): string {
  return `${finishedAt}-${mode}-${Math.random().toString(36).slice(2, 8)}`;
}

export function reviewFromQuestion(
  question: QuizQuestion,
  selectedIndex: number,
  practiceOnly = false
): SetReviewItem {
  return {
    id: `${questionKey(question)}-${selectedIndex}`,
    prompt: question.prompt,
    ...(question.formula ? { formula: question.formula } : {}),
    kidAnswer: question.options[selectedIndex] ?? 'I left this blank',
    correctAnswer: question.options[question.correctIndex] ?? '',
    isCorrect: selectedIndex === question.correctIndex,
    practiceOnly,
    subject: question.subject,
    chapterId: question.chapterId,
    conceptIds: conceptsForQuestion(question).map((concept) => concept.id),
  };
}

export function reviewQuestionText(item: Pick<SetReviewItem, 'prompt' | 'formula'>): string {
  const formula = item.formula?.trim();
  if (!formula) return item.prompt;
  const plain = formula
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\times/g, '×')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
    .replace(/\\quad/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain ? `${item.prompt} ${plain}` : item.prompt;
}

export function labReviewPrompt(puzzle: LabPuzzle): string {
  if (puzzle.kind === 'chem-balance') {
    const start = formatChemEquation(
      puzzle,
      puzzle.terms.map(() => 1)
    );
    return `${puzzle.title}. ${puzzle.subtitle}. Starting equation: ${start}.`.trim();
  }
  if (puzzle.kind === 'physics-force') {
    return `${puzzle.title}. ${puzzle.scenario}`.trim();
  }
  if (puzzle.kind === 'rupee-shop') {
    return `${puzzle.title}. Buy the ${puzzle.itemName} for exactly ₹${puzzle.targetRupees}.`;
  }
  return `${puzzle.title}. ${puzzle.instruction} “${puzzle.sourceSentence}”`;
}

export function formatChemEquation(puzzle: ChemLabPuzzle, coeffs: number[]): string {
  const left = puzzle.terms
    .map((term, idx) => ({ term, coeff: coeffs[idx] ?? 1 }))
    .filter((item) => item.term.side === 'L')
    .map((item) => `${item.coeff} ${item.term.formula}`)
    .join(' + ');
  const right = puzzle.terms
    .map((term, idx) => ({ term, coeff: coeffs[idx] ?? 1 }))
    .filter((item) => item.term.side === 'R')
    .map((item) => `${item.coeff} ${item.term.formula}`)
    .join(' + ');
  return `${left} → ${right}`;
}

export function formatForceAnswer(leftForce: number, rightForce: number): string {
  const net = rightForce - leftForce;
  const netLabel = net === 0 ? '0 N' : `${Math.abs(net)} N ${net > 0 ? 'right' : 'left'}`;
  return `Left ${leftForce} N, right ${rightForce} N, net ${netLabel}`;
}

export function correctForceAnswer(puzzle: ForceLabPuzzle): string {
  if (puzzle.adjustableSide === 'right') {
    return formatForceAnswer(puzzle.leftForce, puzzle.leftForce + puzzle.targetNet);
  }
  return formatForceAnswer(puzzle.rightForce - puzzle.targetNet, puzzle.rightForce);
}

export function formatRupeeAnswer(tray: number[]): string {
  const total = tray.reduce((sum, coin) => sum + coin, 0);
  if (tray.length === 0) return 'No coins, ₹0';
  return `${tray.map((coin) => `₹${coin}`).join(' + ')} = ₹${total}`;
}

export function formatSentenceAnswer(tokens: string[]): string {
  return tokens.length > 0 ? tokens.join(' ') : 'No words placed';
}

export function reviewFromLabCheck(
  puzzle: LabPuzzle,
  kidAnswer: string,
  correctAnswer: string,
  isCorrect: boolean,
  practiceOnly = false
): SetReviewItem {
  const subject = labSubject(puzzle);
  return {
    id: `${puzzle.id}-${kidAnswer}-${isCorrect ? 'ok' : 'miss'}`,
    prompt: labReviewPrompt(puzzle),
    kidAnswer,
    correctAnswer,
    isCorrect,
    practiceOnly,
    subject,
    conceptIds: conceptsForQuestion({
      subject,
      prompt: `${puzzle.title} ${'subtitle' in puzzle ? puzzle.subtitle : ''} ${'scenario' in puzzle ? puzzle.scenario : ''} ${'instruction' in puzzle ? puzzle.instruction : ''}`,
      explanation: 'explanation' in puzzle ? puzzle.explanation : '',
    }).map((concept) => concept.id),
  };
}

function labSubject(puzzle: LabPuzzle): SubjectId {
  if (puzzle.kind === 'chem-balance') return 'chemistry';
  if (puzzle.kind === 'physics-force') return 'physics';
  if (puzzle.kind === 'rupee-shop') return 'math';
  return 'english';
}

export function labCorrectAnswer(puzzle: LabPuzzle): string {
  if (puzzle.kind === 'chem-balance') return formatChemEquation(puzzle, puzzle.solution);
  if (puzzle.kind === 'physics-force') return correctForceAnswer(puzzle);
  if (puzzle.kind === 'rupee-shop') return `Exactly ₹${(puzzle as RupeeLabPuzzle).targetRupees}`;
  return formatSentenceAnswer((puzzle as SentenceLabPuzzle).expectedTokens);
}

export function summarizeSet(
  items: SetReviewItem[],
  negativeMarking = false
): CompletedSet['score'] {
  const scored = items.filter((item) => !item.practiceOnly);
  const correct = scored.filter((item) => item.isCorrect).length;
  const attempted = scored.length;
  const points = negativeMarking ? correct - (attempted - correct) : correct;
  return { correct, attempted, points };
}

export function buildCompletedSet(options: {
  mode: GameModeId;
  title: string;
  items: SetReviewItem[];
  negativeMarking?: boolean;
  finishedAt?: number;
  id?: string;
  elapsedSeconds?: number;
}): CompletedSet {
  const finishedAt = options.finishedAt ?? Date.now();
  const items = options.items.slice(0, MAX_SET_ITEMS).map(normalizeReviewItem);
  return {
    id: options.id ?? newSetId(options.mode, finishedAt),
    finishedAt,
    mode: options.mode,
    title: options.title,
    score: summarizeSet(items, Boolean(options.negativeMarking)),
    items,
    ...(typeof options.elapsedSeconds === 'number' ? { elapsedSeconds: Math.max(0, Math.floor(options.elapsedSeconds)) } : {}),
  };
}

function isSubjectId(value: unknown): value is SubjectId {
  return value === 'math' || value === 'science' || value === 'physics' || value === 'chemistry' || value === 'biology' || value === 'english';
}

function isReviewItem(value: unknown): value is SetReviewItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<SetReviewItem>;
  return (
    typeof item.id === 'string' &&
    typeof item.prompt === 'string' &&
    (item.formula === undefined || typeof item.formula === 'string') &&
    typeof item.kidAnswer === 'string' &&
    typeof item.correctAnswer === 'string' &&
    typeof item.isCorrect === 'boolean'
  );
}

function normalizeReviewItem(item: SetReviewItem): SetReviewItem {
  const conceptIds = Array.isArray(item.conceptIds) ? item.conceptIds.filter((id) => typeof id === 'string' && id.length > 0) : [];
  return {
    id: item.id,
    prompt: item.prompt,
    ...(typeof item.formula === 'string' && item.formula.trim() ? { formula: item.formula } : {}),
    kidAnswer: item.kidAnswer,
    correctAnswer: item.correctAnswer,
    isCorrect: item.isCorrect,
    ...(item.practiceOnly ? { practiceOnly: true } : {}),
    ...(isSubjectId(item.subject) ? { subject: item.subject } : {}),
    ...(typeof item.chapterId === 'string' && item.chapterId ? { chapterId: item.chapterId } : {}),
    ...(conceptIds.length > 0 ? { conceptIds } : {}),
  };
}

function isGameMode(value: unknown): value is GameModeId {
  return value === 'lab' || value === 'sprint' || value === 'bridge' || value === 'revise' || value === 'exam';
}

export function normalizeCompletedSets(value: unknown): CompletedSet[] {
  if (!Array.isArray(value)) return [];
  const next: CompletedSet[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const set = raw as Partial<CompletedSet>;
    if (!set.id || typeof set.finishedAt !== 'number' || !isGameMode(set.mode) || !set.title) continue;
    const items = Array.isArray(set.items) ? set.items.filter(isReviewItem).slice(0, MAX_SET_ITEMS).map(normalizeReviewItem) : [];
    const score = set.score && typeof set.score === 'object' ? set.score : summarizeSet(items);
    next.push({
      id: String(set.id),
      finishedAt: set.finishedAt,
      mode: set.mode,
      title: String(set.title),
      score: {
        correct: Number(score.correct) || 0,
        attempted: Number(score.attempted) || 0,
        points: Number(score.points) || 0,
      },
      items,
      ...(typeof set.elapsedSeconds === 'number' ? { elapsedSeconds: Math.max(0, Math.floor(set.elapsedSeconds)) } : {}),
    });
  }
  return next.sort((a, b) => b.finishedAt - a.finishedAt).slice(0, MAX_COMPLETED_SETS);
}

export function mergeCompletedSets(local: unknown, remote: unknown): CompletedSet[] {
  const byId = new Map<string, CompletedSet>();
  for (const set of [...normalizeCompletedSets(local), ...normalizeCompletedSets(remote)]) {
    const current = byId.get(set.id);
    if (!current || set.finishedAt > current.finishedAt) byId.set(set.id, set);
  }
  return [...byId.values()].sort((a, b) => b.finishedAt - a.finishedAt).slice(0, MAX_COMPLETED_SETS);
}

export function appendCompletedSet<T extends { completedSets?: CompletedSet[] }>(
  progress: T,
  set: CompletedSet
): T {
  const current = normalizeCompletedSets(progress.completedSets);
  if (current.some((item) => item.id === set.id)) return progress;
  const archived = normalizeCompletedSets([set])[0];
  if (!archived) return progress;
  return {
    ...progress,
    completedSets: [archived, ...current].slice(0, MAX_COMPLETED_SETS),
  };
}

export function formatSetScore(score: CompletedSet['score']): string {
  return `I got ${score.correct} of ${score.attempted} right • ${score.points} pts`;
}

export function formatSetDate(finishedAt: number): string {
  return `${new Date(finishedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`;
}
