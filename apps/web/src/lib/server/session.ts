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

export interface ResolvedSession {
  readonly playerId: number | undefined;
  /** The token to set in the cookie, renewed or new. */
  readonly token: string | undefined;
}

/** A page load: the player of a known cookie, else a new player with a new token. */
export async function playerOfPage(store: Store, token: string | undefined, now: Date): Promise<ResolvedSession> {
  const known = await playerOfForm(store, token, now);
  if (known.playerId !== undefined) return known;
  const fresh = newToken();
  const playerId = await store.createPlayer(now);
  await store.createSession(tokenHash(fresh), playerId, now);
  return visited(store, { playerId, token: fresh }, now);
}

/** A form: only the player of a known cookie; a form without one means cookies are blocked, so nothing is stored. */
export async function playerOfForm(store: Store, token: string | undefined, now: Date): Promise<ResolvedSession> {
  const unknown = { playerId: undefined, token: undefined };
  if (token === undefined) return unknown;
  const playerId = await store.touchSession(tokenHash(token), now);
  return playerId === undefined ? unknown : visited(store, { playerId, token }, now);
}

async function visited(store: Store, session: { readonly playerId: number; readonly token: string }, now: Date): Promise<ResolvedSession> {
  await store.recordVisit(session.playerId, zurichDay(now));
  return session;
}
