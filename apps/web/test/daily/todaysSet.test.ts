import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { todaysSet } from '../../src/lib/server/daily/todaysSet.ts';
import { schedule } from '../../src/lib/server/maintain/schedule.ts';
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

  it('serves a ready scheduled set on its day', async () => {
    await schedule(store, { from: TODAY, days: 1 }, { random: () => 0, now: AT });
    const scheduled = await store.dailySetOn(TODAY);
    await store.markReady(scheduled?.id ?? 0, AT);
    const set = await todaysSet(store, TODAY, drawing());
    assert.equal(set.id, scheduled?.id);
    assert.equal(set.kind, 'scheduled');
    assert.deepEqual(logged, []);
  });

  it('turns a scheduled set that is not ready into an automatic one with the same puzzles, and logs it', async () => {
    await schedule(store, { from: TODAY, days: 1 }, { random: () => 0, now: AT });
    const scheduled = await store.dailySetOn(TODAY);
    await store.setExplanation(scheduled?.id ?? 0, 1, 'Loaded early.');
    const set = await todaysSet(store, TODAY, drawing());
    assert.equal(set.kind, 'automatic');
    assert.deepEqual(set.puzzles.map((puzzle) => puzzle.puzzleId), scheduled?.puzzles.map((puzzle) => puzzle.puzzleId));
    assert.equal(set.puzzles[0]?.explanation, 'Loaded early.', 'kept, though never shown');
    assert.match(logged.join('\n'), /2027-01-04.*not ready.*automatic/);
  });

  it('draws one automatic set on a day without a set, the same for every request, and logs it', async () => {
    const [first, second] = await Promise.all([todaysSet(store, TODAY, drawing()), todaysSet(store, TODAY, drawing())]);
    assert.equal(first.kind, 'automatic');
    assert.equal(first.id, second.id);
    assert.equal(first.puzzles.length, 4);
    assert.match(logged.join('\n'), /2027-01-04.*automatic set drawn/);
  });

  it('never serves a set scheduled for a later day', async () => {
    await schedule(store, { from: '2027-01-05', days: 1 }, { random: () => 0, now: AT });
    const tomorrow = await store.dailySetOn('2027-01-05');
    const set = await todaysSet(store, TODAY, drawing());
    assert.notEqual(set.id, tomorrow?.id);
    assert.equal(set.day, TODAY);
  });

  it('keeps puzzles in the stock after their day, so the fallback can draw them again', async () => {
    const yesterday = await todaysSet(store, '2027-01-03', drawing());
    for (const puzzle of yesterday.puzzles) assert.ok(await store.publicPuzzle(puzzle.puzzleId));
  });
});
