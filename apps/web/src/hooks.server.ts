import type { Handle } from '@sveltejs/kit';
import { appClock, appStore } from '$lib/server/runtime.ts';
import { cookieOptions, resolveSession, SESSION_COOKIE } from '$lib/server/session.ts';

/** The daily page is the only one that needs a player; the privacy page and /health start no session. */
const PLAYED_PATH = '/';

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.playerId = undefined;
  if (event.url.pathname === PLAYED_PATH) {
    const session = await resolveSession(appStore(), { token: event.cookies.get(SESSION_COOKIE), pageLoad: event.request.method === 'GET' }, appClock()());
    event.locals.playerId = session.playerId;
    if (session.token !== undefined) event.cookies.set(SESSION_COOKIE, session.token, cookieOptions());
  }
  return resolve(event);
};
