import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HATCHING_SENTENCE, missHeadline, publicPuzzleOf, unansweredView } from '../src/lib/server/pageParts.ts';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from './store/storeContract.ts';

async function stored(hasHiddenField: boolean) {
  const store = new MemoryStore();
  await store.insertPuzzle({ ...puzzleRecord(1, 0), hasHiddenField }, new Date('2027-01-04T07:00:00Z'));
  return { store, puzzle: await publicPuzzleOf(store, 1) };
}

describe('what daily and run pages share of a puzzle', () => {
  it('shows an unanswered puzzle: matrix and options, with the hatching sentence where a field is hidden', async () => {
    const { puzzle } = await stored(false);
    const shown = unansweredView(puzzle);
    assert.equal(shown.hatching, undefined);
    assert.deepEqual(Object.keys(shown.puzzle), ['id', 'matrixSvg', 'matrixAlt', 'options']);
    assert.deepEqual(shown.puzzle.options.map((option) => option.name), ['Option A', 'Option B']);
    assert.equal(unansweredView((await stored(true)).puzzle).hatching, HATCHING_SENTENCE);
  });

  it('names the solution of a missed puzzle', async () => {
    const { store } = await stored(false);
    const puzzle = await store.storedPuzzle(1);
    assert.ok(puzzle);
    assert.equal(missHeadline('Wrong', puzzle), 'Wrong. The solution is B.');
    assert.equal(missHeadline('Time is up', puzzle), 'Time is up. The solution is B.');
  });

  it('fails for a puzzle the store lacks', async () => {
    await assert.rejects(publicPuzzleOf(new MemoryStore(), 7), /Puzzle 7 is missing/);
  });
});
