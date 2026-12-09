import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { distance, domainOf, formatValue } from '../src/features.ts';
import { PuzzleFormatError, loadPuzzle } from '../src/model.ts';
import { rawValue } from '../src/widget.ts';
import { sameFunction } from '../src/rules/equivalence.ts';
import { findRule } from '../src/rules/index.ts';
import { ruleHolds, type Rule } from '../src/rules/types.ts';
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

describe('rules on sides', () => {
  const kind = { type: 'sides', capacity: 3 } as const;
  const rule = (id: string): Rule => {
    const found = findRule(kind, id);
    assert.ok(found !== undefined, id);
    return found;
  };
  const third = (id: string, a: number, b: number): number => {
    const found = rule(id);
    assert.ok(found.form === 'line' && found.third !== null);
    return found.third(a, b);
  };

  it('adds net counts, so equal elements on different sides cancel', () => {
    assert.equal(third('sideSum/row', 1, -3), -2);
    assert.equal(third('sideSum/row', -2, 2), 0);
  });

  it('holds in both colours of Rätsel 2 and is a level VIII rule that works backwards', () => {
    const puzzle = build(sidesPuzzle());
    const sum = rule('sideSum/row');
    assert.ok(puzzle.features.every((feature) => ruleHolds(sum, feature.values)));
    assert.equal(sum.level, 8);
    assert.equal(sum.operation, 'invertible');
  });

  it('knows the differences in both orders and the sides swapped afterwards', () => {
    assert.equal(third('sideDifference(order=firstMinusSecond)/row', 1, -2), 3);
    assert.equal(third('sideDifference(order=secondMinusFirst)/row', 1, -2), -3);
    assert.equal(third('sideSum(post=swap)/row', 1, 1), -2);
    assert.equal(sameFunction(kind, rule('sideDifference(order=firstMinusSecond,post=swap)/row'), rule('sideDifference(order=secondMinusFirst)/row')), true);
  });
});
