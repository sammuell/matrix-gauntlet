/**
 * The server's settings, read from the environment. Secrets live only in the environment (FR-002), so errors name a
 * variable but never show its value.
 */

export interface Config {
  readonly databaseUrl: string;
  /** The site's public address, as the share text shows it. */
  readonly siteOrigin: string;
  /** How to reach the maintainer, as the privacy page shows it. */
  readonly contact: string;
  /** A fixed "now" to play other days locally; refused in production (research 6). */
  readonly clockOverride: Date | undefined;
}

export type Environment = Readonly<Record<string, string | undefined>>;

export function readConfig(env: Environment): Config {
  return {
    databaseUrl: required(env, 'DATABASE_URL'),
    // Not PUBLIC_…: SvelteKit keeps that prefix out of the server's private environment.
    siteOrigin: required(env, 'SITE_ORIGIN'),
    contact: required(env, 'CONTACT'),
    clockOverride: clockOverrideOf(env),
  };
}

function required(env: Environment, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`Missing environment variable ${name}.`);
  return value;
}

function clockOverrideOf(env: Environment): Date | undefined {
  const value = env['CLOCK_OVERRIDE'];
  if (!value) return undefined;
  if (env['NODE_ENV'] === 'production') throw new Error('CLOCK_OVERRIDE is for development only.');
  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) throw new Error('CLOCK_OVERRIDE is not a time (use ISO 8601).');
  return instant;
}
