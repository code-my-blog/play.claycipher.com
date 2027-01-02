import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyNativeCors, handleNativePreflight } from './_auth.js';
import { ensureSchema, getSql, isDbConfigured } from './_db.js';
import {
  countDistinctExamPrompts,
  examBodySet,
  EXAM_DISTINCT_FLOOR,
  EXAM_SHARED_BODY_LIMIT,
  sharedBodyCount,
} from './_examDistinct.js';

const SUBJECTS = new Set(['math', 'science', 'physics', 'chemistry', 'biology', 'english']);
const SCHOOL_TRACKS = new Set(['cbse', 'icse', 'telangana', 'japan', 'china', 'singapore']);
const EXAM_BANKS = [
  'eamcet',
  'jee',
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
] as const;
const EXAM_ALIASES: Record<string, string> = Object.fromEntries(EXAM_BANKS.map((bank) => [bank, bank]));
const TRACKS = new Set([...SCHOOL_TRACKS, ...Object.keys(EXAM_ALIASES)]);

interface StoredQuestion {
  id: string;
  contentKey: string;
  poolKey: string;
  grade: number;
  subject: string;
  conceptId: string;
  difficulty: number;
  track: string;
  question: Record<string, unknown>;
}

function asInt(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isInteger(parsed) ? parsed : null;
}

function examBankFor(track: string): string | null {
  return EXAM_ALIASES[track] ?? null;
}

function isStoredQuestion(value: unknown): value is StoredQuestion {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<StoredQuestion>;
  if (typeof row.id !== 'string' || row.id.length < 3 || row.id.length > 180) return false;
  if (typeof row.contentKey !== 'string' || !row.contentKey.startsWith('qc:')) return false;
  if (typeof row.poolKey !== 'string' || row.poolKey.length < 3 || row.poolKey.length > 120) return false;
  if (!asInt(row.grade) || row.grade! < 1 || row.grade! > 12) return false;
  if (typeof row.subject !== 'string' || !SUBJECTS.has(row.subject)) return false;
  if (typeof row.conceptId !== 'string' || row.conceptId.length < 2) return false;
  if (row.difficulty !== 1 && row.difficulty !== 2 && row.difficulty !== 3) return false;
  if (typeof row.track !== 'string' || !TRACKS.has(row.track)) return false;
  const question = row.question;
  if (!question || typeof question !== 'object') return false;
  if (typeof question.prompt !== 'string' || !Array.isArray(question.options)) return false;
  if (typeof question.correctIndex !== 'number') return false;
  if (question.conceptId !== row.conceptId) return false;
  if (question.difficulty !== row.difficulty) return false;
  if (question.subject !== row.subject) return false;
  const grades = question.grades;
  if (!Array.isArray(grades) || grades.length !== 2) return false;
  if (row.grade! < Number(grades[0]) || row.grade! > Number(grades[1])) return false;
  const boards = question.boards;
  if (!Array.isArray(boards) || boards.length === 0) return false;
  const examBank = examBankFor(row.track);
  if (examBank) {
    if (examBankFor(String(boards[0])) !== examBank && !boards.includes(examBank) && !boards.includes(row.track)) {
      return false;
    }
    if (boards.some((board) => typeof board === 'string' && SCHOOL_TRACKS.has(board))) return false;
  }
  return true;
}

function isLegacyExamPrompt(prompt: string): boolean {
  const text = prompt.trim();
  if (!text) return true;
  if (/\bitem \d{5,}:/i.test(text) || /drill set has \d+ practice cards/i.test(text)) return true;
  if (/^On a /i.test(text)) return true;
  if (/\b(?:item|set|unit check)\s*\d+\s*:/i.test(text)) return true;
  if (
    /^(?:name the engineering result\.|fill the blank in this entrance statement:|which statement correctly explains |pick the correct matched pair for this description:|a clinic revision item asks the following\.|solve or choose the best answer\.|which reason correctly supports the item about |which course statement is the right explanation of |answer this classroom question\.|which advanced reason matches |secondary blank to complete:|choose the entrance pair that fits this description:|which description matches the term |which admissions prompt is answered by |which (?:engineering|combined entrance|single-correct|advanced|institute|medical|admissions|readiness|course|classroom|seminar|primary|secondary|entrance-course|university-test) explanation belongs with )/i.test(
      text
    )
  ) {
    return true;
  }
  return false;
}

async function loadExamPrompts(sql: ReturnType<typeof getSql>, exam: string): Promise<string[]> {
  const rows = await sql`
    SELECT payload->>'prompt' AS prompt
    FROM bank_questions
    WHERE track = ${exam}
      AND id LIKE 'xq:%'
  `;
  return rows.map((row) => (typeof row.prompt === 'string' ? row.prompt : ''));
}

async function examBankStatus(
  sql: ReturnType<typeof getSql>,
  exam: string
): Promise<{ total: number; distinct: number; shared: number; ready: boolean }> {
  const prompts = await loadExamPrompts(sql, exam);
  const distinct = countDistinctExamPrompts(prompts);
  const total = prompts.length;
  const legacy = prompts.some((prompt) => isLegacyExamPrompt(prompt));
  const bodies = examBodySet(prompts);
  let shared = 0;
  for (const other of EXAM_BANKS) {
    if (other === exam) continue;
    const otherBodies = examBodySet(await loadExamPrompts(sql, other));
    shared = Math.max(shared, sharedBodyCount(bodies, otherBodies));
  }
  const ready = !legacy && distinct >= EXAM_DISTINCT_FLOOR && shared <= EXAM_SHARED_BODY_LIMIT;
  return { total, distinct, shared, ready };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (handleNativePreflight(req, res)) return;
  applyNativeCors(req, res);

  if (!isDbConfigured()) {
    return res.status(200).json({ configured: false, questions: [], counts: [] });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const grade = asInt(req.query.grade);
      const subject = typeof req.query.subject === 'string' ? req.query.subject : '';
      const conceptId = typeof req.query.conceptId === 'string' ? req.query.conceptId : '';
      const difficulty = asInt(req.query.difficulty);
      const track = typeof req.query.track === 'string' ? req.query.track : '';
      const exam = typeof req.query.exam === 'string' ? req.query.exam : '';
      const limit = Math.min(Math.max(asInt(req.query.limit) ?? 40, 1), 200);
      const offset = Math.max(asInt(req.query.offset) ?? 0, 0);

      if (req.query.counts === '1') {
        const rows = await sql`
          SELECT grade, subject, COUNT(*)::int AS count
          FROM bank_questions
          GROUP BY grade, subject
          ORDER BY grade, subject
        `;
        const pools = await sql`
          SELECT grade, subject, concept_id, difficulty, COUNT(*)::int AS count
          FROM bank_questions
          GROUP BY grade, subject, concept_id, difficulty
          ORDER BY grade, subject, concept_id, difficulty
        `;
        const examCounts = [];
        for (const bank of EXAM_BANKS) {
          const status = await examBankStatus(sql, bank);
          examCounts.push({
            track: bank,
            count: status.total,
            distinct: status.distinct,
            shared: status.shared,
            ready: status.ready,
          });
        }
        return res.status(200).json({
          configured: true,
          counts: rows.map((row) => ({
            grade: Number(row.grade),
            subject: String(row.subject),
            count: Number(row.count),
          })),
          pools: pools.map((row) => ({
            grade: Number(row.grade),
            subject: String(row.subject),
            conceptId: String(row.concept_id),
            difficulty: Number(row.difficulty),
            count: Number(row.count),
          })),
          examCounts,
        });
      }

      const requestedExam = examBankFor(exam) ?? examBankFor(track);
      if (requestedExam && (!grade || !subject || !conceptId || (difficulty !== 1 && difficulty !== 2 && difficulty !== 3))) {
        const status = await examBankStatus(sql, requestedExam);
        if (!status.ready) {
          return res.status(200).json({
            configured: true,
            exam: requestedExam,
            ready: false,
            distinct: status.distinct,
            total: 0,
            offset,
            questions: [],
          });
        }
        const examRows = await sql`
          SELECT id, content_key, pool_key, payload
          FROM bank_questions
          WHERE track = ${requestedExam}
            AND id LIKE 'xq:%'
          ORDER BY created_at ASC
          LIMIT ${limit}
          OFFSET ${offset}
        `;
        return res.status(200).json({
          configured: true,
          exam: requestedExam,
          ready: true,
          distinct: status.distinct,
          total: status.total,
          offset,
          questions: examRows.map((row) => ({
            id: String(row.id),
            contentKey: String(row.content_key),
            poolKey: String(row.pool_key),
            question: row.payload,
          })),
        });
      }

      if (!grade || !SUBJECTS.has(subject) || !conceptId || (difficulty !== 1 && difficulty !== 2 && difficulty !== 3) || !TRACKS.has(track)) {
        return res.status(400).json({ error: 'Missing grade, subject, concept, difficulty, or track' });
      }

      const serveTrack = examBankFor(track) ?? track;
      const examOnly = Boolean(examBankFor(track));
      if (examOnly) {
        const status = await examBankStatus(sql, serveTrack);
        if (!status.ready) {
          return res.status(200).json({
            configured: true,
            exam: serveTrack,
            ready: false,
            distinct: status.distinct,
            total: 0,
            offset,
            questions: [],
          });
        }
      }
      const totalRows = examOnly
        ? await sql`
            SELECT COUNT(*)::int AS count
            FROM bank_questions
            WHERE grade = ${grade}
              AND subject = ${subject}
              AND concept_id = ${conceptId}
              AND difficulty = ${difficulty}
              AND track = ${serveTrack}
              AND id LIKE 'xq:%'
          `
        : await sql`
            SELECT COUNT(*)::int AS count
            FROM bank_questions
            WHERE grade = ${grade}
              AND subject = ${subject}
              AND concept_id = ${conceptId}
              AND difficulty = ${difficulty}
              AND (track = ${track} OR payload->'boards' ? ${track})
              AND track NOT IN (
                'eamcet', 'jee', 'jee-main', 'jee-advanced', 'iit', 'neet', 'sat', 'act', 'ap',
                'gcse', 'a-level', 'psle', 'o-level', 'gaokao', 'japan-common-test'
              )
          `;
      const rows = examOnly
        ? await sql`
            SELECT id, content_key, pool_key, payload
            FROM bank_questions
            WHERE grade = ${grade}
              AND subject = ${subject}
              AND concept_id = ${conceptId}
              AND difficulty = ${difficulty}
              AND track = ${serveTrack}
              AND id LIKE 'xq:%'
            ORDER BY created_at ASC
            LIMIT ${limit}
            OFFSET ${offset}
          `
        : await sql`
            SELECT id, content_key, pool_key, payload
            FROM bank_questions
            WHERE grade = ${grade}
              AND subject = ${subject}
              AND concept_id = ${conceptId}
              AND difficulty = ${difficulty}
              AND (track = ${track} OR payload->'boards' ? ${track})
              AND track NOT IN (
                'eamcet', 'jee', 'jee-main', 'jee-advanced', 'iit', 'neet', 'sat', 'act', 'ap',
                'gcse', 'a-level', 'psle', 'o-level', 'gaokao', 'japan-common-test'
              )
            ORDER BY created_at ASC
            LIMIT ${limit}
            OFFSET ${offset}
          `;
      return res.status(200).json({
        configured: true,
        exam: examOnly ? serveTrack : undefined,
        total: Number(totalRows[0]?.count ?? 0),
        offset,
        questions: rows.map((row) => ({
          id: String(row.id),
          contentKey: String(row.content_key),
          poolKey: String(row.pool_key),
          question: row.payload,
        })),
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const incoming = Array.isArray(body.questions) ? body.questions.filter(isStoredQuestion).slice(0, 40) : [];
      let stored = 0;
      let reused = 0;
      for (const row of incoming) {
        const storedTrack = examBankFor(row.track) ?? row.track;
        const existing = await sql`
          SELECT id FROM bank_questions
          WHERE content_key = ${row.contentKey} OR id = ${row.id}
          LIMIT 1
        `;
        if (existing.length > 0) {
          reused += 1;
          continue;
        }
        const inserted = await sql`
          INSERT INTO bank_questions (
            id, content_key, pool_key, grade, subject, concept_id, difficulty, track, payload
          )
          VALUES (
            ${row.id},
            ${row.contentKey},
            ${row.poolKey},
            ${row.grade},
            ${row.subject},
            ${row.conceptId},
            ${row.difficulty},
            ${storedTrack},
            ${JSON.stringify(row.question)}::jsonb
          )
          ON CONFLICT (content_key) DO NOTHING
          RETURNING id
        `;
        if (inserted.length > 0) stored += 1;
        else reused += 1;
      }
      return res.status(200).json({ configured: true, stored, reused });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Questions API error:', err);
    return res.status(500).json({ error: 'Question bank unavailable' });
  }
}
