/** What a player tells about a puzzle after answering it: a rating or a skip on the rating step, either with a comment, and unfolding the explanation (FR-023, FR-010). */

import { answerOf, type Play, type PuzzleAt } from './daily/play.ts';
import { isTooLong } from './comments.ts';
import { dailyFeedback, runFeedback } from './feedbackAccess.ts';
import type { Unfolded } from '../explanationBlocks.ts';
import { puzzleExplanation } from './explanation.ts';
import type { RunState } from './run/runPlay.ts';
import type { AttemptBase } from './store/runStore.ts';
import type { Attempt, Store } from './store/store.ts';

/** "How hard was it?", from 1 (easy) to 5 (hard). */
export const RATING_RANGE = { min: 1, max: 5 } as const;
/** The grades a player can give. */
export const RATING_SCALE: readonly number[] = Array.from({ length: RATING_RANGE.max - RATING_RANGE.min + 1 }, (_, index) => RATING_RANGE.min + index);

/** done: the rating step is closed, now or by an earlier rating or skip, so the feedback at the position follows. */
export type RatingStepOutcome = { readonly kind: 'done'; readonly position: number } | { readonly kind: 'refused' };

const REFUSED: RatingStepOutcome = { kind: 'refused' };

export interface Skip {
  /** Empty or undefined: none. */
  readonly comment?: string | undefined;
  readonly at: Date;
}

export interface Grade extends Skip {
  readonly value: number;
}

/**
 * Closes the rating step of an answered attempt with a grade; grade and comment are stored only by the request that
 * closed the step (research 5). False, with the step left open, when the value is no grade or the comment too long.
 */
export async function rateAttempt(store: Store, attempt: AttemptBase, { value, comment = '', at }: Grade): Promise<boolean> {
  if (!isGrade(value) || isTooLong(comment)) return false;
  if (await store.finishRatingStep(attempt.id, at)) {
    await store.rate({ playerId: attempt.playerId, puzzleId: attempt.puzzleId, value, at });
    await storeComment(store, attempt, { text: comment, at });
  }
  return true;
}

/** Closes the rating step of an answered attempt without a rating; false when the comment is too long. */
export async function skipAttempt(store: Store, attempt: AttemptBase, { comment = '', at }: Skip): Promise<boolean> {
  if (isTooLong(comment)) return false;
  if (await store.finishRatingStep(attempt.id, at)) await storeComment(store, attempt, { text: comment, at });
  return true;
}

export async function rate(store: Store, play: Play, { puzzleId, ...grade }: PuzzleAt & Grade): Promise<RatingStepOutcome> {
  const answered = answeredAttempt(play, puzzleId);
  if (answered === undefined || !(await rateAttempt(store, answered.attempt, grade))) return REFUSED;
  return { kind: 'done', position: answered.position };
}

export async function skipRating(store: Store, play: Play, { puzzleId, ...skip }: PuzzleAt & Skip): Promise<RatingStepOutcome> {
  const answered = answeredAttempt(play, puzzleId);
  if (answered === undefined || !(await skipAttempt(store, answered.attempt, skip))) return REFUSED;
  return { kind: 'done', position: answered.position };
}

/** The explanation of a puzzle whose rating step is done, its view logged once; undefined when it may not be shown. */
export async function logExplanationView(store: Store, play: Play, { puzzleId, at }: PuzzleAt): Promise<Unfolded | undefined> {
  const puzzle = dailyFeedback(play, puzzleId) === undefined ? undefined : await store.storedPuzzle(puzzleId);
  if (puzzle === undefined) return undefined;
  await store.viewExplanation({ playerId: play.playerId, puzzleId, dailySetId: play.set.id, at });
  return puzzleExplanation(puzzle);
}

/** The same for a puzzle of the player's run. */
export async function logRunExplanationView(store: Store, state: RunState, { puzzleId, at }: PuzzleAt): Promise<Unfolded | undefined> {
  const attempt = runFeedback(state, puzzleId);
  const puzzle = attempt === undefined ? undefined : await store.storedPuzzle(puzzleId);
  if (attempt === undefined || puzzle === undefined) return undefined;
  await store.viewExplanation({ playerId: attempt.playerId, puzzleId, dailySetId: null, at });
  return puzzleExplanation(puzzle);
}

/** The first text of the attempt: the step was open until now, so there is none to remove. */
async function storeComment(store: Store, attempt: AttemptBase, { text, at }: { readonly text: string; readonly at: Date }): Promise<void> {
  if (text !== '') await store.writeComment({ attemptId: attempt.id, text, at });
}

function isGrade(value: number): boolean {
  return Number.isInteger(value) && value >= RATING_RANGE.min && value <= RATING_RANGE.max;
}

function answeredAttempt(play: Play, puzzleId: number): { readonly attempt: Attempt; readonly position: number } | undefined {
  const position = play.set.puzzles.find((puzzle) => puzzle.puzzleId === puzzleId)?.position;
  const attempt = position === undefined ? undefined : answerOf(play, position);
  return attempt === undefined || position === undefined ? undefined : { attempt, position };
}
