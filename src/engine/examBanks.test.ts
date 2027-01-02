import { beforeEach, describe, expect, it } from 'vitest';
import {
  EXAM_BANK_IDS,
  boardsForExamBank,
  distinctExamPromptKey,
  examQuestionBodyKey,
  isLegacyExamPrompt,
} from './examBanks';
import { examBankPassesLocalCheck, examSharedBodyCount } from './examForge';
import { pickQuestionDeck } from './questionPicker';
import { resetSharedQuestionPoolForTests } from './sharedQuestionPool';
import { bindKidQuestionState, resetKidQuestionStateForTests } from './readyPool';
import { trackHasQuestions } from './curriculumSelection';
import type { CurriculumTrackId } from '../types/game';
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

describe('separate exam question banks', () => {
  beforeEach(() => {
    resetSharedQuestionPoolForTests();
    resetKidQuestionStateForTests();
  });

  it('keeps USA and UK not ready, and keeps school chips playable', () => {
    expect(trackHasQuestions('usa')).toBe(false);
    expect(trackHasQuestions('uk')).toBe(false);
    expect(trackHasQuestions('cbse')).toBe(true);
    expect(trackHasQuestions('icse')).toBe(true);
    expect(trackHasQuestions('telangana')).toBe(true);
  });

  it('marks an exam chip playable only after its bank passes the local check', () => {
    for (const track of PICKS) {
      expect(trackHasQuestions(track), track).toBe(examBankPassesLocalCheck(track as (typeof EXAM_BANK_IDS)[number]));
    }
  });

  it('treats renamed task wrappers around the same clue as one shared body', () => {
    expect(examQuestionBodyKey('Name the engineering result. What is the longest chord of a circle?')).toBe(
      examQuestionBodyKey('Fill the blank in this entrance statement: the longest chord of a circle is ___.')
    );
    expect(isLegacyExamPrompt('Name the engineering result. What is the identity for addition?')).toBe(true);
    expect(isLegacyExamPrompt('Solve or choose the best answer. What is the smallest prime number?')).toBe(true);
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

  it('does not serve class questions for an exam-only pick', () => {
    bindKidQuestionState({
      grade: 8,
      difficulty: 1,
      questionSeed: 19,
      curriculumMode: 'custom',
      curriculumTracks: ['eamcet'],
      board: 'combined',
      focusSubjects: ['math', 'physics', 'chemistry', 'biology', 'english'],
    });
    const eamcet = pickQuestionDeck(8, 'combined', {
      count: 6,
      curriculumMode: 'custom',
      curriculumTracks: ['eamcet'],
      hardUnseen: true,
    }).deck;
    expect(eamcet.some((question) => question.boards.includes('cbse'))).toBe(false);
    if (!examBankPassesLocalCheck('eamcet')) {
      expect(eamcet).toEqual([]);
      return;
    }
    expect(eamcet.length).toBe(6);
    expect(eamcet.every((question) => question.boards.includes('eamcet'))).toBe(true);
  });

  it('keeps JEE Main, JEE Advanced, and IIT on separate boards', () => {
    expect(boardsForExamBank('jee-main')).toEqual(['jee-main']);
    expect(boardsForExamBank('jee-advanced')).toEqual(['jee-advanced']);
    expect(boardsForExamBank('iit')).toEqual(['iit']);
  });

  it('requires passing banks to stay separate and above the distinct floor', () => {
    const passing = EXAM_BANK_IDS.filter((bank) => examBankPassesLocalCheck(bank));
    for (const bank of passing) {
      expect(trackHasQuestions(bank), bank).toBe(true);
    }
    for (let i = 0; i < passing.length; i += 1) {
      for (let j = i + 1; j < passing.length; j += 1) {
        expect(examSharedBodyCount(passing[i], passing[j]), `${passing[i]} vs ${passing[j]}`).toBe(0);
      }
    }
  });
});
