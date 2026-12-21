import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { cookieOptions, newToken, resolveSession, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, tokenHash } from '../src/lib/server/session.ts';

const AT = new Date('2027-01-04T08:00:00Z');

describe('session', () => {
  it('makes a token of 32 random bytes in base64url', () => {
    const token = newToken();
    assert.match(token, /^[A-Za-z0-9_-]{43}$/);
    assert.notEqual(newToken(), token);
  });

  it('stores only the SHA-256 of the token', () => {
    assert.equal(tokenHash('abc'), createHash('sha256').update('abc').digest('hex'));
  });

  it('sets the one technical cookie of the contract', () => {
    assert.equal(SESSION_COOKIE, 'mg_session');
    assert.deepEqual(cookieOptions(), { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: SESSION_MAX_AGE_SECONDS });
    assert.equal(SESSION_MAX_AGE_SECONDS, 31536000);
  });

  it('starts a new player on a page load without a known cookie, and records the visit', async () => {
    const store = new MemoryStore();
    const resolved = await resolveSession(store, { token: undefined, pageLoad: true }, AT);
    assert.ok(resolved.playerId !== undefined && resolved.token !== undefined);
    assert.equal(await store.touchSession(tokenHash(resolved.token), AT), resolved.playerId);
    assert.deepEqual(await store.visitorsOn('2027-01-04'), [resolved.playerId]);
    const unknown = await resolveSession(store, { token: 'forged', pageLoad: true }, AT);
    assert.notEqual(unknown.playerId, resolved.playerId);
  });

  it('finds the player again by the cookie and renews it', async () => {
    const store = new MemoryStore();
    const first = await resolveSession(store, { token: undefined, pageLoad: true }, AT);
    const again = await resolveSession(store, { token: first.token, pageLoad: true }, AT);
    assert.deepEqual(again, first);
  });

  it('starts no player for a form sent without a cookie: cookies are blocked, nothing is stored', async () => {
    const store = new MemoryStore();
    assert.deepEqual(await resolveSession(store, { token: undefined, pageLoad: false }, AT), { playerId: undefined, token: undefined });
    assert.deepEqual(await store.visitorsOn('2027-01-04'), []);
  });
});
