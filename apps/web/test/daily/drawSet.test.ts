import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_LEVELS } from '../../src/lib/server/daily/dailyLevels.ts';
import { drawSet, type LevelStock } from '../../src/lib/server/daily/drawSet.ts';

/** Always the first candidate: the draw itself is the injected random source's business, not this test's. */
const first = () => 0;
const last = (bound: number) => bound - 1;

function stock(level: number, all: number[], unused: number[]): LevelStock {
  return { level, all, unused };
}

describe('drawSet', () => {
  it('has the daily levels I, III, V and VII', () => {
    assert.deepEqual(DAILY_LEVELS, [1, 3, 5, 7]);
  });

  it('draws one puzzle per level, in the order of the levels, from the unused ones', () => {
    const drawn = drawSet([stock(1, [10, 11, 12], [11, 12]), stock(3, [30, 31], [31]), stock(5, [50], [50]), stock(7, [70, 71], [70, 71])], last);
    assert.deepEqual(drawn, { puzzleIds: [12, 31, 50, 71], fallbackLevels: [] });
  });

  it('falls back to any puzzle of a level with none unused, and says so', () => {
    const drawn = drawSet([stock(1, [10], [10]), stock(3, [30, 31], []), stock(5, [50], [50]), stock(7, [70], [70])], first);
    assert.deepEqual(drawn, { puzzleIds: [10, 30, 50, 70], fallbackLevels: [3] });
  });

  it('refuses a level without any puzzle', () => {
    assert.throws(() => drawSet([stock(1, [], [])], first), /level 1/);
  });
});
