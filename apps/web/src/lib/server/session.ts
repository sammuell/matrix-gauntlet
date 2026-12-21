/**
 * The session behind the one technical cookie (FR-013, FR-028, research 5): a random token in the cookie, only its
 * SHA-256 in the store, pointing to an anonymous player.
 */

import { createHash, randomBytes } from 'node:crypto';
import { zurichDay } from './clock.ts';
import type { Store } from './store/store.ts';

export const SESSION_COOKIE = 'mg_session';
/** One year, renewed on every visit. */
export const SESSION_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;
const TOKEN_BYTES = 32;

export function newToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

export function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function cookieOptions() {
  return { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: SESSION_MAX_AGE_SECONDS } as const;
}

export interface SessionRequest {
  readonly token: string | undefined;
  /** A page load may start a player; a form sent without a known cookie may not (cookies blocked). */
  readonly pageLoad: boolean;
}

export interface ResolvedSession {
  readonly playerId: number | undefined;
  /** The token to set in the cookie, renewed or new. */
  readonly token: string | undefined;
}

export async function resolveSession(store: Store, { token, pageLoad }: SessionRequest, now: Date): Promise<ResolvedSession> {
  const known = token === undefined ? undefined : await store.touchSession(tokenHash(token), now);
  if (known !== undefined) return visited(store, known, token, now);
  if (!pageLoad) return { playerId: undefined, token: undefined };
  const fresh = newToken();
  const playerId = await store.createPlayer(now);
  await store.createSession(tokenHash(fresh), playerId, now);
  return visited(store, playerId, fresh, now);
}

async function visited(store: Store, playerId: number, token: string | undefined, now: Date): Promise<ResolvedSession> {
  await store.recordVisit(playerId, zurichDay(now));
  return { playerId, token };
}
