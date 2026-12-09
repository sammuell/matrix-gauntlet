import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { distance, domainOf, formatValue } from '../src/features.ts';
import { PuzzleFormatError, loadPuzzle } from '../src/model.ts';
import { rawValue } from '../src/widget.ts';
import { build, sides, type RawGrid, type RawPuzzle } from './helpers.ts';

/** Rätsel 2: per colour, field 3 = field 1 + field 2 row by row; the "?" on field 2 of row 1. */
export const BLACK: RawGrid = [[1, -2, -1], [1, -3, -2], [1, 1, 2]];
export const WHITE: RawGrid = [[2, 1, 3], [2, 1, 3], [-2, 2, 0]];
const OPTIONS = [[-2, -1], [-1, 1], [0, -1], [-2, 1], [0, 1], [-1, -1], [2, -1], [2, 1]];

export function sidesPuzzle(rule = 'sideSum/row'): RawPuzzle {
  return {
    level: 8,
    anchor: 'verticalLine',
    features: [sides('black', 3, rule, BLACK), sides('white', 3, rule, WHITE)],
    hidden: [],
    question: { row: 0, column: 1 },
    options: OPTIONS.map(([black, white]) => ({ black: black ?? 0, white: white ?? 0 })),
    answer: 3,
  };
}

describe('side as sign', () => {
  const kind = { type: 'sides', capacity: 3 } as const;

  it('stores the net count per field, from minus to plus the capacity', () => {
    assert.deepEqual(domainOf(kind), [-3, -2, -1, 0, 1, 2, 3]);
    assert.equal(build(sidesPuzzle()).features[0]?.values[1]?.[1], -3);
  });

  it('measures distances on the net count and writes the sign', () => {
    assert.equal(distance(kind, -2, 1), 3);
    assert.equal(formatValue(kind, 2), '+2');
    assert.equal(formatValue(kind, -1), '-1');
    assert.equal(formatValue(kind, 0), '0');
    assert.equal(rawValue(kind, -2), -2);
  });

  it('asks for a capacity of at least 1', () => {
    const raw = sidesPuzzle();
    const broken = { ...raw, features: [{ ...raw.features[0], kind: { type: 'sides', capacity: 0 } }, raw.features[1]] };
    assert.throws(() => loadPuzzle(broken), (error: unknown) => error instanceof PuzzleFormatError && /capacity/.test(error.message));
  });
});
