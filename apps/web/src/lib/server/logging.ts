/** What a player tells about a puzzle after answering it: a rating or a skip on the rating step, and unfolding the explanation (FR-023, FR-010). */

import { answerOf, explanationOf, type Play, type PuzzleAt } from './daily/play.ts';
import type { Attempt, Store } from './store/store.ts';

/** "How hard was it?", from 1 (easy) to 5 (hard). */
export const RATING_RANGE = { min: 1, max: 5 } as const;

/** done: the rating step is closed, now or by an earlier rating or skip, so the feedback at the position follows. */
export type RatingStepOutcome = { readonly kind: 'done'; readonly position: number } | { readonly kind: 'refused' };

const REFUSED: RatingStepOutcome = { kind: 'refused' };

/** Closes the rating step with a grade; the grade is stored only by the request that closed the step (research 5). */
export async function rate(store: Store, play: Play, { puzzleId, value, at }: PuzzleAt & { readonly value: number }): Promise<RatingStepOutcome> {
  const answered = answeredAttempt(play, puzzleId);
  if (answered === undefined || !isGrade(value)) return REFUSED;
  if (await store.finishRatingStep(answered.attempt.id, at)) await store.rate({ playerId: play.playerId, puzzleId, value, at });
  return { kind: 'done', position: answered.position };
}

/** Closes the rating step without a rating. */
export async function skipRating(store: Store, play: Play, { puzzleId, at }: PuzzleAt): Promise<RatingStepOutcome> {
  const answered = answeredAttempt(play, puzzleId);
  if (answered === undefined) return REFUSED;
  await store.finishRatingStep(answered.attempt.id, at);
  return { kind: 'done', position: answered.position };
}

/** The explanation of a puzzle whose rating step is done, its view logged once; undefined when it may not be shown. */
export async function logExplanationView(store: Store, play: Play, { puzzleId, at }: PuzzleAt): Promise<string | undefined> {
  const explanation = explanationOf(play, puzzleId);
  if (explanation !== undefined) await store.viewExplanation({ playerId: play.playerId, puzzleId, dailySetId: play.set.id, at });
  return explanation;
}

function isGrade(value: number): boolean {
  return Number.isInteger(value) && value >= RATING_RANGE.min && value <= RATING_RANGE.max;
}

function answeredAttempt(play: Play, puzzleId: number): { readonly attempt: Attempt; readonly position: number } | undefined {
  const position = play.set.puzzles.find((puzzle) => puzzle.puzzleId === puzzleId)?.position;
  const attempt = position === undefined ? undefined : answerOf(play, position);
  return attempt === undefined || position === undefined ? undefined : { attempt, position };
}
