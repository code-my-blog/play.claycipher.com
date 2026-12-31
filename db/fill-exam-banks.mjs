import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { neon } from '@neondatabase/serverless';

function loadDatabaseUrl() {
  const text = readFileSync('.env.local', 'utf8');
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^DATABASE_URL=(.*)$/);
    if (!match) continue;
    let value = match[1].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env.DATABASE_URL = value;
    return;
  }
  throw new Error('DATABASE_URL missing');
}

loadDatabaseUrl();
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');

const TARGET = 1200;
const sql = neon(process.env.DATABASE_URL);
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const gen = await server.ssrLoadModule('/src/engine/generators.ts');
const examGen = await server.ssrLoadModule('/src/engine/examGenerators.ts');
const banks = await server.ssrLoadModule('/src/engine/examBanks.ts');
const content = await server.ssrLoadModule('/src/engine/questionContent.ts');
const tags = await server.ssrLoadModule('/src/engine/questionTags.ts');
const pools = await server.ssrLoadModule('/src/engine/questionPools.ts');

const existingKeys = new Set((await sql`SELECT content_key FROM bank_questions`).map((row) => String(row.content_key)));
const existingIds = new Set((await sql`SELECT id FROM bank_questions`).map((row) => String(row.id)));
const usedPrompts = new Set();

async function insertQuestions(rows) {
  if (rows.length === 0) return 0;
  const payload = rows.map((row) => ({
    id: row.id,
    content_key: row.contentKey,
    pool_key: row.poolKey,
    grade: row.grade,
    subject: row.subject,
    concept_id: row.conceptId,
    difficulty: row.difficulty,
    track: row.track,
    payload: row.question,
  }));
  const inserted = await sql.query(
    `INSERT INTO bank_questions (
       id, content_key, pool_key, grade, subject, concept_id, difficulty, track, payload
     )
     SELECT id, content_key, pool_key, grade, subject, concept_id, difficulty, track, payload
     FROM jsonb_to_recordset($1::jsonb) AS x(
       id text,
       content_key text,
       pool_key text,
       grade smallint,
       subject text,
       concept_id text,
       difficulty smallint,
       track text,
       payload jsonb
     )
     ON CONFLICT (content_key) DO NOTHING
     RETURNING id`,
    [JSON.stringify(payload)]
  );
  return inserted.length;
}

function conceptFor(subject, grade) {
  if (subject === 'math') return grade <= 2 ? 'number-sense' : grade <= 5 ? 'fractions' : 'algebra';
  if (subject === 'science') return 'living-world';
  if (subject === 'physics') return 'kinetic-energy';
  if (subject === 'chemistry') return grade >= 11 ? 'organic-equations' : 'periodic-table';
  if (subject === 'biology') return 'cells';
  return 'verbs';
}

const storedByExam = {};
for (const track of banks.EXAM_BANK_IDS) {
  const subjects = examGen.examSubjectsForBank(track);
  let stored = 0;
  const pending = [];
  for (let index = 0; stored + pending.length < TARGET && index < 4000; index += 1) {
    const subject = subjects[index % subjects.length];
    const difficulty = /** @type {1|2|3} */ ((index % 3) + 1);
    const grade = 11;
    const conceptId = conceptFor(subject, grade);
    const query = { conceptId, subject, grade, difficulty, track };
    const generated = gen.generatePoolQuestion(query, index);
    if (!generated) continue;
    const id = `xq:${track}:${index}`;
    const question = tags.stampQuestionTags({ ...generated, id, grades: [1, 12], boards: [track] });
    if (usedPrompts.has(question.prompt) || existingKeys.has(content.questionContentKey(question)) || existingIds.has(id)) {
      continue;
    }
    usedPrompts.add(question.prompt);
    existingKeys.add(content.questionContentKey(question));
    existingIds.add(id);
    pending.push({
      id,
      contentKey: content.questionContentKey(question),
      poolKey: pools.poolKeyFor(query),
      grade,
      subject,
      conceptId,
      difficulty,
      track,
      question,
    });
    if (pending.length >= 40) {
      stored += await insertQuestions(pending.splice(0, pending.length));
    }
  }
  if (pending.length > 0) stored += await insertQuestions(pending);
  const totalRows = await sql`SELECT COUNT(*)::int AS count FROM bank_questions WHERE track = ${track} AND id LIKE 'xq:%'`;
  storedByExam[track] = { stored, total: Number(totalRows[0]?.count ?? 0) };
  console.log(`exam ${track} stored=${stored} total=${storedByExam[track].total}`);
}

const short = Object.entries(storedByExam).filter(([, row]) => row.total < 1000);
console.log(JSON.stringify({ storedByExam, short }, null, 2));
await server.close();
if (short.length > 0) process.exitCode = 1;
