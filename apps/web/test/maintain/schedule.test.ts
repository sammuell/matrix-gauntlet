import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { schedule } from '../../src/lib/server/maintain/schedule.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const AT = new Date('2027-01-03T10:00:00Z');
const first = () => 0;

describe('schedule', () => {
  let store: MemoryStore;
  beforeEach(async () => {
    store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) for (const seed of [0, 1, 2]) await store.insertPuzzle(puzzleRecord(level, seed), AT);
  });

  it('stores a scheduled set without explanations for each free day', async () => {
    const { report } = await schedule(store, { from: '2027-01-04', days: 2 }, { random: first, now: AT });
    assert.equal(report.ok, true);
    const set = await store.dailySetOn('2027-01-05');
    assert.equal(set?.kind, 'scheduled');
    assert.equal(set?.readyAt, null);
    assert.deepEqual(set?.puzzles.map((puzzle) => puzzle.explanation), [null, null, null, null]);
    const levels = await Promise.all((set?.puzzles ?? []).map(async (puzzle) => (await store.storedPuzzle(puzzle.puzzleId))?.level));
    assert.deepEqual(levels, [1, 3, 5, 7]);
  });

  it('never draws a puzzle of an earlier day of the same run while unused ones are left', async () => {
    await schedule(store, { from: '2027-01-04', days: 3 }, { random: first, now: AT });
    const ids = await Promise.all(['2027-01-04', '2027-01-05', '2027-01-06'].map(async (day) => (await store.dailySetOn(day))?.puzzles.map((puzzle) => puzzle.puzzleId) ?? []));
    assert.equal(new Set(ids.flat()).size, 12);
  });

  it('leaves days with a set unchanged and lists them, so running twice changes nothing', async () => {
    await schedule(store, { from: '2027-01-04', days: 2 }, { random: first, now: AT });
    const before = await store.dailySetOn('2027-01-04');
    const { report, file } = await schedule(store, { from: '2027-01-04', days: 2 }, { random: first, now: AT });
    assert.deepEqual(await store.dailySetOn('2027-01-04'), before);
    assert.deepEqual(file.sets, []);
    assert.deepEqual(report.lines, ['2027-01-04: has a set already, left as it is', '2027-01-05: has a set already, left as it is']);
  });

  it('reports the fallback when a level has no unused puzzle left', async () => {
    const { report } = await schedule(store, { from: '2027-01-04', days: 4 }, { random: first, now: AT });
    assert.match(report.lines.join('\n'), /2027-01-07:.*\n.*no unused puzzle of level 1 left/);
  });

  it('writes every new set into the explanation file, ready for the explanations', async () => {
    const { file } = await schedule(store, { from: '2027-01-04', days: 1 }, { random: first, now: AT });
    const [set] = file.sets;
    assert.equal(set?.day, '2027-01-04');
    const puzzle = set?.puzzles[0];
    const stored = await store.storedPuzzle(puzzle?.puzzleId ?? 0);
    assert.deepEqual(puzzle, {
      position: 1, puzzleId: stored?.id, level: 1, matrixSvg: stored?.matrixSvg, optionSvgs: stored?.optionSvgs,
      solutionLetter: 'B', solution: JSON.parse(stored?.solution ?? 'null'), explanation: '',
    });
  });
});
