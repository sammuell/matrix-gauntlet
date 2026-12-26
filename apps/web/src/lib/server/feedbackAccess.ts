/**
 * Whose feedback a player may see: an answered attempt of their own whose rating step is done. The explanation and the
 * comment are given only there (specs/016-puzzle-comments/research.md 10).
 */

import { answerOf, type Play } from './daily/play.ts';
import type { RunState } from './run/runPlay.ts';
import type { RunAttempt } from './store/runStore.ts';
import type { Attempt } from './store/store.ts';

export function dailyFeedback(play: Play, puzzleId: number): Attempt | undefined {
  const position = play.set.puzzles.find((puzzle) => puzzle.puzzleId === puzzleId)?.position;
  const attempt = position === undefined ? undefined : answerOf(play, position);
  return attempt === undefined || attempt.ratingStepDoneAt === null ? undefined : attempt;
}

/** An expired run shows no feedback. */
export function runFeedback({ run, attempts }: RunState, puzzleId: number): RunAttempt | undefined {
  if (run === undefined || run.outcome === 'expired') return undefined;
  return attempts.find((attempt) => attempt.puzzleId === puzzleId && attempt.ratingStepDoneAt !== null);
}
