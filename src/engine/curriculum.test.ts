import { describe, expect, it } from 'vitest';
import { getAgeTier, getChaptersFor, getSubjectsForGrade } from './curriculum';
import { generateProceduralQuestion } from './generators';
import { buildQuestionDeck, LAB_PUZZLES } from './questionBank';
import { createDefaultProgress, recordAnswer } from './storage';
import type { Grade } from '../types/game';

describe('AstroBubby Indian Multi-Board Curriculum Engine', () => {
  const allGrades: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  it('maps every grade 1–12 to a valid age tier and subjects', () => {
    for (const g of allGrades) {
      const tier = getAgeTier(g);
      expect(['junior', 'explorer', 'scholar']).toContain(tier);
      const subjects = getSubjectsForGrade(g);
      expect(subjects.length).toBeGreaterThanOrEqual(3);
      expect(subjects).toContain('math');
      expect(subjects).toContain('english');
    }
  });

  it('provides chapters and non-empty question decks for every grade 1–12 across all boards', () => {
    for (const g of allGrades) {
      const chapters = getChaptersFor(g, 'combined');
      expect(chapters.length).toBeGreaterThanOrEqual(3);

      const deck = buildQuestionDeck(g, 'telangana', { count: 5 });
      expect(deck.length).toBe(5);
      for (const q of deck) {
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.explanation.length).toBeGreaterThan(3);
      }
    }
  });

  it('generates valid procedural math questions for all 12 classes', () => {
    for (const g of allGrades) {
      const q = generateProceduralQuestion(g, 'math', g);
      expect(q).not.toBeNull();
      expect(q?.options.length).toBe(4);
      expect(q?.correctIndex).toBeGreaterThanOrEqual(0);
    }
  });

  it('verifies every chemical equation lab puzzle balances atom counts with its solution', () => {
    const chemLabs = LAB_PUZZLES.filter((l) => l.kind === 'chem-balance');
    expect(chemLabs.length).toBeGreaterThanOrEqual(3);

    for (const lab of chemLabs) {
      const left: Record<string, number> = {};
      const right: Record<string, number> = {};
      lab.terms.forEach((term, idx) => {
        const coeff = lab.solution[idx];
        const target = term.side === 'L' ? left : right;
        for (const [el, cnt] of Object.entries(term.atoms)) {
          target[el] = (target[el] || 0) + cnt * coeff;
        }
      });
      expect(left).toEqual(right);
    }
  });

  it('tracks XP, stars, streaks, and per-subject accuracy without paywalls', () => {
    let state = createDefaultProgress();
    state = recordAnswer(state, 'math', true);
    state = recordAnswer(state, 'math', true);
    expect(state.stars).toBe(2);
    expect(state.streak).toBe(2);
    expect(state.xp).toBeGreaterThan(40);
    expect(state.subjectStats.math).toEqual({ answered: 2, correct: 2 });

    state = recordAnswer(state, 'math', false);
    expect(state.streak).toBe(0);
    expect(state.bestStreak).toBe(2);
  });
});
