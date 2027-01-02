import { beforeEach, describe, expect, it } from 'vitest';
import { EXAM_BANK_IDS, EXAM_DISTINCT_FLOOR, boardsForExamBank, distinctExamPromptKey, examQuestionBodyKey, questionBelongsToExamBank } from './examBanks';
import { examCatalogFor } from './examCatalog';
import { examBankPassesLocalCheck, examSharedBodyCount } from './examForge';
import { examSubjectsForBank } from './examGenerators';
import { generatePoolQuestion } from './generators';
import { pickQuestionDeck } from './questionPicker';
import { questionContentKey } from './questionContent';
import { getSubjectsForGrade } from './curriculum';
import { mergeSharedQuestions, resetSharedQuestionPoolForTests } from './sharedQuestionPool';
import { bindKidQuestionState, resetKidQuestionStateForTests } from './readyPool';
import { hasRequiredQuestionTags } from './questionTags';
import { trackHasQuestions } from './curriculumSelection';
import type { CurriculumTrackId, Grade } from '../types/game';
import './questionBank';

const PICKS: CurriculumTrackId[] = [
  'eamcet',
  'jee-main',
  'jee-advanced',
  'iit',
  'neet',
  'sat',
  'act',
  'ap',
  'gcse',
  'a-level',
  'psle',
  'o-level',
  'gaokao',
  'japan-common-test',
];

function playExamSets(track: CurriculumTrackId, grade: Grade, sets: number) {
  resetSharedQuestionPoolForTests();
  resetKidQuestionStateForTests();
  const focusSubjects = getSubjectsForGrade(grade);
  bindKidQuestionState({
    grade,
    difficulty: 1,
    questionSeed: 19,
    curriculumMode: 'custom',
    curriculumTracks: [track],
    board: 'combined',
    focusSubjects,
  });
  let seen: string[] = [];
  const contents = new Set<string>();
  let repeats = 0;
  const deckQuestions = [];
  for (let set = 0; set < sets; set += 1) {
    const picked = pickQuestionDeck(grade, 'combined', {
      count: 5,
      seenKeys: seen,
      difficulty: 1,
      hardUnseen: true,
      focusSubjects,
      curriculumMode: 'custom',
      curriculumTracks: [track],
    });
    expect(picked.deck.length).toBe(5);
    for (const question of picked.deck) {
      const key = questionContentKey(question);
      if (contents.has(key)) repeats += 1;
      contents.add(key);
      deckQuestions.push(question);
    }
    seen = picked.seenKeys;
  }
  return { repeats, unique: contents.size, deckQuestions };
}

describe('separate exam question banks', () => {
  beforeEach(() => {
    resetSharedQuestionPoolForTests();
    resetKidQuestionStateForTests();
  });

  it('marks every requested exam as playable and keeps USA and UK not ready', () => {
    for (const track of PICKS) {
      expect(trackHasQuestions(track), track).toBe(true);
    }
    expect(trackHasQuestions('usa')).toBe(false);
    expect(trackHasQuestions('uk')).toBe(false);
  });

  it('keeps at least 1000 genuinely different questions in each exam bank', () => {
    for (const bank of EXAM_BANK_IDS) {
      const catalog = examCatalogFor(bank);
      const catalogKeys = new Set(catalog.map((item) => distinctExamPromptKey(item.prompt)));
      expect(catalogKeys.size, bank).toBeGreaterThanOrEqual(EXAM_DISTINCT_FLOOR);

      const subjects = examSubjectsForBank(bank);
      const generatedKeys = new Set<string>();
      const subjectIndex = new Map<string, number>();
      for (const item of catalog) {
        expect(subjects).toContain(item.subject);
        const nextIndex = subjectIndex.get(item.subject) ?? 0;
        subjectIndex.set(item.subject, nextIndex + 1);
        const conceptId =
          item.subject === 'math'
            ? 'algebra'
            : item.subject === 'physics'
              ? 'kinetic-energy'
              : item.subject === 'chemistry'
                ? 'periodic-table'
                : item.subject === 'biology'
                  ? 'cells'
                  : item.subject === 'english'
                    ? 'verbs'
                    : 'living-world';
        const question = generatePoolQuestion(
          { conceptId, subject: item.subject, grade: 11, difficulty: 1, track: bank },
          nextIndex
        );
        expect(question, `${bank} ${item.subject} ${nextIndex}`).not.toBeNull();
        expect(hasRequiredQuestionTags(question!)).toBe(true);
        expect(questionBelongsToExamBank(question!.boards, bank)).toBe(true);
        expect(question!.prompt.toLowerCase()).not.toMatch(/drill set has \d+ practice cards/);
        expect(question!.prompt).not.toMatch(/item \d+:/);
        generatedKeys.add(distinctExamPromptKey(question!.prompt));
      }
      expect(generatedKeys.size, bank).toBeGreaterThanOrEqual(EXAM_DISTINCT_FLOOR);
    }
  });

  it('keeps exam banks separate after dropping labels, elements, formulas, and numbers', () => {
    for (const bank of EXAM_BANK_IDS) {
      expect(examBankPassesLocalCheck(bank), bank).toBe(true);
      const bodies = new Set(examCatalogFor(bank).map((item) => examQuestionBodyKey(item.prompt)));
      expect(bodies.size, bank).toBeGreaterThanOrEqual(EXAM_DISTINCT_FLOOR);
    }
    for (let i = 0; i < EXAM_BANK_IDS.length; i += 1) {
      for (let j = i + 1; j < EXAM_BANK_IDS.length; j += 1) {
        const left = EXAM_BANK_IDS[i];
        const right = EXAM_BANK_IDS[j];
        expect(examSharedBodyCount(left, right), `${left} vs ${right}`).toBe(0);
      }
    }
  });

  it('treats the same sentence with only numbers swapped as one question', () => {
    expect(distinctExamPromptKey('EAMCET unit check 2: electric current is measured in which SI unit?')).toBe(
      distinctExamPromptKey('EAMCET unit check 9: electric current is measured in which SI unit?')
    );
    expect(distinctExamPromptKey('a coil records 5 turns and a current factor of 17. What product is logged?')).toBe(
      distinctExamPromptKey('a coil records 8 turns and a current factor of 21. What product is logged?')
    );
    expect(distinctExamPromptKey('Which element does carbon name?')).toBe(
      distinctExamPromptKey('Which element does oxygen name?')
    );
  });

  it('serves only the chosen exam and does not repeat unused wording', () => {
    for (const track of ['eamcet', 'jee-main', 'iit', 'neet', 'sat'] as CurriculumTrackId[]) {
      const result = playExamSets(track, 11, 8);
      expect(result.repeats, track).toBe(0);
      expect(result.unique, track).toBe(40);
      for (const question of result.deckQuestions) {
        expect(questionBelongsToExamBank(question.boards, track as (typeof EXAM_BANK_IDS)[number]), track).toBe(true);
        expect(question.boards.some((board) => board === 'cbse' || board === 'icse' || board === 'telangana')).toBe(false);
      }
    }
  });

  it('keeps JEE Main, JEE Advanced, and IIT on separate banks', () => {
    const main = playExamSets('jee-main', 12, 2);
    const advanced = playExamSets('jee-advanced', 12, 2);
    const iit = playExamSets('iit', 12, 2);
    expect(main.deckQuestions.every((question) => question.boards.includes('jee-main'))).toBe(true);
    expect(advanced.deckQuestions.every((question) => question.boards.includes('jee-advanced'))).toBe(true);
    expect(iit.deckQuestions.every((question) => question.boards.includes('iit'))).toBe(true);
    expect(main.deckQuestions.some((question) => question.boards.includes('jee-advanced') || question.boards.includes('jee'))).toBe(false);
    expect(advanced.deckQuestions.some((question) => question.boards.includes('jee-main') || question.boards.includes('iit'))).toBe(false);
    expect(iit.deckQuestions.some((question) => question.boards.includes('jee-main') || question.boards.includes('jee-advanced'))).toBe(false);
    expect(boardsForExamBank('jee-main')).toEqual(['jee-main']);
    expect(boardsForExamBank('jee-advanced')).toEqual(['jee-advanced']);
    expect(boardsForExamBank('iit')).toEqual(['iit']);
  });

  it('does not serve leftover placeholder drills from an earlier exam cache', () => {
    mergeSharedQuestions([
      {
        id: 'sq:algebra|math|8|1|eamcet:0',
        poolKey: 'algebra|math|8|1|eamcet',
        question: {
          id: 'sq:algebra|math|8|1|eamcet:0',
          prompt: 'EAMCET item 1110613: a square side length x satisfies x² = 81. Which positive value of x is correct?',
          formula: 'x^2 = 81',
          options: ['8', '9', '10', '81'],
          correctIndex: 1,
          explanation: 'drill',
          hint: 'drill',
          subject: 'math',
          difficulty: 1,
          grades: [1, 12],
          boards: ['eamcet'],
          conceptId: 'algebra',
        },
      },
    ]);
    bindKidQuestionState({
      grade: 8,
      difficulty: 1,
      questionSeed: 19,
      curriculumMode: 'custom',
      curriculumTracks: ['eamcet'],
      board: 'combined',
      readyQuestionIds: ['sq:algebra|math|8|1|eamcet:0'],
      focusSubjects: ['math'],
    });
    const deck = pickQuestionDeck(8, 'combined', {
      count: 6,
      curriculumMode: 'custom',
      curriculumTracks: ['eamcet'],
      hardUnseen: true,
    }).deck;
    expect(deck.length).toBe(6);
    expect(deck.some((question) => /item \d{5,}:/.test(question.prompt))).toBe(false);
    expect(deck.every((question) => question.boards.includes('eamcet'))).toBe(true);
  });

  it('does not serve class questions for an exam-only pick', () => {
    const eamcet = pickQuestionDeck(8, 'combined', {
      count: 6,
      curriculumMode: 'custom',
      curriculumTracks: ['eamcet'],
      hardUnseen: true,
    }).deck;
    expect(eamcet.length).toBe(6);
    expect(eamcet.every((question) => question.boards.includes('eamcet'))).toBe(true);
    expect(eamcet.some((question) => question.boards.includes('cbse'))).toBe(false);
  });
});
