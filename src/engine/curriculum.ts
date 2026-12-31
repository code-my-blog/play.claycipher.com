import { ART } from '../assets/art';
import type { AgeTier, BoardTrack, BossProfile, ChapterNode, Grade, SubjectId } from '../types/game';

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

export const BOARD_LABELS: Record<BoardTrack, { name: string; detail: string }> = {
  combined: {
    name: 'All-India Mix',
    detail: 'Blends CBSE / AISSE, ICSE / ISC & Telangana State milestones',
  },
  cbse: {
    name: 'CBSE (NCERT / AISSE)',
    detail: 'Aligned to NCERT & CBSE Class 10 / 12 board patterns',
  },
  icse: {
    name: 'ICSE / ISC (CISCE)',
    detail: 'Aligned to CISCE analytical science, math & grammar depth',
  },
  telangana: {
    name: 'Telangana State',
    detail: 'Aligned to TS SCERT, TS SSC & TSBIE Intermediate tracks',
  },
};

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
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Addition, multiplication, place value in Indian ₹ & Lakhs',
  },
  {
    id: 'ch-j-fractions',
    title: 'Fraction & Shape Dock',
    planetName: 'Station 2',
    subject: 'math',
    grades: [3, 5],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Halves, quarters, perimeter, area & metric units',
  },
  {
    id: 'ch-j-evs',
    title: 'Living Planet',
    planetName: 'Station 3',
    subject: 'science',
    grades: [1, 5],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Plants, water cycle, solar system, human body & habitats',
  },
  {
    id: 'ch-j-words',
    title: 'Word Launchpad',
    planetName: 'Station 4',
    subject: 'english',
    grades: [1, 5],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Nouns, verbs, tenses, opposites & clean sentence building',
  },

  // Explorer (Classes 6-8)
  {
    id: 'ch-e-algebra',
    title: 'Algebra & Ratios',
    planetName: 'Orbit 1',
    subject: 'math',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Linear equations, percentages, profit & loss in ₹, geometry',
  },
  {
    id: 'ch-e-force',
    title: 'Force, Motion & Light',
    planetName: 'Orbit 2',
    subject: 'physics',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Net force, pressure, speed, reflection & electric circuits',
  },
  {
    id: 'ch-e-matter',
    title: 'Atoms, Acids & Changes',
    planetName: 'Orbit 3',
    subject: 'chemistry',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Elements, symbols, physical vs chemical changes, acids & bases',
  },
  {
    id: 'ch-e-cells',
    title: 'Cells & Life Systems',
    planetName: 'Orbit 4',
    subject: 'biology',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Cell organelles, photosynthesis, respiration & ecosystems',
  },
  {
    id: 'ch-e-grammar',
    title: 'Grammar & Voice',
    planetName: 'Orbit 5',
    subject: 'english',
    grades: [6, 8],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Active–passive voice, clauses, prepositions & idioms',
  },

  // Scholar (Classes 9-12)
  {
    id: 'ch-s-quadratics',
    title: 'Quadratics, AP & Calculus',
    planetName: 'Sector 1',
    subject: 'math',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Roots, arithmetic progressions, trigonometry & derivatives',
  },
  {
    id: 'ch-s-optics',
    title: 'Optics, Circuits & Kinematics',
    planetName: 'Sector 2',
    subject: 'physics',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Spherical mirrors, Ohm’s law, Newton’s laws & equations of motion',
  },
  {
    id: 'ch-s-reactions',
    title: 'Reactions, Bonding & Moles',
    planetName: 'Sector 3',
    subject: 'chemistry',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Balancing equations, periodic trends, valency, pH & stoichiometry',
  },
  {
    id: 'ch-s-genetics',
    title: 'Life Processes & Genetics',
    planetName: 'Sector 4',
    subject: 'biology',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Circulation, nephron, Mendelian heredity & cellular energetics',
  },
  {
    id: 'ch-s-rhetoric',
    title: 'Transformation & Precision',
    planetName: 'Sector 5',
    subject: 'english',
    grades: [9, 12],
    boards: ['cbse', 'icse', 'telangana'],
    summary: 'Direct–indirect speech, synthesis, modifiers & vocabulary',
  },
];

export function getChaptersFor(grade: Grade, board: BoardTrack): ChapterNode[] {
  return CHAPTER_MAP.filter((ch) => {
    const inGrade = grade >= ch.grades[0] && grade <= ch.grades[1];
    const inBoard = board === 'combined' || ch.boards.includes(board);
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
    taunt: 'Solve my forces and numbers and you can cross my Star Bridge!',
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
