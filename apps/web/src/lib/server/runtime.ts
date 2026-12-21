/**
 * The one place that reads the server's environment and opens its connections; route files take what they need
 * from here. Not tested by `node --test`: it only wires tested modules together.
 */

import { randomInt } from 'node:crypto';
import { env } from '$env/dynamic/private';
import { clockOf, type Clock } from './clock.ts';
import { readConfig, type Config } from './config.ts';
import type { AutomaticDrawing } from './daily/todaysSet.ts';
import { connect, type Pool } from './store/database.ts';
import { DrizzleStore } from './store/drizzleStore.ts';
import type { Store } from './store/store.ts';

let config: Config | undefined;
let pool: Pool | undefined;
let store: Store | undefined;

export function serverConfig(): Config {
  config ??= readConfig(env);
  return config;
}

export function databasePool(): Pool {
  pool ??= connect(serverConfig().databaseUrl);
  return pool;
}

export function appStore(): Store {
  store ??= new DrizzleStore(databasePool());
  return store;
}

export function appClock(): Clock {
  return clockOf(serverConfig().clockOverride);
}

/** How the site draws an automatic set: a secure random index, and a line in the server log. */
export function automaticDrawing(now: Date): AutomaticDrawing {
  return { random: randomInt, now, log: (line) => console.log(line) };
}
