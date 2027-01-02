import type { QuizQuestion, SubjectId } from '../types/game';
import { boardsForExamBank, examBankForTrack, type ExamBankId } from './examBanks';
import { examBankPassesLocalCheck, examCatalogFor } from './examForge';
import { chapterIdForConcept, poolKeyFor, rngFor, shuffleWithRng, type PoolQuery } from './questionPools';
import { stampQuestionTags } from './questionTags';

type Draft = Omit<QuizQuestion, 'id' | 'subject' | 'grades' | 'boards' | 'difficulty' | 'conceptId'>;

function optionsFrom(rng: () => number, correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors.filter((item) => item !== correct)]));
  while (unique.length < 4) unique.push(`${correct} (${unique.length})`);
  const mixed = shuffleWithRng(rng, unique.slice(0, 4));
  return { options: mixed, correctIndex: mixed.indexOf(correct) };
}

function taggedExam(bank: ExamBankId, query: PoolQuery, index: number, fields: Draft): QuizQuestion {
  return stampQuestionTags({
    id: `draft-${index}`,
    subject: query.subject,
    chapterId: fields.chapterId ?? query.chapterId ?? chapterIdForConcept(query.conceptId, query.grade, query.subject),
    conceptId: query.conceptId,
    grades: [1, 12],
    boards: boardsForExamBank(bank),
    prompt: fields.prompt,
    formula: fields.formula,
    options: fields.options,
    correctIndex: fields.correctIndex,
    hint: fields.hint,
    explanation: fields.explanation,
    difficulty: query.difficulty,
  });
}

export function generateExamQuestion(query: PoolQuery, index: number): QuizQuestion | null {
  const bank = examBankForTrack(query.track);
  if (!bank || !examBankPassesLocalCheck(bank)) return null;
  const items = examCatalogFor(bank).filter((item) => item.subject === query.subject);
  if (items.length === 0) return null;
  const item = items[((index % items.length) + items.length) % items.length];
  if (!item) return null;
  const rng = rngFor(poolKeyFor({ ...query, track: bank }), index);
  const { options, correctIndex } = optionsFrom(rng, item.correct, item.distractors);
  return taggedExam(bank, query, index, {
    prompt: item.prompt,
    formula: item.formula,
    options,
    correctIndex,
    hint: item.hint,
    explanation: item.explanation,
  });
}

export function examSubjectsForBank(bank: ExamBankId): SubjectId[] {
  if (bank === 'psle') return ['math', 'science', 'english'];
  if (bank === 'sat') return ['math', 'english', 'science'];
  if (bank === 'act') return ['math', 'english', 'science'];
  if (bank === 'neet') return ['biology', 'chemistry', 'physics'];
  if (bank === 'eamcet' || bank === 'jee' || bank === 'jee-main' || bank === 'jee-advanced' || bank === 'iit') {
    return ['math', 'physics', 'chemistry'];
  }
  return ['math', 'physics', 'chemistry', 'biology', 'english'];
}
