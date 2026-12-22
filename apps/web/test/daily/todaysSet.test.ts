import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { todaysSet } from '../../src/lib/server/daily/todaysSet.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const AT = new Date('2027-01-04T06:00:00Z');
const TODAY = '2027-01-04';

describe('todaysSet', () => {
  let store: MemoryStore;
  let logged: string[];
  const drawing = () => ({ random: () => 0, now: AT, log: (line: string) => logged.push(line) });
  beforeEach(async () => {
    store = new MemoryStore();
    logged = [];
    for (const level of [1, 3, 5, 7]) for (const seed of [0, 1, 2]) await store.insertPuzzle(puzzleRecord(level, seed), AT);
  });

  it('serves the set the day has', async () => {
    const first = await todaysSet(store, TODAY, drawing());
    logged = [];
    assert.deepEqual(await todaysSet(store, TODAY, drawing()), first);
    assert.deepEqual(logged, []);
  });

  it('draws one set on a day without a set, the same for every request, and logs it', async () => {
    const [first, second] = await Promise.all([todaysSet(store, TODAY, drawing()), todaysSet(store, TODAY, drawing())]);
    assert.equal(first.id, second.id);
    assert.equal(first.day, TODAY);
    assert.equal(first.puzzles.length, 4);
    assert.match(logged.join('\n'), /2027-01-04: daily set drawn/);
  });

  it('keeps puzzles in the stock after their day, so the fallback can draw them again', async () => {
    const yesterday = await todaysSet(store, '2027-01-03', drawing());
    for (const puzzle of yesterday.puzzles) assert.ok(await store.publicPuzzle(puzzle.puzzleId));
  });
});
