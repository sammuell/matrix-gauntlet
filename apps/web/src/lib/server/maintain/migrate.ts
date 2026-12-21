/** `maintain migrate`: applies the pending SQL migrations; Drizzle records each one, so running it again is safe. */

import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import type { Pool } from '../store/database.ts';

/** Where Drizzle records the migrations it applied. */
const MIGRATIONS_TABLE = '__drizzle_migrations';

/** Applies what is pending in the folder; returns how many migrations that was. */
export async function migrateDatabase(pool: Pool, migrationsFolder: string): Promise<number> {
  const db = drizzle(pool);
  const before = await appliedCount(pool);
  await migrate(db, { migrationsFolder });
  return (await appliedCount(pool)) - before;
}

async function appliedCount(pool: Pool): Promise<number> {
  const db = drizzle(pool);
  const [tables] = await pool.query('SHOW TABLES LIKE ?', [MIGRATIONS_TABLE]);
  if (!Array.isArray(tables) || tables.length === 0) return 0;
  const [rows] = await db.execute(sql.raw(`SELECT COUNT(*) AS total FROM \`${MIGRATIONS_TABLE}\``));
  return Number((rows as unknown as { total: number }[])[0]?.total ?? 0);
}

export function migrationReport(applied: number): string {
  return applied === 0 ? 'Up to date.' : `Applied ${applied} migration${applied === 1 ? '' : 's'}.`;
}
