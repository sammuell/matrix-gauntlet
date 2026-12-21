/** What `/health` answers: the server runs, and whether it reaches its database, never why not (FR-002). */

export type Health = { readonly ok: true; readonly database: 'reachable' | 'unreachable' };

/** Long enough for a slow connection, short enough that a monitor gets an answer. */
export const PING_TIMEOUT_MS = 3000;

export async function healthOf(ping: () => Promise<void>, timeoutMs = PING_TIMEOUT_MS): Promise<Health> {
  return { ok: true, database: (await reached(ping, timeoutMs)) ? 'reachable' : 'unreachable' };
}

async function reached(ping: () => Promise<void>, timeoutMs: number): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  try {
    return await Promise.race([ping().then(() => true), timeout]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
