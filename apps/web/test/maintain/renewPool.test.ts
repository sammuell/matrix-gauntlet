import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renewPool } from '../../src/lib/server/maintain/renewPool.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const AT = new Date('2027-01-05T08:00:00Z');
const drawing = { random: () => 0, now: AT, log: () => {} };

async function stock(levels: number): Promise<MemoryStore> {
  const store = new MemoryStore();
  for (let level = 1; level <= levels; level++) {
    for (const seed of [0, 1]) await store.insertPuzzle(puzzleRecord(level, seed), AT);
  }
  return store;
}

describe('renew-pool', () => {
  it('prints what each level holds now and how much of it is new', async () => {
    const store = await stock(10);
    const first = await renewPool(store, drawing);
    assert.equal(first.ok, true);
    assert.equal(first.lines.length, 10);
    assert.equal(first.lines[0], 'level 1: 2 active, 2 never active before');
    assert.equal((await renewPool(store, drawing)).lines[9], 'level 10: 2 active, 0 never active before');
  });

  it('refuses, changing nothing, while a level has no puzzle', async () => {
    const store = await stock(7);
    assert.deepEqual(await renewPool(store, drawing), { ok: false, lines: ['renew-pool: no puzzle of level 8 in the stock.'] });
    assert.deepEqual(await store.activePool(), []);
  });
});
