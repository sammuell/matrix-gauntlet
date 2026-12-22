/**
 * The rules of the run and everything derived from its attempts (specs/009-gauntlet-run/data-model.md). The one
 * table that ties the run to levels (constitution VI).
 */

import { MS_PER_HOUR, MS_PER_SECOND } from '../../duration.ts';
import type { Run, RunAttempt, RunOutcome } from '../store/runStore.ts';

export const LIVES = 3;
export const TOP_LEVEL = 10;
/** Seconds per level I–X; starting values, to be tuned from the logged solve times. */
export const TIME_LIMITS_SECONDS: readonly number[] = [60, 75, 85, 100, 115, 125, 140, 155, 165, 180];
/** How late an answer may arrive, for the network. */
export const ANSWER_ALLOWANCE_SECONDS = 2;
export const RUN_EXPIRY_HOURS = 24;
/** Active puzzles per level. */
export const POOL_SIZE = 30;

const correctCount = (attempts: readonly RunAttempt[]): number => attempts.filter((attempt) => attempt.correct === true).length;

/** A wrong answer or a timeout. */
const isMiss = (attempt: RunAttempt): boolean => attempt.answeredAt !== null && attempt.correct !== true;

export function livesLeft(attempts: readonly RunAttempt[]): number {
  return LIVES - attempts.filter(isMiss).length;
}

/** The level of the next puzzle, or of the last one once the run has ended. */
export function levelOf(attempts: readonly RunAttempt[]): number {
  return Math.min(1 + correctCount(attempts), TOP_LEVEL);
}

/** The puzzle just missed, if the last answer was a miss: the next puzzle has another novelty. */
export function missedPuzzleId(attempts: readonly RunAttempt[]): number | undefined {
  const last = attempts.findLast((attempt) => attempt.answeredAt !== null);
  return last !== undefined && isMiss(last) ? last.puzzleId : undefined;
}

/** How the answers so far end the run, if they do. */
export function outcomeAfter(attempts: readonly RunAttempt[]): RunOutcome | undefined {
  if (correctCount(attempts) >= TOP_LEVEL) return 'won';
  return livesLeft(attempts) <= 0 ? 'failed' : undefined;
}

/** The solve time: per puzzle from first shown to the answer; feedback and rating steps do not count. */
export function totalSeconds(attempts: readonly RunAttempt[]): number {
  const milliseconds = attempts.reduce((sum, { servedAt, answeredAt }) => sum + (answeredAt === null ? 0 : answeredAt.getTime() - servedAt.getTime()), 0);
  return Math.round(milliseconds / MS_PER_SECOND);
}

/** When the time limit of the attempt ends: the limit of the level it was served on. */
export function deadlineOf(attempts: readonly RunAttempt[], { position, servedAt }: RunAttempt): Date {
  const level = levelOf(attempts.filter((attempt) => attempt.position < position));
  return new Date(servedAt.getTime() + (TIME_LIMITS_SECONDS[level - 1] ?? 0) * MS_PER_SECOND);
}

export function hasTimedOut(attempts: readonly RunAttempt[], attempt: RunAttempt, now: Date): boolean {
  return now >= deadlineOf(attempts, attempt);
}

/** Too late for an answer to arrive, the allowance for the network included. */
export function isLate(attempts: readonly RunAttempt[], attempt: RunAttempt, now: Date): boolean {
  return now.getTime() > deadlineOf(attempts, attempt).getTime() + ANSWER_ALLOWANCE_SECONDS * MS_PER_SECOND;
}

export function expiryOf({ lastActionAt }: Pick<Run, 'lastActionAt'>): Date {
  return new Date(lastActionAt.getTime() + RUN_EXPIRY_HOURS * MS_PER_HOUR);
}

export function isExpired(run: Pick<Run, 'lastActionAt'>, now: Date): boolean {
  return now > expiryOf(run);
}
