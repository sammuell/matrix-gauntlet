import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { getTableColumns, getTableName } from 'drizzle-orm';
import * as schema from '../../src/lib/server/store/schema.ts';

const tables = Object.values(schema).filter((value) => typeof value === 'object' && value !== null && getTableName(value as never) !== undefined);

const MIGRATIONS = new URL('../../drizzle/', import.meta.url);

describe('the generated SQL', () => {
  it('declares utf8mb4 for every table, so no default of a database decides (specs/016-puzzle-comments/research.md 4)', () => {
    const sql = readdirSync(MIGRATIONS).filter((file) => file.endsWith('.sql')).map((file) => readFileSync(new URL(file, MIGRATIONS), 'utf8')).join('\n');
    const created = sql.match(/CREATE TABLE[^;]*;/g) ?? [];
    assert.equal(created.length, tables.length);
    for (const table of created) assert.match(table, /\) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;$/);
  });
});

describe('schema', () => {
  it('has the tables of the data model', () => {
    assert.deepEqual(tables.map((table) => getTableName(table as never)).sort(), [
      'attempts', 'comments', 'daily_set_puzzles', 'daily_sets', 'explanation_views', 'players', 'pool_puzzles', 'pool_renewals', 'puzzles', 'ratings', 'runs', 'sessions', 'visits',
    ]);
  });

  it('stores no IP address, user agent or other identifier beyond the player id (FR-026)', () => {
    for (const table of tables) {
      for (const column of Object.values(getTableColumns(table as never)) as { name: string }[]) {
        assert.doesNotMatch(column.name, /(^|_)ip(_|$)|agent|address|email|fingerprint/i, `${getTableName(table as never)}.${column.name}`);
      }
    }
  });
});
