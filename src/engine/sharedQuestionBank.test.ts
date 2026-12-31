import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_INDIA_TRACKS,
  MIX_ALL_TRACKS,
  resolveCurriculumSelection,
} from './curriculumSelection';
import { generatePoolQuestion, generateProceduralQuestion } from './generators';
import { pickQuestionDeck, resolvePickTracks } from './questionPicker';
import { FAR_ALONG_READY_SIZE, PERFECT_READY_SIZE, STARTER_READY_SIZE, poolKeyFor } from './questionPools';
import { buildQuestionDeck } from './questionBank';
import { prepareReadyPool, resetKidQuestionStateForTests } from './readyPool';
import {
  ensureSharedQuestion,
  resetSharedQuestionPoolForTests,
  sharedPoolGeneratedCount,
  sharedPoolSize,
  takeUnseenFromPool,
} from './sharedQuestionPool';
import { createDefaultProgress, loadProgress, updateCurriculumSelection } from './storage';

const memory = new Map<string, string>();

function installWindowStorage(): void {
  const localStorage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, String(value));
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
  };
  vi.stubGlobal('window', { localStorage });
}

describe('shared generated question bank and mixed curriculum tracks', () => {
  beforeEach(() => {
    memory.clear();
    installWindowStorage();
    resetSharedQuestionPoolForTests();
    resetKidQuestionStateForTests();
  });

  afterEach(() => {
    resetSharedQuestionPoolForTests();
    resetKidQuestionStateForTests();
    vi.unstubAllGlobals();
  });

  it('keys track-specific generated questions by concept, subject, class, difficulty, and track', () => {
    const query = {
      conceptId: 'number-sense',
      subject: 'math' as const,
      grade: 4 as const,
      difficulty: 1 as const,
      track: 'japan' as const,
    };
    expect(poolKeyFor(query)).toBe('number-sense|math|4|1|japan');
    const first = ensureSharedQuestion(query, 0);
    const again = ensureSharedQuestion(query, 0);
    expect(first?.id).toBe('sq:number-sense|math|4|1|japan:0');
    expect(again?.id).toBe(first?.id);
    expect(sharedPoolGeneratedCount()).toBe(1);
    expect(sharedPoolSize(poolKeyFor(query))).toBe(1);
  });

  it('reuses a generated question for a second kid and still serves that kid an unseen item', () => {
    const query = {
      conceptId: 'algebra',
      subject: 'math' as const,
      grade: 8 as const,
      difficulty: 2 as const,
      track: 'cbse' as const,
    };
    const kidA = takeUnseenFromPool(query, [], 11, 0);
    expect(kidA).not.toBeNull();
    const generatedAfterA = sharedPoolGeneratedCount();
    const kidBSame = takeUnseenFromPool(query, [], 11, 0);
    expect(kidBSame?.id).toBe(kidA?.id);
    expect(sharedPoolGeneratedCount()).toBe(generatedAfterA);

    const kidBUnseen = takeUnseenFromPool(query, [kidA!.id], 11, 0);
    expect(kidBUnseen).not.toBeNull();
    expect(kidBUnseen?.id).not.toBe(kidA?.id);
  });

  it('prepares a starter ready pool, a larger far-along pool, and a perfect-set pool', () => {
    const starter = prepareReadyPool({ ...createDefaultProgress(), questionSeed: 21 });
    expect(starter.readyQuestionIds).toHaveLength(STARTER_READY_SIZE);

    const farAlong = prepareReadyPool({
      ...createDefaultProgress(),
      questionSeed: 21,
      totalAnswered: 24,
      rankId: 'comet',
    });
    expect(farAlong.readyQuestionIds).toHaveLength(FAR_ALONG_READY_SIZE);

    const perfect = prepareReadyPool({
      ...createDefaultProgress(),
      questionSeed: 21,
      perfectReadyBoost: true,
    });
    expect(perfect.readyQuestionIds).toHaveLength(PERFECT_READY_SIZE);
  });

  it('keeps guest generation working when DATABASE_URL is unset', () => {
    const databaseUrl = (globalThis as { process?: { env?: { DATABASE_URL?: string } } }).process?.env?.DATABASE_URL;
    expect(databaseUrl).toBeUndefined();
    const question = generateProceduralQuestion(5, 'math', 3, 1, undefined, undefined, [], 7, 'telangana');
    expect(question).not.toBeNull();
    expect(question?.boards).toEqual(['cbse', 'icse', 'telangana']);
  });

  it('draws Japan questions with yen and official elementary arithmetic ideas', () => {
    const japan = generatePoolQuestion(
      { conceptId: 'number-sense', subject: 'math', grade: 6, difficulty: 1, track: 'japan' },
      1
    );
    expect(japan).not.toBeNull();
    const blob = `${japan?.prompt} ${japan?.options.join(' ')} ${japan?.explanation}`;
    expect(blob.includes('₹') || blob.toLowerCase().includes('lakh')).toBe(false);

    const moneyish = generatePoolQuestion(
      { conceptId: 'number-sense', subject: 'math', grade: 4, difficulty: 1, track: 'cbse' },
      0
    );
    expect(`${moneyish?.prompt} ${moneyish?.options.join(' ')}`).toContain('₹');
  });

  it('serves only selected tracks and never Indian curated rupee items on a Japan-only deck', () => {
    const deck = pickQuestionDeck(4, 'combined', {
      count: 6,
      curriculumMode: 'custom',
      curriculumTracks: ['japan'],
      hardUnseen: true,
    }).deck;
    expect(deck.length).toBe(6);
    expect(deck.every((question) => question.boards.every((board) => board === 'japan'))).toBe(true);
    expect(deck.some((question) => `${question.prompt} ${question.options.join(' ')}`.includes('₹'))).toBe(false);
  });

  it('mixes All-India tracks, mix-all, and a custom multi-select', () => {
    const allIndia = resolveCurriculumSelection({ board: 'combined' });
    expect(allIndia.mode).toBe('all-india');
    expect(allIndia.tracks).toEqual(ALL_INDIA_TRACKS);

    const mixAll = resolveCurriculumSelection({ curriculumMode: 'mix-all' });
    expect(mixAll.tracks).toEqual(MIX_ALL_TRACKS);
    expect(resolvePickTracks('combined', { curriculumMode: 'mix-all' })).toEqual(MIX_ALL_TRACKS);
    const mixDeck = pickQuestionDeck(8, 'combined', {
      count: 6,
      curriculumMode: 'mix-all',
      hardUnseen: true,
    }).deck;
    const mixTracks = new Set(mixDeck.flatMap((question) => question.boards));
    expect(mixTracks.has('japan')).toBe(true);
    expect(mixTracks.has('china')).toBe(true);
    expect(mixTracks.has('singapore')).toBe(true);
    expect(mixDeck.every((question) => question.boards.some((track) => MIX_ALL_TRACKS.includes(track)))).toBe(true);

    const custom = pickQuestionDeck(8, 'combined', {
      count: 8,
      curriculumMode: 'custom',
      curriculumTracks: ['cbse', 'japan', 'singapore'],
      hardUnseen: true,
    }).deck;
    expect(
      custom.every((question) => question.boards.some((track) => track === 'cbse' || track === 'japan' || track === 'singapore'))
    ).toBe(true);
    expect(custom.some((question) => question.boards.includes('china'))).toBe(false);
  });

  it('loads old combined saves as All-India Mix and old single boards as that one track', () => {
    window.localStorage.setItem(
      'astrobubby_player_v1',
      JSON.stringify({ ...createDefaultProgress(), board: 'combined', curriculumMode: undefined, curriculumTracks: undefined })
    );
    const combined = loadProgress();
    expect(combined.curriculumMode).toBe('all-india');
    expect(combined.curriculumTracks).toEqual(ALL_INDIA_TRACKS);
    expect(combined.board).toBe('combined');

    window.localStorage.setItem(
      'astrobubby_player_v1',
      JSON.stringify({ board: 'telangana', grade: 5, playerName: 'Old Save' })
    );
    const single = loadProgress();
    expect(single.curriculumMode).toBe('custom');
    expect(single.curriculumTracks).toEqual(['telangana']);
    expect(single.board).toBe('telangana');

    expect(resolveCurriculumSelection({ board: 'cbse', curriculumMode: 'all-india', curriculumTracks: ALL_INDIA_TRACKS })).toEqual({
      mode: 'custom',
      tracks: ['cbse'],
      board: 'cbse',
    });
  });

  it('does not serve Indian questions for a USA-only pick, and keeps India questions when USA and India are both selected', () => {
    const usaOnly = pickQuestionDeck(4, 'combined', {
      count: 6,
      curriculumMode: 'custom',
      curriculumTracks: ['usa'],
      hardUnseen: true,
    }).deck;
    expect(usaOnly).toHaveLength(0);

    const mixed = pickQuestionDeck(4, 'combined', {
      count: 6,
      curriculumMode: 'custom',
      curriculumTracks: ['usa', 'cbse', 'icse', 'telangana'],
      hardUnseen: true,
    }).deck;
    expect(mixed.length).toBe(6);
    expect(mixed.every((question) => question.boards.every((board) => board === 'cbse' || board === 'icse' || board === 'telangana'))).toBe(true);
    expect(mixed.some((question) => question.boards.includes('usa'))).toBe(false);
  });

  it('saves USA and India together for a guest and restores that pick after reload', () => {
    const saved = updateCurriculumSelection(createDefaultProgress(), 'custom', ['usa', 'cbse', 'icse', 'telangana']);
    expect(saved.curriculumMode).toBe('custom');
    expect(saved.curriculumTracks).toEqual(['usa', 'cbse', 'icse', 'telangana']);
    window.localStorage.setItem('astrobubby_player_v1', JSON.stringify(saved));
    const loaded = loadProgress();
    expect(loaded.curriculumMode).toBe('custom');
    expect(loaded.curriculumTracks).toEqual(['usa', 'cbse', 'icse', 'telangana']);
  });

  it('updates saved curriculum fields when settings choose mix-all', () => {
    const next = updateCurriculumSelection(createDefaultProgress(), 'mix-all');
    expect(next.curriculumMode).toBe('mix-all');
    expect(next.curriculumTracks).toEqual(MIX_ALL_TRACKS);
    expect(next.board).toBe('combined');
    const deck = buildQuestionDeck(next.grade, next.board, {
      count: 6,
      curriculumMode: next.curriculumMode,
      curriculumTracks: next.curriculumTracks,
    });
    expect(deck).toHaveLength(6);
  });
});
