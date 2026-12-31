import { beforeEach, describe, expect, it } from 'vitest';
import { generatePoolQuestion } from './generators';
import { labsForGrade } from './labBank';
import { pickQuestionDeck } from './questionPicker';
import { labContentKey, questionContentKey } from './questionContent';
import { conceptsForPool } from './questionPools';
import { getSubjectsForGrade } from './curriculum';
import { resetSharedQuestionPoolForTests } from './sharedQuestionPool';
import { bindKidQuestionState, resetKidQuestionStateForTests } from './readyPool';
import { hasRequiredQuestionTags } from './questionTags';
import { mergeSharedQuestions } from './sharedQuestionPool';
import { poolKeyFor, sharedQuestionId } from './questionPools';
import { stampQuestionTags } from './questionTags';
import type { Grade } from '../types/game';
import './questionBank';

function playSets(grade: Grade, sets: number) {
  resetSharedQuestionPoolForTests();
  resetKidQuestionStateForTests();
  const focusSubjects = getSubjectsForGrade(grade);
  bindKidQuestionState({
    grade,
    difficulty: 1,
    questionSeed: 17,
    curriculumMode: 'all-india',
    curriculumTracks: ['cbse', 'icse', 'telangana'],
    board: 'combined',
    focusSubjects,
  });
  let seen: string[] = [];
  const contents = new Set<string>();
  let repeats = 0;
  let gradeMismatch = 0;
  let difficultyMismatch = 0;
  let untagged = 0;
  for (let set = 0; set < sets; set += 1) {
    const picked = pickQuestionDeck(grade, 'combined', {
      count: 5,
      seenKeys: seen,
      difficulty: 1,
      hardUnseen: true,
      focusSubjects,
    });
    expect(picked.deck.length).toBe(5);
    for (const question of picked.deck) {
      const key = questionContentKey(question);
      if (contents.has(key)) repeats += 1;
      contents.add(key);
      if (!(grade >= question.grades[0] && grade <= question.grades[1])) gradeMismatch += 1;
      if (question.difficulty !== 1) difficultyMismatch += 1;
      if (!hasRequiredQuestionTags(question)) untagged += 1;
    }
    seen = picked.seenKeys;
  }
  return { repeats, gradeMismatch, difficultyMismatch, untagged, unique: contents.size };
}

describe('question bank no-repeat and tags', () => {
  beforeEach(() => {
    resetSharedQuestionPoolForTests();
    resetKidQuestionStateForTests();
  });

  it('does not repeat Class 2 or Class 6 question wording across many easy sets', () => {
    const class2 = playSets(2, 16);
    const class6 = playSets(6, 16);
    expect(class2.repeats).toBe(0);
    expect(class6.repeats).toBe(0);
    expect(class2.gradeMismatch).toBe(0);
    expect(class6.gradeMismatch).toBe(0);
    expect(class2.difficultyMismatch).toBe(0);
    expect(class6.difficultyMismatch).toBe(0);
    expect(class2.untagged).toBe(0);
    expect(class6.untagged).toBe(0);
  });

  it('keeps at least 1000 unique generated prompts in Class 2 and Class 6 pools', () => {
    for (const grade of [2, 6] as Grade[]) {
      for (const subject of getSubjectsForGrade(grade)) {
        for (const conceptId of conceptsForPool(subject, grade)) {
          for (const difficulty of [1, 2, 3] as const) {
            const prompts = new Set<string>();
            for (let index = 0; index < 1600; index += 1) {
              const question = generatePoolQuestion(
                { conceptId, subject, grade, difficulty, track: 'cbse' },
                index
              );
              expect(question).not.toBeNull();
              prompts.add(questionContentKey(question!));
            }
            expect(prompts.size, `${grade} ${subject} ${conceptId} d${difficulty}`).toBeGreaterThanOrEqual(1000);
          }
        }
      }
    }
  });

  it('offers more than the old fixed lab list for Class 2 and Class 6', () => {
    expect(labsForGrade(2).length).toBeGreaterThan(10);
    expect(labsForGrade(6).length).toBeGreaterThan(10);
    const ids = labsForGrade(6).map((lab) => lab.id);
    expect(new Set(ids).size).toBe(ids.length);
    const keys = labsForGrade(2).map((lab) => labContentKey(lab));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('keeps Orbit Sprint, Star Bridge, Revise, and Exam Prep from repeating Class 2 and Class 6 wording', () => {
    for (const grade of [2, 6] as Grade[]) {
      const focusSubjects = getSubjectsForGrade(grade);
      bindKidQuestionState({
        grade,
        difficulty: 1,
        questionSeed: 23,
        curriculumMode: 'all-india',
        curriculumTracks: ['cbse', 'icse', 'telangana'],
        board: 'combined',
        focusSubjects,
      });
      const modes = [
        { name: 'sprint', options: { count: 5, focusSubjects } },
        { name: 'bridge', options: { count: 5, focusSubjects } },
        { name: 'revise', options: { count: 5, subject: focusSubjects[0], conceptId: conceptsForPool(focusSubjects[0], grade)[0] } },
        { name: 'exam', options: { count: 8, focusSubjects } },
      ] as const;
      for (const mode of modes) {
        let seen: string[] = [];
        const contents = new Set<string>();
        for (let set = 0; set < 6; set += 1) {
          const picked = pickQuestionDeck(grade, 'combined', {
            ...mode.options,
            seenKeys: seen,
            difficulty: 1,
            hardUnseen: true,
          });
          expect(picked.deck.length, `${grade} ${mode.name}`).toBeGreaterThan(0);
          for (const question of picked.deck) {
            const key = questionContentKey(question);
            expect(contents.has(key), `${grade} ${mode.name} repeated`).toBe(false);
            contents.add(key);
            expect(grade >= question.grades[0] && grade <= question.grades[1]).toBe(true);
            expect(question.difficulty).toBe(1);
            expect(hasRequiredQuestionTags(question)).toBe(true);
          }
          seen = picked.seenKeys;
        }
      }
    }
  });

  it('serves a stored shared-pool question before generating a new one', () => {
    const query = {
      conceptId: 'living-world',
      subject: 'science' as const,
      grade: 2 as Grade,
      difficulty: 1 as const,
      track: 'cbse' as const,
    };
    const stored = stampQuestionTags({
      ...generatePoolQuestion(query, 7)!,
      id: sharedQuestionId(query, 7),
    });
    mergeSharedQuestions([{ id: stored.id, poolKey: poolKeyFor(query), question: stored }]);
    bindKidQuestionState({
      grade: 2,
      difficulty: 1,
      questionSeed: 3,
      curriculumMode: 'custom',
      curriculumTracks: ['cbse'],
      board: 'cbse',
      focusSubjects: ['science'],
    });
    const picked = pickQuestionDeck(2, 'cbse', {
      subject: 'science',
      count: 1,
      difficulty: 1,
      hardUnseen: true,
      curriculumMode: 'custom',
      curriculumTracks: ['cbse'],
    });
    expect(picked.deck[0]?.id).toBe(stored.id);
    expect(questionContentKey(picked.deck[0])).toBe(questionContentKey(stored));
  });
});
