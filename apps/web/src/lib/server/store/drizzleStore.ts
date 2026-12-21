/** The store on MariaDB through Drizzle; the same rules as the in-memory twin (test/store/storeContract.ts). */

import { and, asc, count, eq, inArray, isNotNull, isNull, lt } from 'drizzle-orm';
import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import type { Day } from '../clock.ts';
import type { Pool } from './database.ts';
import { attempts, dailySetPuzzles, dailySets, explanationViews, players, puzzles, ratings, sessions, visits } from './schema.ts';
import type { Answer, Attempt, DailySet, ExplanationView, NewDailySet, OptionSvg, PublicPuzzle, PuzzleRecord, Rating, Serving, Store, StoredPuzzle } from './store.ts';

/** MariaDB's and MySQL's code for a duplicate key. */
const DUPLICATE_ENTRY = 'ER_DUP_ENTRY';

type Database = MySql2Database<Record<string, never>>;

export class DrizzleStore implements Store {
  readonly #db: Database;

  constructor(pool: Pool) {
    this.#db = drizzle(pool);
  }

  async insertPuzzle(record: PuzzleRecord, importedAt: Date): Promise<boolean> {
    const [result] = await this.#db.insert(puzzles).ignore().values({ ...record, optionSvgs: JSON.stringify(record.optionSvgs), importedAt });
    return result.affectedRows === 1;
  }

  async publicPuzzle(id: number): Promise<PublicPuzzle | undefined> {
    const [row] = await this.#db
      .select({ id: puzzles.id, level: puzzles.level, hasHiddenField: puzzles.hasHiddenField, matrixSvg: puzzles.matrixSvg, optionSvgs: puzzles.optionSvgs })
      .from(puzzles).where(eq(puzzles.id, id));
    return row === undefined ? undefined : { ...row, optionSvgs: optionSvgsOf(row.optionSvgs) };
  }

  async storedPuzzle(id: number): Promise<StoredPuzzle | undefined> {
    const [row] = await this.#db.select().from(puzzles).where(eq(puzzles.id, id));
    if (row === undefined) return undefined;
    const { importedAt: _importedAt, ...puzzle } = row;
    return { ...puzzle, optionSvgs: optionSvgsOf(puzzle.optionSvgs) };
  }

  async puzzleIdsOfLevel(level: number): Promise<readonly number[]> {
    const rows = await this.#db.select({ id: puzzles.id }).from(puzzles).where(eq(puzzles.level, level)).orderBy(asc(puzzles.id));
    return rows.map((row) => row.id);
  }

  async usedPuzzleIds(): Promise<ReadonlySet<number>> {
    const rows = await this.#db.selectDistinct({ id: dailySetPuzzles.puzzleId }).from(dailySetPuzzles);
    return new Set(rows.map((row) => row.id));
  }

  async insertDailySet({ day, kind, puzzleIds, createdAt }: NewDailySet): Promise<DailySet | undefined> {
    try {
      const setId = await this.#db.transaction(async (tx) => {
        const [inserted] = await tx.insert(dailySets).values({ day, kind, createdAt }).$returningId();
        if (inserted === undefined) throw new Error('No id for the new daily set.');
        await tx.insert(dailySetPuzzles).values(puzzleIds.map((puzzleId, index) => ({ setId: inserted.id, position: index + 1, puzzleId })));
        return inserted.id;
      });
      return await this.dailySetById(setId);
    } catch (error) {
      if (isDuplicate(error)) return undefined;
      throw error;
    }
  }

  async dailySetOn(day: Day): Promise<DailySet | undefined> {
    const [row] = await this.#db.select().from(dailySets).where(eq(dailySets.day, day));
    return row === undefined ? undefined : this.#withPuzzles(row);
  }

  async dailySetById(id: number): Promise<DailySet | undefined> {
    const [row] = await this.#db.select().from(dailySets).where(eq(dailySets.id, id));
    return row === undefined ? undefined : this.#withPuzzles(row);
  }

  async makeAutomatic(setId: number): Promise<void> {
    await this.#db.update(dailySets).set({ kind: 'automatic' }).where(eq(dailySets.id, setId));
  }

  async setExplanation(setId: number, position: number, text: string): Promise<void> {
    await this.#db.update(dailySetPuzzles).set({ explanation: text }).where(and(eq(dailySetPuzzles.setId, setId), eq(dailySetPuzzles.position, position)));
  }

  async markReady(setId: number, at: Date): Promise<void> {
    await this.#db.update(dailySets).set({ readyAt: at }).where(eq(dailySets.id, setId));
  }

  async createPlayer(at: Date): Promise<number> {
    const [inserted] = await this.#db.insert(players).values({ createdAt: at }).$returningId();
    if (inserted === undefined) throw new Error('No id for the new player.');
    return inserted.id;
  }

  async createSession(tokenHash: string, playerId: number, at: Date): Promise<void> {
    await this.#db.insert(sessions).values({ tokenHash, playerId, createdAt: at, lastSeenAt: at });
  }

  async touchSession(tokenHash: string, at: Date): Promise<number | undefined> {
    const [row] = await this.#db.select({ playerId: sessions.playerId }).from(sessions).where(eq(sessions.tokenHash, tokenHash));
    if (row === undefined) return undefined;
    await this.#db.update(sessions).set({ lastSeenAt: at }).where(eq(sessions.tokenHash, tokenHash));
    return row.playerId;
  }

  async recordVisit(playerId: number, day: Day): Promise<void> {
    await this.#db.insert(visits).ignore().values({ playerId, day });
  }

  async serve({ playerId, dailySetId, puzzleId, at }: Serving): Promise<Attempt> {
    await this.#db.insert(attempts).ignore().values({ playerId, dailySetId, puzzleId, servedAt: at });
    const [row] = await this.#db.select().from(attempts)
      .where(and(eq(attempts.playerId, playerId), eq(attempts.dailySetId, dailySetId), eq(attempts.puzzleId, puzzleId)));
    if (row === undefined) throw new Error('The served attempt is missing.');
    return attemptOf(row);
  }

  async attemptsOf(playerId: number, dailySetId: number): Promise<readonly Attempt[]> {
    const rows = await this.#db.select().from(attempts).where(and(eq(attempts.playerId, playerId), eq(attempts.dailySetId, dailySetId))).orderBy(asc(attempts.id));
    return rows.map(attemptOf);
  }

  async answer(attemptId: number, { option, correct, at }: Answer): Promise<boolean> {
    // The condition on answered_at makes the first answer final, also when two tabs answer at once (research 9).
    const [result] = await this.#db.update(attempts).set({ option, correct, answeredAt: at }).where(and(eq(attempts.id, attemptId), isNull(attempts.answeredAt)));
    return result.affectedRows === 1;
  }

  async finishRatingStep(attemptId: number, at: Date): Promise<boolean> {
    // As with the answer, the condition makes the first rating or skip final, also from two tabs at once.
    const [result] = await this.#db.update(attempts).set({ ratingStepDoneAt: at })
      .where(and(eq(attempts.id, attemptId), isNotNull(attempts.answeredAt), isNull(attempts.ratingStepDoneAt)));
    return result.affectedRows === 1;
  }

  async rate({ playerId, puzzleId, value, at }: Rating): Promise<void> {
    await this.#db.insert(ratings).ignore().values({ playerId, puzzleId, value, ratedAt: at });
  }

  async ratingOf(playerId: number, puzzleId: number): Promise<number | undefined> {
    const [row] = await this.#db.select({ value: ratings.value }).from(ratings).where(and(eq(ratings.playerId, playerId), eq(ratings.puzzleId, puzzleId)));
    return row?.value;
  }

  async viewExplanation({ playerId, puzzleId, dailySetId, at }: ExplanationView): Promise<void> {
    await this.#db.insert(explanationViews).ignore().values({ playerId, puzzleId, dailySetId, viewedAt: at });
  }

  async visitorsOn(day: Day): Promise<readonly number[]> {
    const rows = await this.#db.select({ playerId: visits.playerId }).from(visits).where(eq(visits.day, day));
    return rows.map((row) => row.playerId);
  }

  async visitedBefore(day: Day, playerIds: readonly number[]): Promise<readonly number[]> {
    if (playerIds.length === 0) return [];
    const rows = await this.#db.selectDistinct({ playerId: visits.playerId }).from(visits).where(and(inArray(visits.playerId, [...playerIds]), lt(visits.day, day)));
    return rows.map((row) => row.playerId);
  }

  async attemptsOfSet(dailySetId: number): Promise<readonly Attempt[]> {
    const rows = await this.#db.select().from(attempts).where(eq(attempts.dailySetId, dailySetId));
    return rows.map(attemptOf);
  }

  async ratingCountOfSet(dailySetId: number): Promise<number> {
    const [row] = await this.#db.select({ total: count() }).from(ratings)
      .innerJoin(dailySetPuzzles, eq(dailySetPuzzles.puzzleId, ratings.puzzleId)).where(eq(dailySetPuzzles.setId, dailySetId));
    return row?.total ?? 0;
  }

  async explanationViewCountOfSet(dailySetId: number): Promise<number> {
    const [row] = await this.#db.select({ total: count() }).from(explanationViews).where(eq(explanationViews.dailySetId, dailySetId));
    return row?.total ?? 0;
  }

  async #withPuzzles(row: typeof dailySets.$inferSelect): Promise<DailySet> {
    const rows = await this.#db.select({ position: dailySetPuzzles.position, puzzleId: dailySetPuzzles.puzzleId, explanation: dailySetPuzzles.explanation })
      .from(dailySetPuzzles).where(eq(dailySetPuzzles.setId, row.id)).orderBy(asc(dailySetPuzzles.position));
    return { id: row.id, day: row.day, kind: row.kind, readyAt: row.readyAt, puzzles: rows };
  }
}

function optionSvgsOf(text: string): readonly OptionSvg[] {
  return JSON.parse(text) as OptionSvg[];
}

function attemptOf(row: typeof attempts.$inferSelect): Attempt {
  if (row.dailySetId === null) throw new Error(`Attempt ${row.id} belongs to no daily set.`);
  return { id: row.id, playerId: row.playerId, puzzleId: row.puzzleId, dailySetId: row.dailySetId, servedAt: row.servedAt, answeredAt: row.answeredAt, option: row.option, correct: row.correct, ratingStepDoneAt: row.ratingStepDoneAt };
}

function isDuplicate(error: unknown): boolean {
  const cause = error instanceof Error && 'cause' in error ? error.cause : error;
  return typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === DUPLICATE_ENTRY;
}
