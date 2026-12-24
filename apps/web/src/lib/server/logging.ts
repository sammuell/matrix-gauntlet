/** What a player tells about a puzzle after answering it: a rating or a skip on the rating step, and unfolding the explanation (FR-023, FR-010). */

import { answerOf, type Play, type PuzzleAt } from './daily/play.ts';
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

export interface Grade {
  readonly value: number;
  readonly at: Date;
}

/**
 * Closes the rating step of an answered attempt with a grade; the grade is stored only by the request that closed
 * the step (research 5). False when the value is no grade.
 */
export async function rateAttempt(store: Store, attempt: AttemptBase, { value, at }: Grade): Promise<boolean> {
  if (!isGrade(value)) return false;
  if (await store.finishRatingStep(attempt.id, at)) await store.rate({ playerId: attempt.playerId, puzzleId: attempt.puzzleId, value, at });
  return true;
}

/** Closes the rating step of an answered attempt without a rating. */
export async function skipAttempt(store: Store, attempt: AttemptBase, at: Date): Promise<boolean> {
  await store.finishRatingStep(attempt.id, at);
  return true;
}

export async function rate(store: Store, play: Play, { puzzleId, value, at }: PuzzleAt & Grade): Promise<RatingStepOutcome> {
  const answered = answeredAttempt(play, puzzleId);
  if (answered === undefined || !(await rateAttempt(store, answered.attempt, { value, at }))) return REFUSED;
  return { kind: 'done', position: answered.position };
}

export async function skipRating(store: Store, play: Play, { puzzleId, at }: PuzzleAt): Promise<RatingStepOutcome> {
  const answered = answeredAttempt(play, puzzleId);
  if (answered === undefined) return REFUSED;
  await skipAttempt(store, answered.attempt, at);
  return { kind: 'done', position: answered.position };
}

/** The explanation of a puzzle whose rating step is done, its view logged once; undefined when it may not be shown. */
export async function logExplanationView(store: Store, play: Play, { puzzleId, at }: PuzzleAt): Promise<Unfolded | undefined> {
  const answered = answeredAttempt(play, puzzleId);
  const puzzle = answered === undefined || answered.attempt.ratingStepDoneAt === null ? undefined : await store.storedPuzzle(puzzleId);
  if (puzzle === undefined) return undefined;
  await store.viewExplanation({ playerId: play.playerId, puzzleId, dailySetId: play.set.id, at });
  return puzzleExplanation(puzzle);
}

/** The same for a puzzle of the player's run; an expired run shows no feedback, so no explanation either. */
export async function logRunExplanationView(store: Store, { run, attempts }: RunState, { puzzleId, at }: PuzzleAt): Promise<Unfolded | undefined> {
  const attempt = attempts.find((served) => served.puzzleId === puzzleId);
  if (run === undefined || run.outcome === 'expired' || attempt === undefined || attempt.ratingStepDoneAt === null) return undefined;
  const puzzle = await store.storedPuzzle(puzzleId);
  if (puzzle === undefined) return undefined;
  await store.viewExplanation({ playerId: run.playerId, puzzleId, dailySetId: null, at });
  return puzzleExplanation(puzzle);
}

function isGrade(value: number): boolean {
  return Number.isInteger(value) && value >= RATING_RANGE.min && value <= RATING_RANGE.max;
}

function answeredAttempt(play: Play, puzzleId: number): { readonly attempt: Attempt; readonly position: number } | undefined {
  const position = play.set.puzzles.find((puzzle) => puzzle.puzzleId === puzzleId)?.position;
  const attempt = position === undefined ? undefined : answerOf(play, position);
  return attempt === undefined || position === undefined ? undefined : { attempt, position };
}
