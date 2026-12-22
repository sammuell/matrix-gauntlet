import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawRunPuzzle } from '../../src/lib/server/run/drawRunPuzzle.ts';
import type { PoolPuzzle } from '../../src/lib/server/store/runStore.ts';

const puzzle = (id: number, noveltyName: string, noveltyKind = 'rule'): PoolPuzzle => ({ id, level: 1, noveltyKind, noveltyName });
const candidates = [puzzle(1, 'constant'), puzzle(2, 'progression'), puzzle(3, 'constant'), puzzle(4, 'constant', 'structure')];
const first = () => 0;
/** Every index the draw could give, so the test sees all that qualifies. */
const qualifying = (request: Parameters<typeof drawRunPuzzle>[0]) =>
  candidates.map((_, index) => drawRunPuzzle(request, (bound) => index % bound)).filter((id, index, all) => all.indexOf(id) === index);

const base = { candidates, inRun: new Set<number>(), daily: new Set<number>(), seen: new Map<number, Date>(), missed: undefined };
const served = (day: number) => new Date(Date.UTC(2027, 0, day));

describe('drawRunPuzzle', () => {
  it('draws at random among all candidates', () => {
    assert.deepEqual(qualifying(base), [1, 2, 3, 4]);
  });

  it('never takes a puzzle of the run again', () => {
    assert.deepEqual(qualifying({ ...base, inRun: new Set([1, 3]) }), [2, 4]);
    assert.equal(drawRunPuzzle({ ...base, inRun: new Set([1, 2, 3, 4]) }, first), undefined);
  });

  it('never takes a puzzle of the daily sets of today or later', () => {
    assert.deepEqual(qualifying({ ...base, daily: new Set([2]) }), [1, 3, 4]);
  });

  it('prefers puzzles never served to the player', () => {
    assert.deepEqual(qualifying({ ...base, seen: new Map([[1, served(1)], [3, served(2)]]) }), [2, 4]);
  });

  it('else takes the one served longest ago', () => {
    assert.deepEqual(qualifying({ ...base, seen: new Map([[1, served(3)], [2, served(1)], [3, served(2)], [4, served(4)]]) }), [2]);
  });

  it('puts another novelty before never served', () => {
    const seen = new Map([[2, served(2)], [4, served(1)]]);
    assert.deepEqual(qualifying({ ...base, seen, missed: puzzle(9, 'constant') }), [4]);
  });

  it('takes another novelty, kind or name, after a miss', () => {
    assert.deepEqual(qualifying({ ...base, missed: puzzle(9, 'constant') }), [2, 4]);
  });

  it('repeats the novelty only when nothing else is left', () => {
    assert.deepEqual(qualifying({ ...base, inRun: new Set([2, 4]), missed: puzzle(9, 'constant') }), [1, 3]);
  });
});
