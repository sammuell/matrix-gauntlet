import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { refreshActivePool, renewActivePool } from '../../src/lib/server/run/activePool.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const JANUARY = new Date('2027-01-05T08:00:00Z');
/** Already February in Zurich. */
const FEBRUARY = new Date('2027-01-31T23:30:00Z');
const drawing = (now = JANUARY) => ({ random: () => 0, now, log: () => {} });

async function stock(perLevel: number, levels = 10): Promise<MemoryStore> {
  const store = new MemoryStore();
  for (let level = 1; level <= levels; level++) {
    for (let seed = 0; seed < perLevel; seed++) await store.insertPuzzle(puzzleRecord(level, seed), JANUARY);
  }
  return store;
}

const idsOfLevel = async (store: MemoryStore, level: number) => (await store.activePool()).filter((puzzle) => puzzle.level === level).map((puzzle) => puzzle.id);

describe('the active pool', () => {
  it('holds 30 puzzles per level, or all of a smaller level', async () => {
    const large = await stock(31);
    await refreshActivePool(large, drawing());
    assert.equal((await idsOfLevel(large, 1)).length, 30);
    const small = await stock(3);
    await refreshActivePool(small, drawing());
    assert.equal((await idsOfLevel(small, 10)).length, 3);
  });

  it('is renewed once a Swiss month, taking never active puzzles first', async () => {
    const store = await stock(40);
    await refreshActivePool(store, drawing());
    const january = await idsOfLevel(store, 1);
    await refreshActivePool(store, drawing());
    assert.deepEqual(await idsOfLevel(store, 1), january);
    assert.equal(await store.renewalCountOf('2027-01'), 1);

    await refreshActivePool(store, drawing(FEBRUARY));
    const february = await idsOfLevel(store, 1);
    assert.equal(february.length, 30);
    assert.equal(february.filter((id) => !january.includes(id)).length, 10, 'every never active one');
    assert.equal(await store.renewalCountOf('2027-02'), 1);
  });

  it('is not filled while a level has no puzzle', async () => {
    const store = await stock(3, 9);
    await refreshActivePool(store, drawing());
    assert.deepEqual(await store.activePool(), []);
    assert.equal(await store.renewalCountOf('2027-01'), 0);
  });

  it('is written once when two requests renew at the same time', async () => {
    const store = await stock(3);
    await Promise.all([refreshActivePool(store, drawing()), refreshActivePool(store, drawing())]);
    assert.equal(await store.renewalCountOf('2027-01'), 1);
  });

  it('can be renewed by hand, after which the month has no automatic renewal', async () => {
    const store = await stock(3);
    assert.deepEqual((await renewActivePool(store, drawing())).missingLevel, undefined);
    await renewActivePool(store, drawing());
    assert.equal(await store.renewalCountOf('2027-01'), 2);
    await refreshActivePool(store, drawing());
    assert.equal(await store.renewalCountOf('2027-01'), 2);
  });
});
