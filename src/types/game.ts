export type Grade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type AgeTier = 'junior' | 'explorer' | 'scholar';

export type CurriculumTrackId =
  | 'cbse'
  | 'icse'
  | 'telangana'
  | 'usa'
  | 'uk'
  | 'japan'
  | 'china'
  | 'singapore'
  | 'eamcet'
  | 'jee'
  | 'iit'
  | 'jee-main'
  | 'jee-advanced'
  | 'neet'
  | 'sat'
  | 'act'
  | 'ap'
  | 'gcse'
  | 'a-level'
  | 'psle'
  | 'o-level'
  | 'gaokao'
  | 'japan-common-test';

export type CurriculumMode = 'all-india' | 'mix-all' | 'custom';

export type BoardTrack = 'combined' | 'cbse' | 'icse' | 'telangana';

export type SubjectId = 'math' | 'science' | 'physics' | 'chemistry' | 'biology' | 'english';

export type ThemeId = 'cosmic' | 'toybox' | 'pixel';

export type GameModeId = 'lab' | 'sprint' | 'bridge' | 'revise' | 'exam';

export type DifficultyId = 1 | 2 | 3;

export interface ChapterNode {
  id: string;
  title: string;
  planetName: string;
  subject: SubjectId;
  grades: [Grade, Grade]; // inclusive range
  boards: CurriculumTrackId[];
  summary: string;
}

export interface QuizQuestion {
  id: string;
  subject: SubjectId;
  chapterId?: string;
  /** Concept tag used by the shared bank. Required on newly stored questions. */
  conceptId?: string;
  grades: [Grade, Grade];
  boards: CurriculumTrackId[];
  prompt: string;
  /** Optional KaTeX formula displayed prominently below prompt */
  formula?: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  difficulty: 1 | 2 | 3;
}

export interface ChemTerm {
  formula: string;
  name: string;
  side: 'L' | 'R';
  atoms: Record<string, number>;
}

export interface ChemLabPuzzle {
  id: string;
  kind: 'chem-balance';
  title: string;
  subtitle: string;
  grades: [Grade, Grade];
  boards: CurriculumTrackId[];
  terms: ChemTerm[];
  solution: number[];
  hint: string;
  explanation: string;
}

export interface RupeeLabPuzzle {
  id: string;
  kind: 'rupee-shop';
  title: string;
  itemName: string;
  itemEmoji: string;
  targetRupees: number;
  coins: number[];
  grades: [Grade, Grade];
  boards: CurriculumTrackId[];
  hint: string;
}

export interface ForceLabPuzzle {
  id: string;
  kind: 'physics-force';
  title: string;
  scenario: string;
  leftForce: number;
  rightForce: number;
  targetNet: number; // positive = right, negative = left, 0 = balanced
  adjustableSide: 'left' | 'right';
  grades: [Grade, Grade];
  boards: CurriculumTrackId[];
  hint: string;
  explanation: string;
}

export interface SentenceLabPuzzle {
  id: string;
  kind: 'english-forge';
  title: string;
  instruction: string;
  sourceSentence: string;
  wordBank: string[];
  expectedTokens: string[];
  grades: [Grade, Grade];
  boards: CurriculumTrackId[];
  hint: string;
  explanation: string;
}

export type LabPuzzle = ChemLabPuzzle | RupeeLabPuzzle | ForceLabPuzzle | SentenceLabPuzzle;

export interface BossProfile {
  id: string;
  name: string;
  sector: string;
  sprite: string;
  maxHp: number;
  taunt: string;
  victoryLine: string;
  subjects: SubjectId[];
}

export interface SetReviewItem {
  id: string;
  prompt: string;
  formula?: string;
  kidAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  practiceOnly?: boolean;
  subject?: SubjectId;
  chapterId?: string;
  conceptIds?: string[];
}

export interface CompletedSet {
  id: string;
  finishedAt: number;
  mode: GameModeId;
  title: string;
  score: { correct: number; attempted: number; points: number };
  items: SetReviewItem[];
  elapsedSeconds?: number;
}

export type RankId = 'spark' | 'comet' | 'nebula' | 'galaxy' | 'cosmos';

export type SessionLengthId = 'short' | '50' | '100' | 'perpetual';

export type MilestoneReason = 'preferences' | 'game' | 'mastery' | 'reset';

export interface PlayMilestone {
  id: string;
  savedAt: number;
  reason: MilestoneReason;
  label: string;
  snapshot: Omit<PlayerProgress, 'milestones'>;
}

export interface PlayerProgress {
  onboarded: boolean;
  playerName: string;
  grade: Grade;
  board: BoardTrack;
  curriculumMode?: CurriculumMode;
  curriculumTracks?: CurriculumTrackId[];
  theme: ThemeId;
  mode: GameModeId;
  xp: number;
  stars: number;
  streak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  completedChapters: string[];
  completedLabs: string[];
  defeatedBosses: string[];
  subjectStats: Record<SubjectId, { answered: number; correct: number }>;
  soundEnabled: boolean;
  landingSeen: boolean;
  preferencesSet: boolean;
  preferencesCleared: boolean;
  modeChosen: boolean;
  focusSubjects: SubjectId[];
  difficulty: DifficultyId;
  negativeMarking: boolean;
  focusMode: boolean;
  timedSets: boolean;
  promotionBarPercent: number;
  playLevel: number;
  sessionLength: SessionLengthId;
  adaptiveLevels: Record<string, DifficultyId>;
  seenQuestionKeys: string[];
  lastQuestionKey: string | null;
  fire: number;
  mastery: Record<string, { correct: number; level: number }>;
  scoredQuestionKeys: string[];
  overallScore: { correct: number; attempted: number; attempts: number; points: number };
  subjectScores: Record<string, { correct: number; attempted: number; attempts: number; points: number }>;
  chapterScores: Record<string, { correct: number; attempted: number; attempts: number; points: number }>;
  modeScores: Record<string, { correct: number; attempted: number; attempts: number; points: number }>;
  milestones: PlayMilestone[];
  completedSets: CompletedSet[];
  rankId: RankId;
  rankSetPercents: number[];
  rankQualifyingSets: number;
  rankPracticeDays: string[];
  rankPassedTests: number;
  rankTestPending: boolean;
  questionSeed: number;
  readyQuestionIds: string[];
  readyPoolCursor: number;
  perfectReadyBoost: boolean;
}
