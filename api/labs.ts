import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyNativeCors, handleNativePreflight } from './_auth.js';
import { ensureSchema, getSql, isDbConfigured } from './_db.js';

const KINDS = new Set(['chem-balance', 'physics-force', 'rupee-shop', 'english-forge']);

interface StoredLab {
  id: string;
  contentKey: string;
  gradeMin: number;
  gradeMax: number;
  kind: string;
  lab: Record<string, unknown>;
}

function asInt(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isInteger(parsed) ? parsed : null;
}

function isStoredLab(value: unknown): value is StoredLab {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<StoredLab>;
  if (typeof row.id !== 'string' || row.id.length < 3 || row.id.length > 180) return false;
  if (typeof row.contentKey !== 'string' || !row.contentKey.startsWith('lc:')) return false;
  if (!asInt(row.gradeMin) || !asInt(row.gradeMax) || row.gradeMin! < 1 || row.gradeMax! > 12 || row.gradeMin! > row.gradeMax!) {
    return false;
  }
  if (typeof row.kind !== 'string' || !KINDS.has(row.kind)) return false;
  const lab = row.lab;
  if (!lab || typeof lab !== 'object') return false;
  if (lab.id !== row.id || lab.kind !== row.kind) return false;
  if (typeof lab.title !== 'string') return false;
  const grades = lab.grades;
  if (!Array.isArray(grades) || grades.length !== 2) return false;
  if (Number(grades[0]) !== row.gradeMin || Number(grades[1]) !== row.gradeMax) return false;
  return true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (handleNativePreflight(req, res)) return;
  applyNativeCors(req, res);

  if (!isDbConfigured()) {
    return res.status(200).json({ configured: false, labs: [], counts: [] });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      if (req.query.counts === '1') {
        const counts = [];
        for (let grade = 1; grade <= 12; grade += 1) {
          const rows = await sql`
            SELECT COUNT(*)::int AS count
            FROM bank_labs
            WHERE grade_min <= ${grade} AND grade_max >= ${grade}
          `;
          counts.push({ grade, count: Number(rows[0]?.count ?? 0) });
        }
        return res.status(200).json({ configured: true, counts });
      }

      const grade = asInt(req.query.grade);
      if (!grade || grade < 1 || grade > 12) {
        return res.status(400).json({ error: 'Missing grade' });
      }
      const rows = await sql`
        SELECT id, content_key, payload
        FROM bank_labs
        WHERE grade_min <= ${grade} AND grade_max >= ${grade}
        ORDER BY created_at ASC
      `;
      return res.status(200).json({
        configured: true,
        labs: rows.map((row) => ({
          id: String(row.id),
          contentKey: String(row.content_key),
          lab: row.payload,
        })),
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const incoming = Array.isArray(body.labs) ? body.labs.filter(isStoredLab).slice(0, 40) : [];
      let stored = 0;
      let reused = 0;
      for (const row of incoming) {
        const existing = await sql`
          SELECT id FROM bank_labs
          WHERE content_key = ${row.contentKey} OR id = ${row.id}
          LIMIT 1
        `;
        if (existing.length > 0) {
          reused += 1;
          continue;
        }
        const inserted = await sql`
          INSERT INTO bank_labs (id, content_key, grade_min, grade_max, kind, payload)
          VALUES (
            ${row.id},
            ${row.contentKey},
            ${row.gradeMin},
            ${row.gradeMax},
            ${row.kind},
            ${JSON.stringify(row.lab)}::jsonb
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
    console.error('Labs API error:', err);
    return res.status(500).json({ error: 'Lab bank unavailable' });
  }
}
