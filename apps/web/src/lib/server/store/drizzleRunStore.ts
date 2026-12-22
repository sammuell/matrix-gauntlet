/** The run's part of the store on MariaDB through Drizzle. */

import { and, asc, count, desc, eq, gte, isNull, lt, max } from 'drizzle-orm';
import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import type { Day } from '../clock.ts';
import type { Pool } from './database.ts';
import { isDuplicate } from './duplicate.ts';
import type { NewRenewal, PoolPuzzle, Run, RunAttempt, RunOutcome, RunServing, RunStore } from './runStore.ts';
import { attempts, dailySetPuzzles, dailySets, poolPuzzles, poolRenewals, puzzles, runs } from './schema.ts';

const POOL_PUZZLE = { id: puzzles.id, level: puzzles.level, noveltyKind: puzzles.noveltyKind, noveltyName: puzzles.noveltyName };

export class DrizzleRunStore implements RunStore {
  protected readonly db: MySql2Database<Record<string, never>>;

  constructor(pool: Pool) {
    this.db = drizzle(pool);
  }

  async startRun(playerId: number, at: Date): Promise<Run | undefined> {
    try {
      await this.db.insert(runs).values({ playerId, activePlayerId: playerId, startedAt: at, lastActionAt: at });
    } catch (error) {
      if (isDuplicate(error)) return undefined;
      throw error;
    }
    return this.latestRun(playerId);
  }

  async latestRun(playerId: number): Promise<Run | undefined> {
    const [row] = await this.db.select().from(runs).where(eq(runs.playerId, playerId)).orderBy(desc(runs.id)).limit(1);
    return row === undefined ? undefined : runOf(row);
  }

  async touchRun(runId: number, at: Date): Promise<void> {
    await this.db.update(runs).set({ lastActionAt: at }).where(eq(runs.id, runId));
  }

  async endRun(runId: number, outcome: RunOutcome, at: Date): Promise<void> {
    await this.db.update(runs).set({ outcome, endedAt: at, activePlayerId: null }).where(and(eq(runs.id, runId), isNull(runs.outcome)));
  }

  async runsStartedBetween(from: Date, to: Date): Promise<readonly Run[]> {
    const rows = await this.db.select().from(runs).where(and(gte(runs.startedAt, from), lt(runs.startedAt, to))).orderBy(asc(runs.id));
    return rows.map(runOf);
  }

  async serveInRun({ runId, playerId, puzzleId, position, at }: RunServing): Promise<RunAttempt> {
    await this.db.insert(attempts).ignore().values({ playerId, runId, puzzleId, runPosition: position, servedAt: at });
    const [row] = await this.db.select().from(attempts).where(and(eq(attempts.runId, runId), eq(attempts.runPosition, position)));
    if (row === undefined) throw new Error('The served run attempt is missing.');
    return runAttemptOf(row);
  }

  async runAttempts(runId: number): Promise<readonly RunAttempt[]> {
    const rows = await this.db.select().from(attempts).where(eq(attempts.runId, runId)).orderBy(asc(attempts.runPosition));
    return rows.map(runAttemptOf);
  }

  async timeOut(attemptId: number, at: Date): Promise<boolean> {
    const [result] = await this.db.update(attempts).set({ answeredAt: at, correct: false, timedOut: true })
      .where(and(eq(attempts.id, attemptId), isNull(attempts.answeredAt)));
    return result.affectedRows === 1;
  }

  async seenPuzzles(playerId: number): Promise<ReadonlyMap<number, Date>> {
    const rows = await this.db.select({ puzzleId: attempts.puzzleId, servedAt: max(attempts.servedAt) })
      .from(attempts).where(eq(attempts.playerId, playerId)).groupBy(attempts.puzzleId);
    return new Map(rows.map((row) => [row.puzzleId, row.servedAt as Date]));
  }

  async dailyPuzzleIdsFrom(day: Day): Promise<ReadonlySet<number>> {
    const rows = await this.db.selectDistinct({ id: dailySetPuzzles.puzzleId }).from(dailySetPuzzles)
      .innerJoin(dailySets, eq(dailySets.id, dailySetPuzzles.setId)).where(gte(dailySets.day, day));
    return new Set(rows.map((row) => row.id));
  }

  async puzzlesOfLevel(level: number): Promise<readonly PoolPuzzle[]> {
    return this.db.select(POOL_PUZZLE).from(puzzles).where(eq(puzzles.level, level)).orderBy(asc(puzzles.id));
  }

  async activePool(): Promise<readonly PoolPuzzle[]> {
    const [latest] = await this.db.select({ id: max(poolRenewals.id) }).from(poolRenewals);
    if (latest?.id === null || latest?.id === undefined) return [];
    return this.db.select(POOL_PUZZLE).from(poolPuzzles)
      .innerJoin(puzzles, eq(puzzles.id, poolPuzzles.puzzleId))
      .where(eq(poolPuzzles.renewalId, latest.id)).orderBy(asc(puzzles.id));
  }

  async insertRenewal({ month, ordinal, puzzleIds, at }: NewRenewal): Promise<boolean> {
    try {
      await this.db.transaction(async (tx) => {
        const [inserted] = await tx.insert(poolRenewals).values({ month, ordinal, renewedAt: at }).$returningId();
        if (inserted === undefined) throw new Error('No id for the new pool renewal.');
        await tx.insert(poolPuzzles).values(puzzleIds.map((puzzleId) => ({ renewalId: inserted.id, puzzleId })));
      });
      return true;
    } catch (error) {
      if (isDuplicate(error)) return false;
      throw error;
    }
  }

  async renewalCountOf(month: string): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(poolRenewals).where(eq(poolRenewals.month, month));
    return row?.total ?? 0;
  }

  async everActivePuzzleIds(): Promise<ReadonlySet<number>> {
    const rows = await this.db.selectDistinct({ id: poolPuzzles.puzzleId }).from(poolPuzzles);
    return new Set(rows.map((row) => row.id));
  }
}

function runOf({ activePlayerId: _activePlayerId, ...run }: typeof runs.$inferSelect): Run {
  return run;
}

function runAttemptOf(row: typeof attempts.$inferSelect): RunAttempt {
  const { dailySetId: _dailySetId, runId, runPosition, ...attempt } = row;
  if (runId === null || runPosition === null) throw new Error(`Attempt ${row.id} belongs to no run.`);
  return { ...attempt, runId, position: runPosition };
}
