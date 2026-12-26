/** Where the daily page leads: always to the set of the play, also when today's is another one by now (FR-024, FR-027). */

import { dailyAddress } from '../../dailyAddress.ts';
import type { RequestedPage } from '../requests.ts';
import { viewOf, type Play } from './play.ts';

/** After an answer or a closed rating step; the page there shows the rating step while it is open. */
export function feedbackAddress({ set }: Play, position: number): string {
  return dailyAddress({ day: set.day, position });
}

/** After the feedback: the next puzzle, or the result. */
export function nextAddress({ set }: Play): string {
  return dailyAddress({ day: set.day });
}

/** A result has an address of its own, so a reload after the change keeps it; undefined when the page may stay. */
export function resultRedirect(play: Play, { requestedDay, requestedPosition }: RequestedPage): string | undefined {
  return requestedDay === undefined && viewOf(play, requestedPosition).kind === 'result' ? nextAddress(play) : undefined;
}
