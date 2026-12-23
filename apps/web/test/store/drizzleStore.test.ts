/** The store contract against MariaDB; skipped unless TEST_DATABASE_URL names a database the suite may empty. */

import { after, it } from 'node:test';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { connect } from '../../src/lib/server/store/database.ts';
import { DrizzleStore } from '../../src/lib/server/store/drizzleStore.ts';
import { storeContract } from './storeContract.ts';

const url = process.env['TEST_DATABASE_URL'];
const TABLES = ['explanation_views', 'ratings', 'attempts', 'runs', 'pool_puzzles', 'pool_renewals', 'visits', 'sessions', 'players', 'daily_set_puzzles', 'daily_sets', 'puzzles'];

if (url === undefined) {
  const skip = 'set TEST_DATABASE_URL to a database the suite may empty (see README.md)';
  it('store contract against a real database: NOT RUN, the production store is unverified', { skip }, () => {});
} else {
  const pool = connect(url);
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder: new URL('../../drizzle', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1') });
  storeContract('drizzle', async () => {
    await db.execute(sql.raw('SET FOREIGN_KEY_CHECKS = 0'));
    for (const table of TABLES) await db.execute(sql.raw(`TRUNCATE TABLE \`${table}\``));
    await db.execute(sql.raw('SET FOREIGN_KEY_CHECKS = 1'));
    return new DrizzleStore(pool);
  });
  after(() => pool.end());
}
