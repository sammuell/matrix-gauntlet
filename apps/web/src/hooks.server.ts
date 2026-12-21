import type { Handle } from '@sveltejs/kit';
import { appClock, appStore } from '$lib/server/runtime.ts';
import { cookieOptions, playerOfForm, playerOfPage, SESSION_COOKIE } from '$lib/server/session.ts';

/** The daily page is the only one that needs a player; the privacy page and /health start no session. */
const PLAYED_PATH = '/';

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.playerId = undefined;
  if (event.url.pathname === PLAYED_PATH) {
    const playerOf = event.request.method === 'GET' ? playerOfPage : playerOfForm;
    const session = await playerOf(appStore(), event.cookies.get(SESSION_COOKIE), appClock()());
    event.locals.playerId = session.playerId;
    if (session.token !== undefined) event.cookies.set(SESSION_COOKIE, session.token, cookieOptions());
  }
  return resolve(event);
};
