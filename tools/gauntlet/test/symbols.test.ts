import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { distance, domainOf, formatValue } from '../src/features.ts';
import { PuzzleFormatError, loadPuzzle } from '../src/model.ts';
import { fromDigits, toDigits } from '../src/symbols.ts';
import { rawValue } from '../src/widget.ts';
import { fromPlaces } from '../src/bits.ts';
import { viewsOf, type View } from '../src/derived.ts';
import { sameFunction } from '../src/rules/equivalence.ts';
import { findRule } from '../src/rules/index.ts';
import { ruleHolds, type Rule } from '../src/rules/types.ts';
import { build, nominal, singleLayer, symbols, type RawMatrix, type RawPuzzle } from './helpers.ts';
import { errors, messages, runCheck } from './check-helpers.ts';
import { runChecks } from '../src/checks/index.ts';
import { createContext } from '../src/checks/context.ts';
import { everyCase } from '../src/checks/everyCase.ts';
import { meterFor } from '../src/workMeter.ts';

/** Field 3 = field 1 + field 2 per place, modulo 3; places top left, top right, bottom left, bottom right. */
export const SYMBOL_ROWS: RawMatrix = [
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
    const raw = singleLayer(symbols('marks', 'grid2x2', 'distributeThree/row', SYMBOL_ROWS), [[1, 0, 0, 0], [1, 0, 0, 2], [1, 2, 2, 0], [1, 0, 0, 1]], 0);
    assert.equal(build(raw).features[0]?.values[2]?.[1], fromDigits([2, 0, 1, 2]));
    const wrongDigit = { ...raw, options: [{ marks: [3, 0, 0, 2] }, ...raw.options.slice(1)] };
    assert.throws(() => loadPuzzle(wrongDigit), (error: unknown) => error instanceof PuzzleFormatError && /0, 1 or 2/.test(error.message));
    const wrongLength = { ...raw, options: [{ marks: [2, 0, 0] }, ...raw.options.slice(1)] };
    assert.throws(() => loadPuzzle(wrongLength), (error: unknown) => error instanceof PuzzleFormatError && /4 places/.test(error.message));
  });
});

describe('rules on symbol values', () => {
  const kind = { type: 'symbols', layout: 'grid2x2' } as const;
  const d = fromDigits;
  const rule = (id: string): Rule => {
    const found = findRule(kind, id);
    assert.ok(found !== undefined, id);
    return found;
  };
  const third = (id: string, a: number[], b: number[]): readonly number[] => {
    const found = rule(id);
    assert.ok(found.form === 'line' && found.third !== null);
    return toDigits(found.third(d(a), d(b)), 4);
  };

  it('adds place by place with rest 3: 1 + 1 = 2, 1 + 2 = empty, 2 + 2 = 1', () => {
    assert.deepEqual(third('symbolSum/row', [1, 1, 2, 0], [1, 2, 2, 2]), [2, 0, 1, 2]);
  });

  it('holds in every row of a puzzle built that way, and is a level IX rule that works backward', () => {
    const sum = rule('symbolSum/row');
    const feature = build(singleLayer(symbols('marks', 'grid2x2', 'symbolSum/row', SYMBOL_ROWS), [[1, 0, 0, 0]], 0)).features[0];
    assert.ok(feature !== undefined && ruleHolds(sum, feature.values));
    assert.equal(sum.level, 9);
    assert.equal(sum.operation, 'invertible');
  });

  it('knows the differences in both orders and the symbols swapped or the field turned afterwards', () => {
    assert.deepEqual(third('symbolDifference(order=firstMinusSecond)/row', [1, 0, 2, 2], [2, 1, 1, 0]), [2, 2, 1, 2]);
    assert.deepEqual(third('symbolDifference(order=secondMinusFirst)/row', [1, 0, 2, 2], [2, 1, 1, 0]), [1, 1, 2, 1]);
    assert.deepEqual(third('symbolSum(post=swap)/row', [1, 1, 2, 0], [1, 2, 2, 2]), [1, 0, 2, 1]);
    assert.deepEqual(third('symbolSum(post=mirrorLeftRight)/row', [1, 1, 2, 0], [1, 2, 2, 2]), [0, 2, 2, 1]);
  });

  it('treats a difference with swapped symbols as the difference in the other order', () => {
    assert.equal(sameFunction(kind, rule('symbolDifference(order=firstMinusSecond,post=swap)/row'), rule('symbolDifference(order=secondMinusFirst)/row')), true);
  });
});

describe('views of symbol values', () => {
  const puzzle = (): ReturnType<typeof build> => build(singleLayer(symbols('marks', 'grid2x2', 'symbolSum/row', SYMBOL_ROWS), [[1, 0, 0, 0]], 0));
  const view = (name: string): View => {
    const found = viewsOf(puzzle()).find((candidate) => candidate.name === name);
    assert.ok(found !== undefined, name);
    return found;
  };

  it('offers the places of each symbol and of both as place sets', () => {
    assert.deepEqual(view('marks.ones').kind, { type: 'placeset', layout: 'grid2x2' });
    assert.equal(view('marks.ones').values[1]?.[0], fromPlaces([0, 1]));
    assert.equal(view('marks.twos').values[1]?.[0], fromPlaces([2]));
    assert.equal(view('marks.occupied').values[1]?.[0], fromPlaces([0, 1, 2]));
  });

  it('counts the symbols and adds up their values', () => {
    assert.equal(view('marks.count').values[0]?.[1], 4);
    assert.equal(view('marks.sum').values[0]?.[1], 5);
    assert.equal(view('marks.sum').valueOfOption(new Map([['marks', fromDigits([2, 0, 0, 2])]])), 4);
  });
});

/** Symbol sums by row whose full rows leave the table entry of one case open. */
const OPEN_ROWS: RawMatrix = [
  [[1, 1, 2, 0], [2, 1, 2, 1], [0, 2, 1, 1]],
  [[1, 0, 2, 1], [0, 2, 0, 1], [1, 2, 2, 2]],
  [[2, 0, 0, 1], [1, 1, 2, 0], [0, 1, 2, 1]],
];

describe('everyCase', () => {
  const SHAPES: RawMatrix = [['circle', 'square', 'hexagon'], ['square', 'hexagon', 'circle'], ['hexagon', 'circle', 'square']];
  const symbolPuzzle = (): RawPuzzle => {
    const marks = [[1, 2, 2, 0], [1, 0, 0, 1], [1, 0, 0, 0], [2, 0, 0, 2]];
    const options = ['circle', 'square'].flatMap((shape) => marks.map((value) => ({ marks: value, shape })));
    return {
      level: 9,
      features: [symbols('marks', 'grid2x2', 'symbolSum/row', SYMBOL_ROWS), nominal('shape', ['circle', 'square', 'hexagon'], 'latin(orientation=rising)/matrix', SHAPES)],
      hidden: [],
      question: { row: 0, column: 0 },
      options,
      answer: 3,
    };
  };

  it('accepts a puzzle whose full rows fix every case the "?" needs', () => {
    assert.deepEqual(runCheck('everyCase', symbolPuzzle()), []);
    assert.deepEqual(errors(runChecks(build(symbolPuzzle()), 1)), []);
  });

  it('asks the full lines to show 1 + 1, 1 + 2 and 2 + 2', () => {
    const rows: RawMatrix = [
      [[1, 0, 2, 1], [1, 1, 1, 0], [2, 1, 0, 1]],
      [[0, 2, 1, 1], [2, 1, 2, 0], [2, 0, 0, 1]],
      [[2, 1, 0, 2], [2, 1, 1, 0], [1, 2, 1, 2]],
    ];
    const raw = singleLayer(symbols('marks', 'grid2x2', 'symbolSum/row', rows), [[1, 2, 1, 2], [2, 2, 1, 2], [0, 2, 1, 2], [1, 1, 1, 2]], 0, 9);
    assert.match(messages(errors(runCheck('everyCase', raw))), /the full rows never show 2 \+ 2/);
  });

  it('finds a case the full rows of the intended rule leave open, whatever the options show', () => {
    const raw = singleLayer(symbols('marks', 'grid2x2', 'symbolSum/row', OPEN_ROWS), [[0, 1, 2, 1], [1, 1, 2, 1], [0, 1, 2, 2], [0, 2, 2, 1]], 0, 9);
    const found = messages(errors(runCheck('everyCase', raw)));
    assert.match(found, /leave a case open: the "\?" could also be \[1,1,2,1\]/);
    assert.doesNotMatch(found, /\(option/);
  });
});

describe('tableCounterRule', () => {
  const raw = singleLayer(symbols('marks', 'grid2x2', 'symbolSum/row', OPEN_ROWS), [[0, 1, 2, 1], [2, 2, 0, 0], [0, 1, 2, 2], [0, 2, 2, 1]], 0, 9);

  it('finds a table per place of another arrangement that leads to an option', () => {
    assert.match(messages(errors(runCheck('tableCounterRule', raw))), /a table per place fitting the full rows, then rotate180 leads to \[2,2,0,0\] \(option B\)/);
  });

  it('charges the tables it tries as line work, so the work budget bounds them', () => {
    const meter = meterFor({ budget: Number.POSITIVE_INFINITY, timeLimitMs: Number.POSITIVE_INFINITY });
    everyCase.run(createContext(build(raw), 1, meter));
    // The "?" alone is open: every one of the 81 values of a 2×2 grid is tried once.
    assert.equal(meter.assignments.line, 81);
  });

  it('leaves that finding out of everyCase, which depends only on the matrix', () => {
    assert.doesNotMatch(messages(runCheck('everyCase', raw)), /table per place/);
  });
});
