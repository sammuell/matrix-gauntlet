/** The time left of a puzzle, counted from what the server said, not from the device's clock (research 4). */

import { formatDuration, MS_PER_SECOND } from './duration.ts';


export function remainingAfter(atLoadMs: number, elapsedMs: number): number {
  return Math.max(0, atLoadMs - elapsedMs);
}

/** Rounded up, so 0:00 shows only once no time is left. */
export function clockText(remainingMs: number): string {
  return formatDuration(Math.ceil(remainingMs / MS_PER_SECOND));
}
