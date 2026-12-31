import { ART } from '../assets/art';
import type { AgeTier, BoardTrack, BossProfile, ChapterNode, CurriculumTrackId, Grade, SubjectId } from '../types/game';
import {
  CURRICULUM_TRACK_IDS as SELECTION_TRACK_IDS,
  EXAM_TRACK_IDS as SELECTION_EXAM_TRACKS,
  INDIAN_SCHOOL_TRACKS,
  MIX_ALL_TRACKS,
  SCHOOL_TRACK_IDS,
  notReadyTracks,
  playableTracks,
  trackHasQuestions,
  uniqueTracks,
} from './curriculumSelection';

export function getAgeTier(grade: Grade): AgeTier {
  if (grade <= 5) return 'junior';
  if (grade <= 8) return 'explorer';
  return 'scholar';
}

export function getSubjectsForGrade(grade: Grade): SubjectId[] {
  if (grade <= 5) {
    return ['math', 'science', 'english'];
  }
  return ['math', 'physics', 'chemistry', 'biology', 'english'];
}

export const SUBJECT_META: Record<
  SubjectId,
  { label: string; shortLabel: string; realmName: string; colorToken: string }
> = {
  math: { label: 'Math', shortLabel: 'Math', realmName: 'Number Orbit', colorToken: 'var(--c-blue)' },
  science: { label: 'Science & EVS', shortLabel: 'Science', realmName: 'Discovery Deck', colorToken: 'var(--c-green)' },
  physics: { label: 'Physics', shortLabel: 'Physics', realmName: 'Motion & Light', colorToken: 'var(--c-cyan)' },
  chemistry: { label: 'Chemistry', shortLabel: 'Chem', realmName: 'Reaction Lab', colorToken: 'var(--c-amber)' },
  biology: { label: 'Biology', shortLabel: 'Bio', realmName: 'Bio Dome', colorToken: 'var(--c-green)' },
  english: { label: 'English', shortLabel: 'English', realmName: 'Word Forge', colorToken: 'var(--c-coral)' },
};

export const CURRICULUM_TRACK_IDS: CurriculumTrackId[] = [...SELECTION_TRACK_IDS];
export const EXAM_TRACK_IDS: CurriculumTrackId[] = [...SELECTION_EXAM_TRACKS];
export type { CurriculumTrackId };

export const INDIAN_CURRICULUM_TRACKS: CurriculumTrackId[] = [...INDIAN_SCHOOL_TRACKS];
export const ALL_CURRICULUM_TRACKS: CurriculumTrackId[] = [...MIX_ALL_TRACKS];
export const CHAPTER_TRACKS: CurriculumTrackId[] = [...SCHOOL_TRACK_IDS, ...SELECTION_EXAM_TRACKS];

export type CurriculumCountryId = 'india' | 'usa' | 'uk' | 'japan' | 'china' | 'singapore';

export const CURRICULUM_COUNTRIES: {
  id: CurriculumCountryId;
  name: string;
  tracks: CurriculumTrackId[];
}[] = [
  { id: 'india', name: 'India', tracks: [...INDIAN_SCHOOL_TRACKS] },
  { id: 'usa', name: 'USA', tracks: ['usa'] },
  { id: 'uk', name: 'UK', tracks: ['uk'] },
  { id: 'japan', name: 'Japan', tracks: ['japan'] },
  { id: 'china', name: 'China', tracks: ['china'] },
  { id: 'singapore', name: 'Singapore', tracks: ['singapore'] },
];

export const TRACK_LABELS: Record<CurriculumTrackId, { name: string; detail: string }> = {
  cbse: {
    name: 'CBSE',
    detail: "I'll follow CBSE chapters with you, including Class 10 and 12.",
  },
  icse: {
    name: 'ICSE / ISC',
    detail: "I'll follow ICSE / ISC chapters, with extra science, math, and grammar depth.",
  },
  telangana: {
    name: 'Telangana State',
    detail: "I'll follow Telangana State chapters, including school and intermediate years.",
  },
  usa: {
    name: 'USA',
    detail: "I'll follow USA class chapters with you.",
  },
  uk: {
    name: 'UK',
    detail: "I'll follow UK class chapters with you.",
  },
  japan: {
    name: 'Japan',
    detail: "I'll follow Japan class chapters with you.",
  },
  china: {
    name: 'China',
    detail: "I'll follow China class chapters with you.",
  },
  singapore: {
    name: 'Singapore',
    detail: "I'll follow Singapore class chapters with you.",
  },
  eamcet: {
    name: 'EAMCET',
    detail: "I'll use EAMCET practice with you.",
  },
  jee: {
    name: 'JEE',
    detail: "I'll use JEE practice with you.",
  },
  iit: {
    name: 'IIT',
    detail: "I'll use IIT practice with you.",
  },
  'jee-main': {
    name: 'JEE Main',
    detail: "I'll use JEE practice with you. JEE Main and JEE Advanced share the JEE bank.",
  },
  'jee-advanced': {
    name: 'JEE Advanced',
    detail: "I'll use JEE practice with you. JEE Main and JEE Advanced share the JEE bank.",
  },
  neet: {
    name: 'NEET',
    detail: "I'll use NEET practice with you.",
  },
  sat: {
    name: 'SAT',
    detail: "I'll use SAT practice with you.",
  },
  act: {
    name: 'ACT',
    detail: "I'll use ACT practice with you.",
  },
  ap: {
    name: 'AP',
    detail: "I'll use AP practice with you.",
  },
  gcse: {
    name: 'GCSE',
    detail: "I'll use GCSE practice with you.",
  },
  'a-level': {
    name: 'A-level',
    detail: "I'll use A-level practice with you.",
  },
  psle: {
    name: 'PSLE',
    detail: "I'll use PSLE practice with you.",
  },
  'o-level': {
    name: 'O-level',
    detail: "I'll use O-level practice with you.",
  },
  gaokao: {
    name: 'Gaokao',
    detail: "I'll use Gaokao practice with you.",
  },
  'japan-common-test': {
    name: 'Common Test',
    detail: "I'll use Common Test for University Admissions practice with you.",
  },
};

export const EXAM_GROUPS: { country: string; tracks: CurriculumTrackId[] }[] = [
  { country: 'India', tracks: ['eamcet', 'jee', 'iit', 'jee-main', 'jee-advanced', 'neet'] },
  { country: 'USA', tracks: ['sat', 'act', 'ap'] },
  { country: 'UK', tracks: ['gcse', 'a-level'] },
  { country: 'Singapore', tracks: ['psle', 'o-level'] },
  { country: 'China', tracks: ['gaokao'] },
  { country: 'Japan', tracks: ['japan-common-test'] },
];

export const BOARD_LABELS: Record<BoardTrack, { name: string; detail: string }> = {
  combined: {
    name: 'All-India Mix',
    detail: "I'll mix CBSE, ICSE / ISC, and Telangana State chapters for you.",
  },
  cbse: TRACK_LABELS.cbse,
  icse: TRACK_LABELS.icse,
  telangana: TRACK_LABELS.telangana,
};

export const MIX_LABELS = {
  allIndia: {
    name: 'All-India Mix',
    detail: "I'll mix CBSE, ICSE / ISC, and Telangana State chapters for you.",
  },
  mixAll: {
    name: 'Mix all',
    detail: "I'll mix India, USA, UK, Japan, China, and Singapore for you.",
  },
} as const;

export type CurriculumProgress = {
  board: BoardTrack;
  curriculumTracks?: CurriculumTrackId[];
};

export function isCurriculumTrackId(value: unknown): value is CurriculumTrackId {
  return typeof value === 'string' && (CURRICULUM_TRACK_IDS as readonly string[]).includes(value);
}

export function uniqueCurriculumTracks(values: readonly unknown[] | null | undefined): CurriculumTrackId[] {
  return uniqueTracks(values);
}

export { notReadyTracks, playableTracks, trackHasQuestions };

export function countryIsSelected(countryId: CurriculumCountryId, tracks: readonly CurriculumTrackId[]): boolean {
  const country = CURRICULUM_COUNTRIES.find((item) => item.id === countryId);
  return Boolean(country?.tracks.some((track) => tracks.includes(track)));
}

export function toggleCountryTracks(
  countryId: CurriculumCountryId,
  tracks: readonly CurriculumTrackId[]
): CurriculumTrackId[] {
  const country = CURRICULUM_COUNTRIES.find((item) => item.id === countryId);
  if (!country) return uniqueCurriculumTracks(tracks);
  const selected = countryIsSelected(countryId, tracks);
  if (selected) {
    const next = tracks.filter((track) => !country.tracks.includes(track));
    return next.length > 0 ? uniqueCurriculumTracks(next) : uniqueCurriculumTracks(tracks);
  }
  return uniqueCurriculumTracks([...tracks, ...country.tracks]);
}

export function tracksFromLegacyBoard(board: BoardTrack): CurriculumTrackId[] {
  if (board === 'cbse' || board === 'icse' || board === 'telangana') return [board];
  return [...INDIAN_CURRICULUM_TRACKS];
}

export function tracksFromProgress(progress: CurriculumProgress): CurriculumTrackId[] {
  const saved = uniqueCurriculumTracks(progress.curriculumTracks);
  return saved.length > 0 ? saved : tracksFromLegacyBoard(progress.board);
}

export function sameCurriculumTracks(left: readonly CurriculumTrackId[], right: readonly CurriculumTrackId[]): boolean {
  return left.length === right.length && left.every((track) => right.includes(track));
}

export function isAllIndiaMix(tracks: readonly CurriculumTrackId[]): boolean {
  return sameCurriculumTracks(tracks, INDIAN_CURRICULUM_TRACKS);
}

export function isMixAllTracks(tracks: readonly CurriculumTrackId[]): boolean {
  return sameCurriculumTracks(tracks, ALL_CURRICULUM_TRACKS);
}

export function legacyBoardFromTracks(tracks: readonly CurriculumTrackId[]): BoardTrack {
  if (tracks.length === 1 && (tracks[0] === 'cbse' || tracks[0] === 'icse' || tracks[0] === 'telangana')) {
    return tracks[0];
  }
  return 'combined';
}

export function curriculumSelectionPatch(tracks: readonly CurriculumTrackId[]): {
  board: BoardTrack;
  curriculumMode: 'all-india' | 'mix-all' | 'custom';
  curriculumTracks: CurriculumTrackId[];
} {
  const curriculumTracks = uniqueCurriculumTracks(tracks);
  const safeTracks = curriculumTracks.length > 0 ? curriculumTracks : [...INDIAN_CURRICULUM_TRACKS];
  const curriculumMode = isMixAllTracks(safeTracks) ? 'mix-all' : isAllIndiaMix(safeTracks) ? 'all-india' : 'custom';
  return {
    board: legacyBoardFromTracks(safeTracks),
    curriculumMode,
    curriculumTracks: safeTracks,
  };
}

/**
 * Canonical Concept & Chapter Map aggregated across CBSE (NCERT/AISSE/AISSCE),
 * CISCE (ICSE/ISC), and Telangana State (TS SCERT/TS SSC/TSBIE).
 */
export const CHAPTER_MAP: ChapterNode[] = [
  // Junior (Classes 1-5)
  {
    id: 'ch-j-numbers',
    title: 'Number Rockets',
    planetName: 'Station 1',
    subject: 'math',
    grades: [1, 5],
    boards: CHAPTER_TRACKS,
    summary: "We'll practice addition, multiplication, place value, Indian ₹, and lakhs.",
  },
  {
    id: 'ch-j-fractions',
    title: 'Fraction & Shape Dock',
    planetName: 'Station 2',
    subject: 'math',
    grades: [3, 5],
    boards: CHAPTER_TRACKS,
    summary: "We'll work with halves, quarters, perimeter, area, and metric units.",
  },
  {
    id: 'ch-j-evs',
    title: 'Living Planet',
    planetName: 'Station 3',
    subject: 'science',
    grades: [1, 5],
    boards: CHAPTER_TRACKS,
    summary: "We'll explore plants, the water cycle, the solar system, the human body, and habitats.",
  },
  {
    id: 'ch-j-words',
    title: 'Word Launchpad',
    planetName: 'Station 4',
    subject: 'english',
    grades: [1, 5],
    boards: CHAPTER_TRACKS,
    summary: "We'll practice nouns, verbs, tenses, opposites, and clean sentences.",
  },

  // Explorer (Classes 6-8)
  {
    id: 'ch-e-algebra',
    title: 'Algebra & Ratios',
    planetName: 'Orbit 1',
    subject: 'math',
    grades: [6, 8],
    boards: CHAPTER_TRACKS,
    summary: "We'll solve linear equations, percentages, profit and loss in ₹, and geometry.",
  },
  {
    id: 'ch-e-force',
    title: 'Force, Motion & Light',
    planetName: 'Orbit 2',
    subject: 'physics',
    grades: [6, 8],
    boards: CHAPTER_TRACKS,
    summary: "We'll look at net force, pressure, speed, reflection, and electric circuits.",
  },
  {
    id: 'ch-e-matter',
    title: 'Atoms, Acids & Changes',
    planetName: 'Orbit 3',
    subject: 'chemistry',
    grades: [6, 8],
    boards: CHAPTER_TRACKS,
    summary: "We'll learn elements, symbols, physical and chemical changes, acids, and bases.",
  },
  {
    id: 'ch-e-cells',
    title: 'Cells & Life Systems',
    planetName: 'Orbit 4',
    subject: 'biology',
    grades: [6, 8],
    boards: CHAPTER_TRACKS,
    summary: "We'll study cell organelles, photosynthesis, respiration, and ecosystems.",
  },
  {
    id: 'ch-e-grammar',
    title: 'Grammar & Voice',
    planetName: 'Orbit 5',
    subject: 'english',
    grades: [6, 8],
    boards: CHAPTER_TRACKS,
    summary: "We'll practice active and passive voice, clauses, prepositions, and idioms.",
  },

  // Scholar (Classes 9-12)
  {
    id: 'ch-s-quadratics',
    title: 'Quadratics, AP & Calculus',
    planetName: 'Sector 1',
    subject: 'math',
    grades: [9, 12],
    boards: CHAPTER_TRACKS,
    summary: "We'll work with roots, arithmetic progressions, trigonometry, and derivatives.",
  },
  {
    id: 'ch-s-optics',
    title: 'Optics, Circuits & Kinematics',
    planetName: 'Sector 2',
    subject: 'physics',
    grades: [9, 12],
    boards: CHAPTER_TRACKS,
    summary: "We'll study spherical mirrors, Ohm's law, Newton's laws, and equations of motion.",
  },
  {
    id: 'ch-s-reactions',
    title: 'Reactions, Bonding & Moles',
    planetName: 'Sector 3',
    subject: 'chemistry',
    grades: [9, 12],
    boards: CHAPTER_TRACKS,
    summary: "We'll balance equations and look at periodic trends, valency, pH, and stoichiometry.",
  },
  {
    id: 'ch-s-genetics',
    title: 'Life Processes & Genetics',
    planetName: 'Sector 4',
    subject: 'biology',
    grades: [9, 12],
    boards: CHAPTER_TRACKS,
    summary: "We'll study circulation, the nephron, Mendelian heredity, and cellular energetics.",
  },
  {
    id: 'ch-s-rhetoric',
    title: 'Transformation & Precision',
    planetName: 'Sector 5',
    subject: 'english',
    grades: [9, 12],
    boards: CHAPTER_TRACKS,
    summary: "We'll practice direct and indirect speech, synthesis, modifiers, and vocabulary.",
  },
];

export function getChaptersFor(
  grade: Grade,
  board: BoardTrack,
  curriculumTracks?: readonly string[]
): ChapterNode[] {
  const selected = uniqueCurriculumTracks(curriculumTracks);
  const tracks = selected.length > 0 ? selected : tracksFromLegacyBoard(board);
  return CHAPTER_MAP.filter((ch) => {
    const inGrade = grade >= ch.grades[0] && grade <= ch.grades[1];
    const inBoard = tracks.some((track) => (ch.boards as readonly string[]).includes(track));
    return inGrade && inBoard;
  });
}

export const BOSS_ROSTER: BossProfile[] = [
  {
    id: 'boss-rock-guardian',
    name: 'Rock & Gear Guardian',
    sector: 'Lunar Observatory Bridge',
    sprite: ART.bossGuardian,
    maxHp: 90,
    taunt: 'Solve my forces and numbers, and you can cross my Star Bridge!',
    victoryLine: 'You beat my gears. You cleared my Observatory Bridge!',
    subjects: ['math', 'physics', 'science'],
  },
  {
    id: 'boss-prism-sentinel',
    name: 'Prism Sentinel',
    sector: 'Spectrum Core Deck',
    sprite: ART.bossPrism,
    maxHp: 120,
    taunt: 'Hit my reactions, optics, and words, and you can break my crystal shield!',
    victoryLine: 'You lined up my prism. You earned my Spectrum Star!',
    subjects: ['chemistry', 'physics', 'biology', 'english', 'science'],
  },
];
