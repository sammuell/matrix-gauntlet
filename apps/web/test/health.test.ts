import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { healthOf } from '../src/lib/server/health.ts';

describe('healthOf', () => {
  it('reports a reachable database', async () => {
    assert.deepEqual(await healthOf(async () => {}), { ok: true, database: 'reachable' });
  });

  it('reports an unreachable database without the error text', async () => {
    const health = await healthOf(async () => {
      throw new Error('Access denied for user mg@s3cret');
    });
    assert.deepEqual(health, { ok: true, database: 'unreachable' });
  });

  it('reports a ping that takes too long as unreachable', async () => {
    const never = () => new Promise<void>(() => {});
    assert.deepEqual(await healthOf(never, 10), { ok: true, database: 'unreachable' });
  });
});
