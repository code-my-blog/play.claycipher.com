import type { VercelRequest, VercelResponse } from '@vercel/node';
import { canSignSessions, handleNativePreflight, parseSessionFromReq } from './_auth.js';
import { ensureSchema, getSql, isDbConfigured } from './_db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (handleNativePreflight(req, res)) return;

  if (!isDbConfigured() || !canSignSessions()) {
    return res.status(200).json({ configured: false, saved: false });
  }

  if (req.method !== 'PUT') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = parseSessionFromReq(req);
  if (!session) {
    return res.status(401).json({ error: 'Not signed in' });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const state = body.progress;

    if (!state || typeof state !== 'object') {
      return res.status(400).json({ error: 'Missing progress payload' });
    }

    await sql`
      INSERT INTO player_progress (account_id, state_json, updated_at)
      VALUES (${session.id}, ${JSON.stringify(state)}::jsonb, now())
      ON CONFLICT (account_id)
      DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = now()
    `;

    return res.status(200).json({ configured: true, saved: true });
  } catch (err) {
    console.error('Progress API error:', err);
    return res.status(500).json({ error: 'Could not save progress right now.' });
  }
}
