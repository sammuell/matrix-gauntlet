/** Run attempts for tests of the rules, one per outcome. */

import type { RunAttempt } from '../../src/lib/server/store/runStore.ts';

export const SERVED = new Date('2027-01-05T08:00:00.000Z');

export function after(seconds: number, from = SERVED): Date {
  return new Date(from.getTime() + seconds * 1000);
}

function attempt(position: number, change: Partial<RunAttempt>): RunAttempt {
  return { id: position, playerId: 1, puzzleId: 100 + position, runId: 1, position, servedAt: SERVED, answeredAt: null, option: null, correct: null, timedOut: false, ratingStepDoneAt: null, ...change };
}

export const open = (position: number) => attempt(position, {});
export const correct = (position: number, seconds = 10) => attempt(position, { answeredAt: after(seconds), option: 1, correct: true });
export const wrong = (position: number, seconds = 10) => attempt(position, { answeredAt: after(seconds), option: 0, correct: false });
