import { afterEach, describe, expect, it } from 'vitest';
import {
  AUTH_RATE_LIMIT_MAX,
  canSignSessions,
  consumeAuthRateLimit,
  createSessionToken,
  getClientIp,
  getSessionSecret,
  hashPassword,
  isNativeAppOrigin,
  isProductionRuntime,
  nativeSessionToken,
  parseSessionFromReq,
  resetAuthRateLimitForTests,
  verifyPassword,
  verifySessionToken,
} from './_auth.js';

const ENV_KEYS = ['NODE_ENV', 'VERCEL_ENV', 'SESSION_SECRET', 'DATABASE_URL'] as const;

function snapshotEnv(): Record<(typeof ENV_KEYS)[number], string | undefined> {
  return {
    NODE_ENV: process.env.NODE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    SESSION_SECRET: process.env.SESSION_SECRET,
    DATABASE_URL: process.env.DATABASE_URL,
  };
}

function restoreEnv(prev: Record<(typeof ENV_KEYS)[number], string | undefined>): void {
  for (const key of ENV_KEYS) {
    if (prev[key] === undefined) delete process.env[key];
    else process.env[key] = prev[key];
  }
}

describe('AstroBubby Save-Progress Auth Crypto', () => {
  const originalEnv = snapshotEnv();

  afterEach(() => {
    restoreEnv(originalEnv);
    resetAuthRateLimitForTests();
  });

  it('hashes and verifies passwords with unique salts', () => {
    const h1 = hashPassword('orbit-star-42');
    const h2 = hashPassword('orbit-star-42');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('orbit-star-42', h1)).toBe(true);
    expect(verifyPassword('wrong-password', h1)).toBe(false);
  });

  it('signs and verifies session tokens and rejects tampering', () => {
    const token = createSessionToken('user-123', 'aarav_star');
    const payload = verifySessionToken(token);
    expect(payload?.id).toBe('user-123');
    expect(payload?.username).toBe('aarav_star');

    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it('refuses to sign or verify sessions in production without SESSION_SECRET', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.VERCEL_ENV;
    delete process.env.SESSION_SECRET;
    process.env.DATABASE_URL = 'postgresql://should-not-be-used-as-hmac-secret';

    expect(isProductionRuntime()).toBe(true);
    expect(getSessionSecret()).toBeNull();
    expect(canSignSessions()).toBe(false);
    expect(() => createSessionToken('user-123', 'aarav_star')).toThrow(/SESSION_SECRET/);
    expect(verifySessionToken('anything.sig')).toBeNull();
  });

  it('treats VERCEL_ENV=production the same as NODE_ENV=production for SESSION_SECRET', () => {
    process.env.NODE_ENV = 'development';
    process.env.VERCEL_ENV = 'production';
    process.env.SESSION_SECRET = '   ';
    process.env.DATABASE_URL = 'postgresql://should-not-be-used-as-hmac-secret';

    expect(isProductionRuntime()).toBe(true);
    expect(getSessionSecret()).toBeNull();
    expect(() => createSessionToken('user-123', 'aarav_star')).toThrow(/SESSION_SECRET/);
    expect(verifySessionToken('anything.sig')).toBeNull();
  });

  it('signs sessions in production when SESSION_SECRET is set', () => {
    process.env.NODE_ENV = 'production';
    process.env.SESSION_SECRET = 'prod-session-secret-value';
    delete process.env.DATABASE_URL;

    const token = createSessionToken('user-123', 'aarav_star');
    expect(verifySessionToken(token)?.username).toBe('aarav_star');
  });

  it('allows a non-production fallback secret when SESSION_SECRET is unset', () => {
    process.env.NODE_ENV = 'test';
    delete process.env.VERCEL_ENV;
    delete process.env.SESSION_SECRET;

    expect(isProductionRuntime()).toBe(false);
    expect(getSessionSecret()).toBe('astrobubby-dev-fallback-secret');
    const token = createSessionToken('user-123', 'aarav_star');
    expect(verifySessionToken(token)?.id).toBe('user-123');
  });

  it('reads the client IP from forwarding headers', () => {
    expect(getClientIp({ headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' } })).toBe('203.0.113.9');
    expect(getClientIp({ headers: { 'x-real-ip': '198.51.100.4' } })).toBe('198.51.100.4');
    expect(getClientIp({ headers: {}, socket: { remoteAddress: '127.0.0.1' } })).toBe('127.0.0.1');
  });

  it('rate-limits auth attempts per key and resets after the window', () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < AUTH_RATE_LIMIT_MAX; i += 1) {
      expect(consumeAuthRateLimit('auth:203.0.113.9', now).allowed).toBe(true);
    }
    const blocked = consumeAuthRateLimit('auth:203.0.113.9', now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    expect(consumeAuthRateLimit('auth:198.51.100.4', now).allowed).toBe(true);
    expect(consumeAuthRateLimit('auth:203.0.113.9', now + 10 * 60 * 1000).allowed).toBe(true);
  });

  it('accepts native app origins and bearer sessions without exposing tokens to the website', () => {
    expect(isNativeAppOrigin('https://localhost')).toBe(true);
    expect(isNativeAppOrigin('capacitor://localhost')).toBe(true);
    expect(isNativeAppOrigin('https://play.claycipher.com')).toBe(false);

    const token = createSessionToken('user-123', 'aarav_star');
    expect(parseSessionFromReq({ headers: { authorization: `Bearer ${token}` } } as never)?.username).toBe('aarav_star');
    expect(nativeSessionToken({ headers: { origin: 'https://localhost' } } as never, token)).toBe(token);
    expect(nativeSessionToken({ headers: { origin: 'https://play.claycipher.com' } } as never, token)).toBeUndefined();
  });
});
