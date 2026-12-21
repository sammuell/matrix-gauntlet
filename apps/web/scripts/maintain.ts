/**
 * The maintainer's tool, run on the hosting over SSH: `node --env-file=.env build/maintain.js <command>` (bundled by
 * `pnpm build`), or `node --env-file=.env scripts/maintain.ts <command>` in development. It parses the command and
 * calls src/lib/server/maintain; it prints one line on a refusal and never prints DATABASE_URL.
 */

import { readConfig } from '../src/lib/server/config.ts';
import { parseCommand, type Command } from '../src/lib/server/maintain/command.ts';
import { migrateDatabase, migrationReport } from '../src/lib/server/maintain/migrate.ts';
import { connect, type Pool } from '../src/lib/server/store/database.ts';

/** Relative to the app folder the tool runs in, in development and on the hosting alike. */
const MIGRATIONS_FOLDER = 'drizzle';

async function run(command: Command, pool: Pool): Promise<string> {
  switch (command.name) {
    case 'migrate':
      return migrationReport(await migrateDatabase(pool, MIGRATIONS_FOLDER));
    default:
      throw new Error(`${command.name} is not available yet.`);
  }
}

const command = parseCommand(process.argv.slice(2));
if ('error' in command) {
  console.error(command.error);
  process.exit(1);
}
const pool = connect(readConfig(process.env).databaseUrl);
try {
  console.log(await run(command, pool));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await pool.end();
}
