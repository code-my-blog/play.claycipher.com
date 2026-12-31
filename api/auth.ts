import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  applyAuthRateLimit,
  canSignSessions,
  clearSessionCookie,
  createSessionToken,
  handleNativePreflight,
  hashPassword,
  nativeSessionToken,
  parseSessionFromReq,
  setSessionCookie,
  verifyPassword,
} from './_auth.js';
import { ensureSchema, getSql, isDbConfigured } from './_db.js';

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,24}$/;

function isAuthReady(): boolean {
  return isDbConfigured() && canSignSessions();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (handleNativePreflight(req, res)) return;

  if (!isAuthReady()) {
    return res.status(200).json({
      configured: false,
      user: null,
      progress: null,
    });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const session = parseSessionFromReq(req);
      if (!session) {
        return res.status(200).json({ configured: true, user: null, progress: null });
      }
      const rows = await sql`
        SELECT state_json FROM player_progress WHERE account_id = ${session.id} LIMIT 1
      `;
      return res.status(200).json({
        configured: true,
        user: { id: session.id, username: session.username },
        progress: rows[0]?.state_json ?? null,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const action = body.action as string;

    if (action === 'logout') {
      clearSessionCookie(res);
      return res.status(200).json({ ok: true });
    }

    if (action === 'register' || action === 'login' || action === 'delete') {
      if (!applyAuthRateLimit(req, res)) return;
    }

    if (action === 'delete') {
      const session = parseSessionFromReq(req);
      if (!session) {
        return res.status(401).json({ error: 'Not signed in' });
      }
      const password = String(body.password || '');
      const rows = await sql`
        SELECT id, password_hash
        FROM explorer_accounts
        WHERE id = ${session.id}
        LIMIT 1
      `;
      const acct = rows[0];
      if (!acct || !verifyPassword(password, String(acct.password_hash))) {
        return res.status(401).json({ error: 'Enter your password to delete this account.' });
      }

      await sql`DELETE FROM explorer_accounts WHERE id = ${session.id}`;
      clearSessionCookie(res);
      return res.status(200).json({ ok: true, configured: true, user: null, progress: null });
    }

    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({
        error: 'Username must be 3–24 characters using letters, numbers, underscores, or hyphens.',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    if (action === 'register') {
      const existing = await sql`
        SELECT id FROM explorer_accounts WHERE lower(username) = lower(${username}) LIMIT 1
      `;
      if (existing.length > 0) {
        return res.status(409).json({ error: 'That explorer username is already taken. Try another!' });
      }

      const id = crypto.randomUUID();
      const pwHash = hashPassword(password);
      const parentEmail = body.parentEmail ? String(body.parentEmail).trim().slice(0, 120) : null;

      await sql`
        INSERT INTO explorer_accounts (id, username, password_hash, parent_email)
        VALUES (${id}, ${username}, ${pwHash}, ${parentEmail})
      `;

      if (body.initialProgress && typeof body.initialProgress === 'object') {
        await sql`
          INSERT INTO player_progress (account_id, state_json)
          VALUES (${id}, ${JSON.stringify(body.initialProgress)}::jsonb)
          ON CONFLICT (account_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = now()
        `;
      }

      const token = createSessionToken(id, username);
      setSessionCookie(res, token);
      return res.status(201).json({
        configured: true,
        user: { id, username },
        progress: body.initialProgress ?? null,
        token: nativeSessionToken(req, token),
      });
    }

    if (action === 'login') {
      const rows = await sql`
        SELECT id, username, password_hash
        FROM explorer_accounts
        WHERE lower(username) = lower(${username})
        LIMIT 1
      `;
      const acct = rows[0];
      if (!acct || !verifyPassword(password, String(acct.password_hash))) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }

      const progRows = await sql`
        SELECT state_json FROM player_progress WHERE account_id = ${acct.id} LIMIT 1
      `;
      const token = createSessionToken(String(acct.id), String(acct.username));
      setSessionCookie(res, token);
      return res.status(200).json({
        configured: true,
        user: { id: String(acct.id), username: String(acct.username) },
        progress: progRows[0]?.state_json ?? null,
        token: nativeSessionToken(req, token),
      });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (err) {
    console.error('Auth API error:', err);
    return res.status(500).json({ error: 'Unable to reach Save Progress service right now.' });
  }
}
