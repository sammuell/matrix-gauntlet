/** The store contract against MariaDB; skipped unless TEST_DATABASE_URL names a database the suite may empty. */

import { after, it } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { connect } from '../../src/lib/server/store/database.ts';
import { DrizzleStore } from '../../src/lib/server/store/drizzleStore.ts';
import { comments } from '../../src/lib/server/store/schema.ts';
import { AT, puzzleRecord, storeContract } from './storeContract.ts';

const url = process.env['TEST_DATABASE_URL'];
/** Each before the tables it refers to. Emptied with DELETE: TRUNCATE creates a table anew, which takes seconds per test. */
const TABLES = ['explanation_views', 'ratings', 'comments', 'attempts', 'runs', 'pool_puzzles', 'pool_renewals', 'visits', 'sessions', 'players', 'daily_set_puzzles', 'daily_sets', 'puzzles'];

if (url === undefined) {
  const skip = 'set TEST_DATABASE_URL to a database the suite may empty (see README.md)';
  it('store contract against a real database: NOT RUN, the production store is unverified', { skip }, () => {});
} else {
  const pool = connect(url);
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder: new URL('../../drizzle', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1') });
  const emptyStore = async () => {
    for (const table of TABLES) await db.execute(sql.raw(`DELETE FROM \`${table}\``));
    return new DrizzleStore(pool);
  };
  storeContract('drizzle', emptyStore);
  it('drizzle store, comments: keeps when one was first written, and when it was last changed (FR-013)', async () => {
    const store = await emptyStore();
    await store.insertPuzzle(puzzleRecord(1, 0), AT);
    const [puzzleId = 0] = await store.puzzleIdsOfLevel(1);
    const playerId = await store.createPlayer(AT);
    const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: [puzzleId], createdAt: AT });
    const { id: attemptId } = await store.serve({ playerId, dailySetId: set?.id ?? 0, puzzleId, at: AT });
    const later = new Date(AT.getTime() + 1);
    await store.writeComment({ attemptId, text: 'first', at: AT });
    await store.writeComment({ attemptId, text: 'second', at: later });
    assert.deepEqual(await db.select().from(comments), [{ attemptId, text: 'second', writtenAt: AT, changedAt: later }]);
  });
  it('drizzle store, comments: a failed write does not carry the text (FR-015)', async () => {
    const text = 'my secret comment';
    const noAttempt = { attemptId: -1, text, at: new Date() };
    await assert.rejects(new DrizzleStore(pool).writeComment(noAttempt), (error) => {
      assert.match(inspect(error), /ER_NO_REFERENCED_ROW/);
      assert.doesNotMatch(inspect(error, { depth: null, showHidden: true }), /secret/);
      return true;
    });
  });
  after(() => pool.end());
}
