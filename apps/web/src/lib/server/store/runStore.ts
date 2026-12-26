/**
 * What the store keeps for the run: runs, their attempts, what a player has seen, and the pool the run draws from
 * (specs/009-gauntlet-run/data-model.md). `Store` extends it.
 */

import type { Day } from '../clock.ts';

export type RunOutcome = 'won' | 'failed' | 'expired';

export interface Run {
  readonly id: number;
  readonly playerId: number;
  readonly startedAt: Date;
  readonly lastActionAt: Date;
  readonly endedAt: Date | null;
  /** Null while the run is in progress, and for one that was never read again after it was left. */
  readonly outcome: RunOutcome | null;
}

/** A puzzle served to a player and, once given or timed out, the answer. */
export interface AttemptBase {
  readonly id: number;
  readonly playerId: number;
  readonly puzzleId: number;
  readonly servedAt: Date;
  readonly answeredAt: Date | null;
  readonly option: number | null;
  readonly correct: boolean | null;
  readonly timedOut: boolean;
  /** When the player closed the rating step of the answered puzzle; null while the rating step is open. */
  readonly ratingStepDoneAt: Date | null;
}

export interface RunAttempt extends AttemptBase {
  readonly runId: number;
  /** The puzzle number in the run, from 1. */
  readonly position: number;
}

export interface RunServing {
  readonly runId: number;
  readonly playerId: number;
  readonly puzzleId: number;
  readonly position: number;
  readonly at: Date;
}

/** A puzzle as the run picks it. */
export interface PoolPuzzle {
  readonly id: number;
  readonly level: number;
  readonly noveltyKind: string | null;
  readonly noveltyName: string | null;
}

export interface NewRenewal {
  /** `YYYY-MM` in Zurich. */
  readonly month: string;
  /** 0 for the automatic renewal of the month, higher for one by command. */
  readonly ordinal: number;
  readonly puzzleIds: readonly number[];
  readonly at: Date;
}

export interface RunStore {
  /** Undefined when the player has a run in progress: at most one at a time. */
  startRun(playerId: number, at: Date): Promise<Run | undefined>;
  latestRun(playerId: number): Promise<Run | undefined>;
  touchRun(runId: number, at: Date): Promise<void>;
  /** Only while the run is in progress: the first end is final. */
  endRun(runId: number, outcome: RunOutcome, at: Date): Promise<void>;
  runsStartedBetween(from: Date, to: Date): Promise<readonly Run[]>;

  /** The attempt of the position, written unless the position is taken; then the one there, unchanged. */
  serveInRun(serving: RunServing): Promise<RunAttempt>;
  /** Ordered by position. */
  runAttempts(runId: number): Promise<readonly RunAttempt[]>;
  /** Writes a timeout only while the attempt has no answer. True when written. */
  timeOut(attemptId: number, at: Date): Promise<boolean>;
  /** The latest time each puzzle was served to the player, daily or in a run. */
  seenPuzzles(playerId: number): Promise<ReadonlyMap<number, Date>>;
  /** Puzzles of the daily sets of the day and of later days. */
  dailyPuzzleIdsFrom(day: Day): Promise<ReadonlySet<number>>;

  puzzlesOfLevel(level: number): Promise<readonly PoolPuzzle[]>;
  /** The puzzles of the latest renewal; none before the first. */
  activePool(): Promise<readonly PoolPuzzle[]>;
  /** False when the month has a renewal of this ordinal already. */
  insertRenewal(renewal: NewRenewal): Promise<boolean>;
  renewalCountOf(month: string): Promise<number>;
  everActivePuzzleIds(): Promise<ReadonlySet<number>>;
}
