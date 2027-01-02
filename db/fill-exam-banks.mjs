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

const sql = neon(process.env.DATABASE_URL);
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const banks = await server.ssrLoadModule('/src/engine/examBanks.ts');
const catalog = await server.ssrLoadModule('/src/engine/examCatalog.ts');
const content = await server.ssrLoadModule('/src/engine/questionContent.ts');
const tags = await server.ssrLoadModule('/src/engine/questionTags.ts');
const pools = await server.ssrLoadModule('/src/engine/questionPools.ts');

function conceptFor(subject, grade, prompt, explanation) {
  return tags.conceptIdForChapter(undefined, subject, prompt, explanation) || pools.defaultConceptId(subject, grade);
}

function optionsFor(item, index) {
  const unique = Array.from(new Set([item.correct, ...item.distractors.filter((choice) => choice !== item.correct)]));
  while (unique.length < 4) unique.push(`${item.correct} (${unique.length})`);
  const rotated = unique.slice(0, 4);
  const shift = index % rotated.length;
  const options = [...rotated.slice(shift), ...rotated.slice(0, shift)];
  return { options, correctIndex: options.indexOf(item.correct) };
}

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

const forge = await server.ssrLoadModule('/src/engine/examForge.ts');
const failing = banks.EXAM_BANK_IDS.filter((track) => !forge.examBankPassesLocalCheck(track));
if (failing.length > 0) {
  console.error('Refusing to store exam banks that fail the local check:', failing.join(', '));
  await server.close();
  process.exit(1);
}

const storedByExam = {};
for (const track of banks.EXAM_BANK_IDS) {
  await sql`DELETE FROM bank_questions WHERE track = ${track} AND id LIKE 'xq:%'`;
  const items = catalog.examCatalogFor(track);
  const seen = new Set();
  const pending = [];
  let stored = 0;
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const key = banks.distinctExamPromptKey(item.prompt);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const difficulty = /** @type {1|2|3} */ ((index % 3) + 1);
    const grade = 11;
    const conceptId = conceptFor(item.subject, grade, item.prompt, item.explanation);
    const query = { conceptId, subject: item.subject, grade, difficulty, track };
    const packed = optionsFor(item, index);
    const id = `xq:${track}:${index}`;
    const question = tags.stampQuestionTags({
      id,
      subject: item.subject,
      conceptId,
      grades: [1, 12],
      boards: [track],
      prompt: item.prompt,
      formula: item.formula,
      options: packed.options,
      correctIndex: packed.correctIndex,
      hint: item.hint,
      explanation: item.explanation,
      difficulty,
    });
    pending.push({
      id,
      contentKey: content.questionContentKey(question),
      poolKey: pools.poolKeyFor(query),
      grade,
      subject: item.subject,
      conceptId: question.conceptId,
      difficulty,
      track,
      question,
    });
    if (pending.length >= 40) {
      stored += await insertQuestions(pending.splice(0, pending.length));
    }
  }
  if (pending.length > 0) stored += await insertQuestions(pending);
  const rows = await sql`SELECT payload->>'prompt' AS prompt FROM bank_questions WHERE track = ${track} AND id LIKE 'xq:%'`;
  const prompts = rows.map((row) => String(row.prompt ?? ''));
  const distinct = new Set(prompts.map((prompt) => banks.distinctExamPromptKey(prompt))).size;
  storedByExam[track] = { stored, total: rows.length, distinct, prompts };
  console.log(`exam ${track} stored=${stored} total=${rows.length} distinct=${distinct}`);
}

const bodySets = Object.fromEntries(
  banks.EXAM_BANK_IDS.map((track) => [
    track,
    new Set(storedByExam[track].prompts.map((prompt) => banks.examQuestionBodyKey(prompt))),
  ])
);
for (const track of banks.EXAM_BANK_IDS) {
  let shared = 0;
  for (const other of banks.EXAM_BANK_IDS) {
    if (other === track) continue;
    let count = 0;
    for (const key of bodySets[track]) if (bodySets[other].has(key)) count += 1;
    shared = Math.max(shared, count);
  }
  storedByExam[track].shared = shared;
  delete storedByExam[track].prompts;
}

const short = Object.entries(storedByExam).filter(
  ([, row]) => row.distinct < banks.EXAM_DISTINCT_FLOOR || row.shared > (banks.EXAM_SHARED_BODY_LIMIT ?? 0)
);
console.log(JSON.stringify({ storedByExam, short }, null, 2));
await server.close();
if (short.length > 0) process.exitCode = 1;
