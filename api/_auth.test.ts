import { describe, expect, it } from 'vitest';
import { createSessionToken, hashPassword, verifyPassword, verifySessionToken } from './_auth.js';

describe('AstroBubby Save-Progress Auth Crypto', () => {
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
});
