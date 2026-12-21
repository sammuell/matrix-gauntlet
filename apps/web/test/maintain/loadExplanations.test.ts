import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadExplanations } from '../../src/lib/server/maintain/loadExplanations.ts';
import { schedule } from '../../src/lib/server/maintain/schedule.ts';
import type { ExplanationFile } from '../../src/lib/server/maintain/explanationFile.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const AT = new Date('2027-01-03T10:00:00Z');
const LATER = new Date('2027-01-06T10:00:00Z');

function filled(file: ExplanationFile, text: (position: number) => string): ExplanationFile {
  return { sets: file.sets.map((set) => ({ ...set, puzzles: set.puzzles.map((puzzle) => ({ ...puzzle, explanation: text(puzzle.position) })) })) };
}

describe('loadExplanations', () => {
  let store: MemoryStore;
  let file: ExplanationFile;
  beforeEach(async () => {
    store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) for (const seed of [0, 1]) await store.insertPuzzle(puzzleRecord(level, seed), AT);
    file = (await schedule(store, { from: '2027-01-04', days: 2 }, { random: () => 0, now: AT })).file;
  });

  it('makes a set with 4 explanations ready and lists the missing positions of the others', async () => {
    const [first, second] = file.sets;
    assert.ok(first !== undefined && second !== undefined);
    const partly = { sets: [filled({ sets: [first] }, (position) => `Rule ${position}.`).sets[0]!, filled({ sets: [second] }, (position) => (position % 2 === 0 ? '' : 'Rule.')).sets[0]!] };
    const report = await loadExplanations(store, partly, AT);
    assert.deepEqual(report, { ok: true, lines: ['2027-01-04: ready', '2027-01-05: missing positions 2, 4'] });
    const ready = await store.dailySetOn('2027-01-04');
    assert.equal(ready?.readyAt?.toISOString(), AT.toISOString());
    assert.deepEqual(ready?.puzzles.map((puzzle) => puzzle.explanation), ['Rule 1.', 'Rule 2.', 'Rule 3.', 'Rule 4.']);
    assert.equal((await store.dailySetOn('2027-01-05'))?.readyAt, null);
  });

  it("replaces a loaded text, also after the set's day", async () => {
    await loadExplanations(store, filled(file, () => 'First.'), AT);
    const report = await loadExplanations(store, filled(file, (position) => (position === 3 ? 'Corrected.' : 'First.')), LATER);
    assert.deepEqual(report.lines, ['2027-01-04: corrected', '2027-01-05: corrected']);
    assert.equal((await store.dailySetOn('2027-01-04'))?.puzzles[2]?.explanation, 'Corrected.');
    assert.equal((await store.dailySetOn('2027-01-04'))?.readyAt?.toISOString(), AT.toISOString());
  });

  const refusals: readonly (readonly [string, (file: ExplanationFile) => ExplanationFile, RegExp])[] = [
    ['an unknown day', (f) => ({ sets: f.sets.map((set) => ({ ...set, day: '2030-01-01' })) }), /2030-01-01: no set/],
    ['an unknown position', (f) => ({ sets: f.sets.map((set) => ({ ...set, puzzles: set.puzzles.map((puzzle) => ({ ...puzzle, position: 9 })) })) }), /position 9/],
    ['a puzzle id that does not match', (f) => ({ sets: f.sets.map((set) => ({ ...set, puzzles: set.puzzles.map((puzzle) => ({ ...puzzle, puzzleId: 999 })) })) }), /puzzle 999/],
  ];
  for (const [what, change, message] of refusals) {
    it(`refuses the whole file for ${what}`, async () => {
      const report = await loadExplanations(store, change(filled(file, () => 'Text.')), AT);
      assert.equal(report.ok, false);
      assert.match(report.lines.join('\n'), message);
      assert.equal((await store.dailySetOn('2027-01-04'))?.puzzles[0]?.explanation, null);
    });
  }

  it('refuses explanations for an automatic set', async () => {
    const set = await store.dailySetOn('2027-01-05');
    await store.makeAutomatic(set?.id ?? 0);
    const report = await loadExplanations(store, filled(file, () => 'Text.'), AT);
    assert.equal(report.ok, false);
    assert.match(report.lines.join('\n'), /2027-01-05: automatic/);
  });
});
