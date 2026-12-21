/** What a player tells about a puzzle after answering it: a rating and unfolding the explanation (FR-023, FR-024). */

import { answerOf, explanationOf, type Play, type PuzzleAt } from './daily/play.ts';
import type { Store } from './store/store.ts';

/** "How hard was it?", from 1 (easy) to 5 (hard). */
export const RATING_RANGE = { min: 1, max: 5 } as const;

/** Stores or replaces the rating; false when the puzzle is not answered or the value is out of range. */
export async function submitRating(store: Store, play: Play, { puzzleId, value, at }: PuzzleAt & { readonly value: number }): Promise<boolean> {
  if (!Number.isInteger(value) || value < RATING_RANGE.min || value > RATING_RANGE.max || !answered(play, puzzleId)) return false;
  await store.rate({ playerId: play.playerId, puzzleId, value, at });
  return true;
}

/** The explanation of an answered puzzle, its view logged once; undefined when it may not be shown. */
export async function logExplanationView(store: Store, play: Play, { puzzleId, at }: PuzzleAt): Promise<string | undefined> {
  const explanation = explanationOf(play, puzzleId);
  if (explanation !== undefined) await store.viewExplanation({ playerId: play.playerId, puzzleId, dailySetId: play.set.id, at });
  return explanation;
}

function answered(play: Play, puzzleId: number): boolean {
  const position = play.set.puzzles.find((puzzle) => puzzle.puzzleId === puzzleId)?.position;
  return position !== undefined && answerOf(play, position) !== undefined;
}
