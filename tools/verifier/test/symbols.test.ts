import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { distance, domainOf, formatValue } from '../src/features.ts';
import { PuzzleFormatError, loadPuzzle } from '../src/model.ts';
import { fromDigits, toDigits } from '../src/symbols.ts';
import { rawValue } from '../src/widget.ts';
import { build, singleLayer, symbols, type RawGrid } from './helpers.ts';

/** Field 3 = field 1 + field 2 per place, rest of 3; places top left, top right, bottom left, bottom right. */
export const SYMBOL_ROWS: RawGrid = [
  [[2, 0, 0, 2], [1, 1, 1, 2], [0, 1, 1, 1]],
  [[1, 1, 2, 0], [1, 2, 1, 2], [2, 0, 0, 2]],
  [[2, 0, 2, 1], [2, 0, 1, 2], [1, 0, 0, 0]],
];

describe('symbol values', () => {
  const kind = { type: 'symbols', layout: 'grid2x2' } as const;

  it('stores one digit 0, 1 or 2 per place', () => {
    assert.equal(fromDigits([2, 0, 0, 1]), 2 + 27);
    assert.deepEqual(toDigits(29, 4), [2, 0, 0, 1]);
    assert.equal(domainOf(kind).length, 81);
  });

  it('measures the distance place by place and writes values as lists', () => {
    assert.equal(distance(kind, fromDigits([2, 0, 0, 2]), fromDigits([1, 0, 0, 2])), 1);
    assert.equal(distance(kind, fromDigits([2, 0, 0, 2]), fromDigits([1, 2, 2, 0])), 4);
    assert.equal(formatValue(kind, fromDigits([2, 0, 0, 2])), '[2,0,0,2]');
    assert.deepEqual(rawValue(kind, fromDigits([2, 0, 0, 2])), [2, 0, 0, 2]);
  });

  it('loads symbol features and rejects digits outside 0–2 or lists of the wrong length', () => {
    const raw = singleLayer(symbols('marks', 'grid2x2', 'latin/row', SYMBOL_ROWS), [[1, 0, 0, 0], [1, 0, 0, 2], [1, 2, 2, 0], [1, 0, 0, 1]], 0);
    assert.equal(build(raw).features[0]?.values[2]?.[1], fromDigits([2, 0, 1, 2]));
    const wrongDigit = { ...raw, options: [{ marks: [3, 0, 0, 2] }, ...raw.options.slice(1)] };
    assert.throws(() => loadPuzzle(wrongDigit), (error: unknown) => error instanceof PuzzleFormatError && /0, 1 or 2/.test(error.message));
    const wrongLength = { ...raw, options: [{ marks: [2, 0, 0] }, ...raw.options.slice(1)] };
    assert.throws(() => loadPuzzle(wrongLength), (error: unknown) => error instanceof PuzzleFormatError && /4 places/.test(error.message));
  });
});
