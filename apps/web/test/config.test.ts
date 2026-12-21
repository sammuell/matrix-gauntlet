import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../src/lib/server/config.ts';

const SECRET_URL = 'mysql://user:s3cret@localhost/mg';
const COMPLETE = { DATABASE_URL: SECRET_URL, PUBLIC_ORIGIN: 'https://example.test', CONTACT: 'hello@example.test' };

describe('readConfig', () => {
  it('reads the required variables', () => {
    const config = readConfig(COMPLETE);
    assert.equal(config.databaseUrl, SECRET_URL);
    assert.equal(config.publicOrigin, 'https://example.test');
    assert.equal(config.contact, 'hello@example.test');
    assert.equal(config.clockOverride, undefined);
  });

  for (const name of Object.keys(COMPLETE)) {
    it(`names a missing ${name} without showing any value`, () => {
      const env: Record<string, string> = { ...COMPLETE };
      delete env[name];
      assert.throws(() => readConfig(env), (error: Error) => error.message.includes(name) && !error.message.includes('s3cret'));
    });
  }

  it('reads a clock override in development', () => {
    const config = readConfig({ ...COMPLETE, CLOCK_OVERRIDE: '2027-01-05T08:00:00Z' });
    assert.equal(config.clockOverride?.toISOString(), '2027-01-05T08:00:00.000Z');
  });

  it('refuses a clock override in production', () => {
    assert.throws(() => readConfig({ ...COMPLETE, NODE_ENV: 'production', CLOCK_OVERRIDE: '2027-01-05T08:00:00Z' }), /CLOCK_OVERRIDE/);
  });

  it('refuses a clock override that is not a time', () => {
    assert.throws(() => readConfig({ ...COMPLETE, CLOCK_OVERRIDE: 'tomorrow' }), /CLOCK_OVERRIDE/);
  });
});
