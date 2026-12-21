/**
 * The one place that reads the server's environment and opens its connections; route files take what they need
 * from here. Not tested by `node --test`: it only wires tested modules together.
 */

import { env } from '$env/dynamic/private';
import { readConfig, type Config } from './config.ts';
import { connect, type Pool } from './store/database.ts';

let config: Config | undefined;
let pool: Pool | undefined;

export function serverConfig(): Config {
  config ??= readConfig(env);
  return config;
}

export function databasePool(): Pool {
  pool ??= connect(serverConfig().databaseUrl);
  return pool;
}
