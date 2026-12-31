import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const COOKIE_NAME = 'astrobubby_session';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days
const DEV_FALLBACK_SECRET = 'astrobubby-dev-fallback-secret';

export const AUTH_RATE_LIMIT_MAX = 10;
export const AUTH_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
}

export function getSessionSecret(): string | null {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;
  if (isProductionRuntime()) return null;
  return DEV_FALLBACK_SECRET;
}

export function canSignSessions(): boolean {
  return getSessionSecret() !== null;
}

function requireSessionSecret(): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('SESSION_SECRET must be set in production');
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export interface SessionPayload {
  id: string;
  username: string;
  exp: number;
}

export function createSessionToken(id: string, username: string): string {
  const payload: SessionPayload = {
    id,
    username,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', requireSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.id || !parsed.username || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

const NATIVE_APP_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
]);

export function requestOrigin(req: Pick<VercelRequest, 'headers'>): string | null {
  const origin = req.headers.origin;
  const value = Array.isArray(origin) ? origin[0] : origin;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function isNativeAppOrigin(origin: string | null): boolean {
  return Boolean(origin && NATIVE_APP_ORIGINS.has(origin));
}

export function applyNativeCors(req: VercelRequest, res: VercelResponse): boolean {
  const origin = requestOrigin(req);
  if (!isNativeAppOrigin(origin) || !origin) return false;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
  res.setHeader('Vary', 'Origin');
  return true;
}

export function handleNativePreflight(req: VercelRequest, res: VercelResponse): boolean {
  applyNativeCors(req, res);
  if (req.method !== 'OPTIONS') return false;
  res.status(204).end();
  return true;
}

export function nativeSessionToken(req: VercelRequest, token: string): string | undefined {
  return isNativeAppOrigin(requestOrigin(req)) ? token : undefined;
}

function bearerToken(req: VercelRequest): string | undefined {
  const header = req.headers.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  if (typeof value !== 'string') return undefined;
  const match = value.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || undefined;
}

export function parseSessionFromReq(req: VercelRequest): SessionPayload | null {
  const fromBearer = verifySessionToken(bearerToken(req));
  if (fromBearer) return fromBearer;
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const cookies = Object.fromEntries(
    cookieHeader.split(';').map((pair) => {
      const idx = pair.indexOf('=');
      if (idx === -1) return [pair.trim(), ''];
      return [pair.slice(0, idx).trim(), decodeURIComponent(pair.slice(idx + 1).trim())];
    })
  );
  return verifySessionToken(cookies[COOKIE_NAME]);
}

export function setSessionCookie(res: VercelResponse, token: string): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SEC}${secure}`
  );
}

export function clearSessionCookie(res: VercelResponse): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}

export function getClientIp(req: Pick<VercelRequest, 'headers'> & { socket?: { remoteAddress?: string } }): string {
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedValue = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof forwardedValue === 'string' && forwardedValue.trim()) {
    return forwardedValue.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  const realIpValue = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof realIpValue === 'string' && realIpValue.trim()) {
    return realIpValue.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function consumeAuthRateLimit(
  key: string,
  now = Date.now(),
  limit = AUTH_RATE_LIMIT_MAX,
  windowMs = AUTH_RATE_LIMIT_WINDOW_MS
): { allowed: boolean; retryAfterSec: number } {
  if (rateLimitBuckets.size > 5000) {
    for (const [bucketKey, entry] of rateLimitBuckets) {
      if (now >= entry.resetAt) rateLimitBuckets.delete(bucketKey);
    }
  }

  const entry = rateLimitBuckets.get(key);
  if (!entry || now >= entry.resetAt) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetAuthRateLimitForTests(): void {
  rateLimitBuckets.clear();
}

export function applyAuthRateLimit(req: VercelRequest, res: VercelResponse): boolean {
  const result = consumeAuthRateLimit(`auth:${getClientIp(req)}`);
  if (result.allowed) return true;
  res.setHeader('Retry-After', String(result.retryAfterSec));
  res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
  return false;
}
