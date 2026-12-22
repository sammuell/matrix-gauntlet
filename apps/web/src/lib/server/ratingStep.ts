/** The rating step of an attempt, daily or run (FR-008–FR-012 of slice 2's answer flow). */

import type { Attempt } from './store/store.ts';

/** Answered, or timed out, and neither rated nor skipped: nothing may tell the player how it went. */
export function isRatingOpen(attempt: Pick<Attempt, 'answeredAt' | 'ratingStepDoneAt'> | undefined): boolean {
  return attempt !== undefined && attempt.answeredAt !== null && attempt.ratingStepDoneAt === null;
}
