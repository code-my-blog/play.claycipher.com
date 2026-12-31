import { CHAPTER_MAP } from './curriculum';
import { GRADE_MINIMUM, PLAY_RANKS, averagePercent, rankById, rankIndex, setPercent } from './ranks';
import type { CompletedSet, LabPuzzle, RankId, SubjectId } from '../types/game';

export const HINT_HELPER = {
  name: 'Glow',
  role: 'hints',
  intro: "I'm Glow. I'll sit with the hints.",
} as const;

export const SCORE_HELPER = {
  name: 'Tally',
  role: 'score card',
  intro: "I'm Tally. I'll read the score card with you.",
} as const;

export interface RankPlace {
  rankId: RankId;
  place: string;
  line: string;
}

export const RANK_PLACES: RankPlace[] = [
  { rankId: 'spark', place: 'Launch Pad', line: 'This is where I start every trip with you.' },
  { rankId: 'comet', place: 'Comet Trail', line: 'A faster path opens here after Spark.' },
  { rankId: 'nebula', place: 'Nebula Garden', line: 'This cloud garden opens when you reach Nebula.' },
  { rankId: 'galaxy', place: 'Galaxy Harbour', line: 'This harbour opens when you reach Galaxy.' },
  { rankId: 'cosmos', place: 'Cosmos Lookout', line: 'This lookout is my last place on the map. Every earlier place is still here.' },
];

export type MapPlaceStatus = 'here' | 'open' | 'ahead';

export interface MapPlaceView extends RankPlace {
  status: MapPlaceStatus;
}

const CHAPTER_WHY: Record<string, string> = {
  'ch-j-numbers':
    "Numbers help you count, share, and check change. I'll practise place value, multiply, and ₹ with you here.",
  'ch-j-fractions':
    "Fractions and shapes show up in food, maps, and rooms. I'll practise halves, perimeter, and metres with you.",
  'ch-j-evs':
    "Living things, water, and the sky are all around you. I'll look at plants, habitats, and your body with you.",
  'ch-j-words':
    "Clear words help you tell a story and follow a lesson. I'll practise nouns, verbs, and sentences with you.",
  'ch-e-algebra':
    "Algebra and ratios help you solve a missing number. I'll practise equations, percent, and ₹ profit with you.",
  'ch-e-force':
    "Force, motion, and light explain how things move and shine. I'll practise speed, reflection, and circuits with you.",
  'ch-e-matter':
    "Matter and changes explain what things are made of. I'll practise symbols, acids, and reactions with you.",
  'ch-e-cells':
    "Cells and life systems keep living things working. I'll practise organelles, food, and habitats with you.",
  'ch-e-grammar':
    "Grammar and voice help a sentence say what you mean. I'll practise clauses, prepositions, and idioms with you.",
  'ch-s-quadratics':
    "Quadratics, series, and rates prepare you for later maths. I'll practise roots, sequences, and change with you.",
  'ch-s-optics':
    "Optics, circuits, and motion sit under a lot of later science. I'll practise mirrors, Ohm's law, and kinematics with you.",
  'ch-s-reactions':
    "Reactions, bonding, and moles let you count what happens in a change. I'll practise equations, pH, and trends with you.",
  'ch-s-genetics':
    "Life processes and genetics explain how bodies and traits work. I'll practise circulation, the nephron, and heredity with you.",
  'ch-s-rhetoric':
    "Precise sentences help you report and argue clearly. I'll practise speech, modifiers, and vocabulary with you.",
};

const LAB_WHY: Record<LabPuzzle['kind'], string> = {
  'chem-balance':
    "A balanced equation keeps every atom accounted for. I'll help you match both sides of this reaction.",
  'physics-force':
    "Net force tells you which way a push wins. I'll help you balance the newtons on this lab.",
  'rupee-shop':
    "Making exact change is everyday maths. I'll help you add the coins to the price in ₹.",
  'english-forge':
    "A clear sentence needs the right words in the right order. I'll help you build this one.",
};

const BOSS_WHY: Record<string, string> = {
  'boss-rock-guardian':
    "This guardian tests forces and numbers on the bridge. A correct hit lowers the shield, and a miss lets you try again.",
  'boss-prism-sentinel':
    "This sentinel tests reactions, light, life, and words. A correct hit cracks the crystal, and a miss lets you try again.",
};

const SUBJECT_WHY: Record<SubjectId, string> = {
  math: "Maths helps you count, compare, and solve. I'll stay with you through this set.",
  science: "Science helps you notice how the world works. I'll stay with you through this set.",
  physics: "Physics helps you explain motion, force, and light. I'll stay with you through this set.",
  chemistry: "Chemistry helps you explain what things are made of. I'll stay with you through this set.",
  biology: "Biology helps you explain living things. I'll stay with you through this set.",
  english: "English helps you read, write, and say what you mean. I'll stay with you through this set.",
};

export function rankPlace(rankId: RankId | string | undefined): RankPlace {
  const rank = rankById(rankId);
  return RANK_PLACES.find((place) => place.rankId === rank.id) ?? RANK_PLACES[0];
}

export function mapPlacesForRank(rankId: RankId | string | undefined): MapPlaceView[] {
  const current = rankIndex(rankById(rankId).id);
  return RANK_PLACES.map((place, index) => ({
    ...place,
    status: index < current ? 'open' : index === current ? 'here' : 'ahead',
  }));
}

export function currentPlaceCopy(rankId: RankId | string | undefined): string {
  const place = rankPlace(rankId);
  const rank = rankById(rankId);
  return `I'm with you at ${place.place}. This is my ${rank.name} place. ${place.line}`;
}

function formatKidPercent(percent: number): string {
  const rounded = Math.round(percent * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export function mapOpenCopy(
  rankId: RankId | string | undefined,
  rankSetPercents: number[] = []
): string {
  const current = rankById(rankId);
  const next = PLAY_RANKS[rankIndex(current.id) + 1];
  if (!next || !current.advance) {
    return `You're at ${current.name}, my top rank.`;
  }
  const needed = current.advance.setsRequired;
  const minPercent = GRADE_MINIMUM[current.advance.gradeNeeded];
  const finished = rankSetPercents.length;
  const how = `To reach ${next.name}, finish ${needed} sets with an average of ${minPercent}% or better.`;
  if (finished >= needed) {
    const average = averagePercent(rankSetPercents);
    const averageNote = average === null ? '' : ` Your average is ${formatKidPercent(average)}%.`;
    return `${how} You've finished ${finished} sets.${averageNote} Keep the average at ${minPercent}% or better.`;
  }
  const average = averagePercent(rankSetPercents);
  const averageNote = average === null ? '' : ` Your average is ${formatKidPercent(average)}%.`;
  return `${how} You've finished ${finished} of ${needed} sets.${averageNote}`;
}

export function chapterMission(chapterId: string | null | undefined, fallbackTitle?: string): { kicker: string; lines: string[] } {
  if (!chapterId) {
    return {
      kicker: 'Random Mix',
      lines: [
        "A mixed set keeps every subject warm, so one skill does not go quiet. I'll pull questions from any chapter you pick.",
      ],
    };
  }
  const chapter = CHAPTER_MAP.find((item) => item.id === chapterId);
  const title = chapter?.title ?? fallbackTitle ?? 'this chapter';
  const why = CHAPTER_WHY[chapterId] ?? (chapter ? SUBJECT_WHY[chapter.subject] : "This chapter matters because it builds a skill you will use again. I'll stay with you through the questions.");
  return {
    kicker: title,
    lines: [`This chapter is ${title}. ${why}`],
  };
}

export function labMission(lab: Pick<LabPuzzle, 'title' | 'kind'>): { kicker: string; lines: string[] } {
  return {
    kicker: lab.title,
    lines: [`This lab is ${lab.title}. ${LAB_WHY[lab.kind]}`],
  };
}

export function bossMission(bossId: string, bossName: string): { kicker: string; lines: string[] } {
  return {
    kicker: bossName,
    lines: [
      BOSS_WHY[bossId] ??
        `This battle is with ${bossName}. A correct answer hits the shield, and a miss lets you try again.`,
    ],
  };
}

export function reviseMission(heading: string, subject?: SubjectId): { kicker: string; lines: string[] } {
  const why = subject ? SUBJECT_WHY[subject] : "Revision helps a skill stay ready. I'll look for questions you have not seen yet.";
  return {
    kicker: heading,
    lines: [`This revise set is ${heading}. ${why}`],
  };
}

export function examMission(): { kicker: string; lines: string[] } {
  return {
    kicker: 'Exam Prep',
    lines: ["A mixed test set shows what is already strong and what still needs a look. I'll keep every subject in this set open."],
  };
}

export function scoreCardLine(set: Pick<CompletedSet, 'score'>): string {
  const percent = setPercent(set.score);
  const correct = set.score.correct;
  const attempted = set.score.attempted;
  if (percent === null || attempted === 0) {
    return "I'm Tally. This set has no scored questions yet. I'll keep the card ready for the next try.";
  }
  if (percent >= 98) {
    return `I'm Tally. You got ${correct} of ${attempted}. That is a top finish. I'll keep this score with your total.`;
  }
  if (percent >= 90) {
    return `I'm Tally. You got ${correct} of ${attempted}. That is a strong set. I'll keep this score with your total.`;
  }
  if (percent >= 80) {
    return `I'm Tally. You got ${correct} of ${attempted}. You cleared a solid set. I'll keep this score with your total.`;
  }
  if (percent >= 60) {
    return `I'm Tally. You got ${correct} of ${attempted}. Some answers landed, and some need another look. I'll keep your total.`;
  }
  return `I'm Tally. You got ${correct} of ${attempted}. This set was tough. I'll keep your total, and we can try again.`;
}

export function hintHelperLine(hint: string): string {
  return `I'm Glow. Here's a hint: ${hint}`;
}
