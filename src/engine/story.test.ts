import { describe, expect, it } from 'vitest';
import { buildCompletedSet } from './setHistory';
import {
  HINT_HELPER,
  RANK_PLACES,
  SCORE_HELPER,
  chapterMission,
  currentPlaceCopy,
  examMission,
  hintHelperLine,
  labMission,
  mapOpenCopy,
  mapPlacesForRank,
  scoreCardLine,
} from './story';
import type { SetReviewItem } from '../types/game';

function items(correct: number, attempted: number): SetReviewItem[] {
  return Array.from({ length: attempted }, (_, index) => ({
    id: `q-${index}`,
    prompt: `Question ${index + 1}`,
    kidAnswer: index < correct ? 'yes' : 'no',
    correctAnswer: 'yes',
    isCorrect: index < correct,
  }));
}

describe('story and characters', () => {
  it('names two helpers and five rank places from Spark to Cosmos', () => {
    expect(HINT_HELPER.name).toBe('Glow');
    expect(SCORE_HELPER.name).toBe('Tally');
    expect(RANK_PLACES.map((place) => place.rankId)).toEqual(['spark', 'comet', 'nebula', 'galaxy', 'cosmos']);
    expect(RANK_PLACES.map((place) => place.place)).toEqual([
      'Launch Pad',
      'Comet Trail',
      'Nebula Garden',
      'Galaxy Harbour',
      'Cosmos Lookout',
    ]);
  });

  it('opens map places as the rank rises and never locks earlier places', () => {
    expect(mapPlacesForRank('spark').map((place) => place.status)).toEqual(['here', 'ahead', 'ahead', 'ahead', 'ahead']);
    expect(mapPlacesForRank('nebula').map((place) => place.status)).toEqual(['open', 'open', 'here', 'ahead', 'ahead']);
    expect(mapPlacesForRank('cosmos').every((place) => place.status !== 'ahead')).toBe(true);
    expect(currentPlaceCopy('spark')).toContain('Launch Pad');
    expect(mapPlacesForRank('spark')[0].status).toBe('here');
    expect(mapOpenCopy('spark')).toBe(
      "To reach Comet, finish 40 strong sets on 15 different days, and pass 4 tests. A strong set or a passed test is 90% or better. You've finished 0 of 40 strong sets on 0 of 15 days, and passed 0 of 4 tests."
    );
    expect(mapOpenCopy('comet', { rankQualifyingSets: 1, rankPracticeDays: ['2026-01-02'], rankPassedTests: 0 })).toContain(
      'To reach Nebula, finish 40 strong sets on 15 different days, and pass 4 tests.'
    );
    expect(mapOpenCopy('nebula')).toContain('To reach Galaxy, finish 40 strong sets on 15 different days, and pass 4 tests.');
    expect(mapOpenCopy('galaxy')).toContain('To reach Cosmos, finish 40 strong sets on 15 different days, and pass 4 tests.');
    expect(mapOpenCopy('spark')).not.toContain('Every class, lab');
    expect(mapOpenCopy('cosmos')).toBe("You're at Cosmos, my top rank.");
    expect(mapOpenCopy('cosmos')).not.toContain('Every class, lab');
    expect(mapOpenCopy('comet', { rankQualifyingSets: 3, rankPracticeDays: ['2026-01-02'], rankPassedTests: 1 })).toContain(
      "You've finished 3 of 40 strong sets on 1 of 15 days, and passed 1 of 4 tests."
    );
  });

  it('writes a short first-person mission and reacts to the score without board names', () => {
    const chapter = chapterMission('ch-e-algebra');
    expect(chapter.lines).toHaveLength(1);
    expect(chapter.lines[0]).toContain("I'll");
    expect(chapter.lines.join(' ')).not.toMatch(/CBSE|ICSE|Telangana/);
    expect(labMission({ title: 'Coin Shop', kind: 'rupee-shop' }).lines[0]).toContain('₹');
    expect(examMission().lines[0]).toContain("I'll");
    expect(hintHelperLine('Add the ones first.')).toContain("I'm Glow");
    const high = buildCompletedSet({ mode: 'sprint', title: 'Orbit Sprint', items: items(5, 5) });
    const low = buildCompletedSet({ mode: 'sprint', title: 'Orbit Sprint', items: items(2, 5) });
    expect(scoreCardLine(high)).toContain("I'm Tally");
    expect(scoreCardLine(high)).toContain('top finish');
    expect(scoreCardLine(low)).toContain('tough');
  });
});
