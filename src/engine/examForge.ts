import type { SubjectId } from '../types/game';
import {
  BIOLOGY_FACTS,
  CHEMISTRY_CONCEPTS,
  MATH_EXTRA,
  PHYSICS_CONCEPTS,
} from './examFacts';
import {
  BIOLOGY_MORE,
  CHEMISTRY_MORE,
  ENGLISH_PRIMARY,
  ENGLISH_SECONDARY,
  MATH_PRIMARY,
  MATH_SECONDARY,
  PHYSICS_MORE,
  SCIENCE_PRIMARY,
  type FactRow,
} from './examForgeKnowledge';
import { PSLE_MORE, SAT_MORE } from './examForgeMore';
import {
  distinctExamPromptKey,
  examQuestionBodyKey,
  EXAM_BANK_IDS,
  EXAM_DISTINCT_FLOOR,
  EXAM_SHARED_BODY_LIMIT,
  type ExamBankId,
} from './examBanks';

export interface ExamCatalogItem {
  subject: SubjectId;
  prompt: string;
  formula?: string;
  correct: string;
  distractors: string[];
  hint: string;
  explanation: string;
}

type TaggedFact = { subject: SubjectId; clue: string; answer: string; why: string };

function tag(subject: SubjectId, rows: FactRow[]): TaggedFact[] {
  return rows.map(([clue, answer, why]) => ({ subject, clue, answer, why }));
}

function fromConcept(subject: SubjectId, rows: Array<[string, string, string]>): TaggedFact[] {
  return rows.map(([clue, answer, why]) => ({ subject, clue, answer, why }));
}

const ELEMENTARY_MATH =
  /polygon with|triangle with all sides|triangle with two sides|triangle with no equal|place value|proper fraction|improper fraction|mixed number|bottom number of a fraction|top number of a fraction|numerator|denominator/i;

function fromMathExtra(skipElementary = false): TaggedFact[] {
  return MATH_EXTRA.filter(([clue]) => !(skipElementary && ELEMENTARY_MATH.test(clue))).map(([clue, answer]) => ({
    subject: 'math' as const,
    clue,
    answer,
    why: `${clue} is ${answer}.`,
  }));
}

function satSubject(clue: string): SubjectId {
  if (clue.startsWith('science:')) return 'science';
  if (clue.startsWith('reading:') || clue.startsWith('writing:')) return 'english';
  return 'math';
}

function satFacts(): TaggedFact[] {
  return SAT_MORE.map(([clue, answer, why]) => ({
    subject: satSubject(clue),
    clue: clue.replace(/^(science|reading|writing):\s*/, ''),
    answer,
    why,
  }));
}

function psleMoreFacts(): TaggedFact[] {
  return PSLE_MORE.map(([clue, answer, why]) => {
    const science =
      /plant|animal|gas|cell|blood|food|energy|magnet|circuit|sound|light|rock|water|weather|force|heat|acid|soil|bird|fish|organ|lung|heart|seed|leaf|root/i.test(
        clue
      );
    const english = /plural|past tense|synonym|noun|verb|comma|sentence|author|poem/i.test(clue);
    return {
      subject: (english ? 'english' : science ? 'science' : 'math') as SubjectId,
      clue,
      answer,
      why,
    };
  });
}

function factsFor(bank: ExamBankId): TaggedFact[] {
  if (bank === 'psle') {
    return [
      ...tag('math', MATH_PRIMARY),
      ...tag('science', SCIENCE_PRIMARY),
      ...tag('english', ENGLISH_PRIMARY),
      ...psleMoreFacts(),
    ];
  }
  if (bank === 'sat' || bank === 'act') {
    return [
      ...fromMathExtra(true),
      ...tag('math', MATH_SECONDARY),
      ...tag('english', ENGLISH_SECONDARY),
      ...satFacts(),
    ];
  }
  if (bank === 'neet') {
    return [
      ...fromConcept('biology', BIOLOGY_FACTS),
      ...tag('biology', BIOLOGY_MORE),
      ...fromConcept('chemistry', CHEMISTRY_CONCEPTS),
      ...tag('chemistry', CHEMISTRY_MORE),
      ...fromConcept('physics', PHYSICS_CONCEPTS),
      ...tag('physics', PHYSICS_MORE),
    ];
  }
  if (bank === 'eamcet' || bank === 'jee' || bank === 'jee-main' || bank === 'jee-advanced' || bank === 'iit') {
    return [
      ...fromMathExtra(true),
      ...tag('math', MATH_SECONDARY),
      ...fromConcept('physics', PHYSICS_CONCEPTS),
      ...tag('physics', PHYSICS_MORE),
      ...fromConcept('chemistry', CHEMISTRY_CONCEPTS),
      ...tag('chemistry', CHEMISTRY_MORE),
    ];
  }
  return [
    ...fromMathExtra(true),
    ...tag('math', MATH_SECONDARY),
    ...fromConcept('physics', PHYSICS_CONCEPTS),
    ...tag('physics', PHYSICS_MORE),
    ...fromConcept('chemistry', CHEMISTRY_CONCEPTS),
    ...tag('chemistry', CHEMISTRY_MORE),
    ...fromConcept('biology', BIOLOGY_FACTS),
    ...tag('biology', BIOLOGY_MORE),
    ...tag('english', ENGLISH_SECONDARY),
  ];
}

function alreadyQuestion(clue: string): boolean {
  return /^(what|which|why|how|who|when|where)\b/i.test(clue) || clue.endsWith('?');
}

function askText(fact: TaggedFact): string {
  return alreadyQuestion(fact.clue) ? fact.clue : `What is ${fact.clue}?`;
}

function promptFor(bank: ExamBankId, fact: TaggedFact, form: 'ask' | 'why'): string {
  const ask = askText(fact);
  if (form === 'why') {
    const lead: Record<ExamBankId, string> = {
      eamcet: 'Which engineering explanation belongs with',
      jee: 'Which combined entrance explanation belongs with',
      'jee-main': 'Which single-correct explanation belongs with',
      'jee-advanced': 'Which advanced explanation belongs with',
      iit: 'Which institute explanation belongs with',
      neet: 'Which medical explanation belongs with',
      sat: 'Which admissions explanation belongs with',
      act: 'Which readiness explanation belongs with',
      ap: 'Which course explanation belongs with',
      gcse: 'Which classroom explanation belongs with',
      'a-level': 'Which seminar explanation belongs with',
      psle: 'Which primary explanation belongs with',
      'o-level': 'Which secondary explanation belongs with',
      gaokao: 'Which entrance-course explanation belongs with',
      'japan-common-test': 'Which university-test explanation belongs with',
    };
    return `${lead[bank]} ${fact.clue}?`;
  }
  switch (bank) {
    case 'eamcet':
      return `Name the engineering result. ${ask}`;
    case 'jee':
      return `Which description matches the term ${fact.answer}?`;
    case 'jee-main':
      return `Fill the blank in this entrance statement: ${fact.clue} is ___.`;
    case 'jee-advanced':
      return `Which statement correctly explains ${fact.clue}?`;
    case 'iit':
      return `Pick the correct matched pair for this description: ${fact.clue}.`;
    case 'neet':
      return `A clinic revision item asks the following. ${ask}`;
    case 'sat':
      return `Solve or choose the best answer. ${ask}`;
    case 'act':
      return `Which reason correctly supports the item about ${fact.clue}?`;
    case 'ap':
      return `Which course statement is the right explanation of ${fact.clue}?`;
    case 'gcse':
      return `Answer this classroom question. ${ask}`;
    case 'a-level':
      return `Which advanced reason matches ${fact.clue}?`;
    case 'psle':
      return ask;
    case 'o-level':
      return `Secondary blank to complete: ${fact.clue} is ___.`;
    case 'gaokao':
      return `Choose the entrance pair that fits this description: ${fact.clue}.`;
    case 'japan-common-test':
      return `Which admissions prompt is answered by ${fact.answer}?`;
  }
}

function answerFor(bank: ExamBankId, fact: TaggedFact, form: 'ask' | 'why'): string {
  if (form === 'why') return fact.why;
  if (bank === 'jee' || bank === 'japan-common-test') return fact.clue;
  if (bank === 'jee-advanced' || bank === 'act' || bank === 'ap' || bank === 'a-level') return fact.why;
  if (bank === 'iit' || bank === 'gaokao') return `${fact.clue} — ${fact.answer}`;
  return fact.answer;
}

function poolFor(bank: ExamBankId, facts: TaggedFact[], form: 'ask' | 'why'): string[] {
  if (form === 'why' || bank === 'jee-advanced' || bank === 'act' || bank === 'ap' || bank === 'a-level') {
    return facts.map((fact) => fact.why);
  }
  if (bank === 'jee' || bank === 'japan-common-test') return facts.map((fact) => fact.clue);
  if (bank === 'iit' || bank === 'gaokao') return facts.map((fact) => `${fact.clue} — ${fact.answer}`);
  return facts.map((fact) => fact.answer);
}

function pickDistractors(correct: string, pool: string[], salt: number): string[] {
  const unique = Array.from(new Set(pool.filter((item) => item && item !== correct)));
  if (unique.length === 0) return ['none of these', 'not given', 'cannot be decided'];
  const start = salt % unique.length;
  const rotated = [...unique.slice(start), ...unique.slice(0, start)];
  const picked = rotated.slice(0, 3);
  while (picked.length < 3) picked.push(`${correct} is not the choice`);
  return picked;
}

function buildItems(bank: ExamBankId, form: 'ask' | 'why'): ExamCatalogItem[] {
  const facts = factsFor(bank);
  const pool = poolFor(bank, facts, form);
  const items: ExamCatalogItem[] = [];
  const seen = new Set<string>();
  facts.forEach((fact, index) => {
    const prompt = promptFor(bank, fact, form);
    const correct = answerFor(bank, fact, form);
    const key = distinctExamPromptKey(prompt);
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push({
      subject: fact.subject,
      prompt,
      correct,
      distractors: pickDistractors(correct, pool, index + (form === 'why' ? 7 : 0)),
      hint: fact.why,
      explanation: fact.why,
    });
  });
  return items;
}

const CATALOG_CACHE = new Map<ExamBankId, ExamCatalogItem[]>();

export function examCatalogFor(bank: ExamBankId): ExamCatalogItem[] {
  const cached = CATALOG_CACHE.get(bank);
  if (cached) return cached;
  const ask = buildItems(bank, 'ask');
  const items = ask.length >= EXAM_DISTINCT_FLOOR ? ask : [...ask, ...buildItems(bank, 'why')];
  const seen = new Set<string>();
  const unique: ExamCatalogItem[] = [];
  for (const item of items) {
    const key = distinctExamPromptKey(item.prompt);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
    if (unique.length >= 1900) break;
  }
  CATALOG_CACHE.set(bank, unique);
  return unique;
}

export function examCatalogItem(bank: ExamBankId, index: number): ExamCatalogItem | null {
  const items = examCatalogFor(bank);
  if (items.length === 0) return null;
  return items[((index % items.length) + items.length) % items.length] ?? null;
}

export function examTemplateCount(bank: ExamBankId): number {
  return new Set(examCatalogFor(bank).map((item) => distinctExamPromptKey(item.prompt))).size;
}

export function examSharedBodyCount(left: ExamBankId, right: ExamBankId): number {
  const rightBodies = new Set(examCatalogFor(right).map((item) => examQuestionBodyKey(item.prompt)));
  let shared = 0;
  for (const item of examCatalogFor(left)) {
    if (rightBodies.has(examQuestionBodyKey(item.prompt))) shared += 1;
  }
  return shared;
}

export function examBankPassesLocalCheck(bank: ExamBankId): boolean {
  if (examTemplateCount(bank) < EXAM_DISTINCT_FLOOR) return false;
  for (const other of EXAM_BANK_IDS) {
    if (other === bank) continue;
    if (examSharedBodyCount(bank, other) > EXAM_SHARED_BODY_LIMIT) return false;
  }
  return true;
}
