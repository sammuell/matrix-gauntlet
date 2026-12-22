/**
 * The maintainer's tool, run on the hosting over SSH: `node --env-file=.env build/maintain.js <command>` (bundled by
 * `pnpm build`), or `node --env-file=.env scripts/maintain.ts <command>` in development. It parses the command and
 * calls src/lib/server/maintain; it prints one line on a refusal and never prints DATABASE_URL.
 */

import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readConfig } from '../src/lib/server/config.ts';
import { parseCommand, type Command } from '../src/lib/server/maintain/command.ts';
import { importPool } from '../src/lib/server/maintain/importPool.ts';
import { renewPool } from '../src/lib/server/maintain/renewPool.ts';
import { stats } from '../src/lib/server/maintain/stats.ts';
import { migrateDatabase, migrationReport } from '../src/lib/server/maintain/migrate.ts';
import type { Report } from '../src/lib/server/maintain/report.ts';
import { DrizzleStore } from '../src/lib/server/store/drizzleStore.ts';
import { connect, type Pool } from '../src/lib/server/store/database.ts';

/** Relative to the app folder the tool runs in, in development and on the hosting alike. */
const MIGRATIONS_FOLDER = 'drizzle';

async function run(command: Command, pool: Pool): Promise<Report> {
  const store = new DrizzleStore(pool);
  switch (command.name) {
    case 'migrate':
      return { ok: true, lines: [migrationReport(await migrateDatabase(pool, MIGRATIONS_FOLDER))] };
    case 'renew-pool':
      return renewPool(store, { random: randomInt, now: new Date(), log: (line) => console.log(line) });
    case 'import':
      return importPool(store, readFileSync(command.file, 'utf8'), new Date());
    case 'stats':
      return stats(store, { ...command, now: new Date() });
  }
}

const command = parseCommand(process.argv.slice(2));
if ('error' in command) {
  console.error(command.error);
  process.exit(1);
}
const pool = connect(readConfig(process.env).databaseUrl);
try {
  const report = await run(command, pool);
  for (const line of report.lines) (report.ok ? console.log : console.error)(line);
  if (!report.ok) process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await pool.end();
}
