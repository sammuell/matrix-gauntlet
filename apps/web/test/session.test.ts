import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { cookieOptions, newToken, playerOfForm, playerOfPage, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, tokenHash } from '../src/lib/server/session.ts';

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
    const resolved = await playerOfPage(store, undefined, AT);
    assert.ok(resolved.playerId !== undefined && resolved.token !== undefined);
    assert.equal(await store.touchSession(tokenHash(resolved.token), AT), resolved.playerId);
    assert.deepEqual(await store.visitorsOn('2027-01-04'), [resolved.playerId]);
    const unknown = await playerOfPage(store, 'forged', AT);
    assert.notEqual(unknown.playerId, resolved.playerId);
  });

  it('finds the player again by the cookie and renews it', async () => {
    const store = new MemoryStore();
    const first = await playerOfPage(store, undefined, AT);
    const again = await playerOfPage(store, first.token, AT);
    assert.deepEqual(again, first);
  });

  it('finds the player of a form by the cookie and renews it', async () => {
    const store = new MemoryStore();
    const first = await playerOfPage(store, undefined, AT);
    assert.deepEqual(await playerOfForm(store, first.token, AT), first);
  });

  it('starts no player for a form sent without a cookie: cookies are blocked, nothing is stored', async () => {
    const store = new MemoryStore();
    assert.deepEqual(await playerOfForm(store, undefined, AT), { playerId: undefined, token: undefined });
    assert.deepEqual(await playerOfForm(store, 'forged', AT), { playerId: undefined, token: undefined });
    assert.deepEqual(await store.visitorsOn('2027-01-04'), []);
  });
});
