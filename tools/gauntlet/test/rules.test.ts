import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fromPlaces as p } from '../src/bits.ts';
import { domainOf, type FeatureKind } from '../src/features.ts';
import type { Matrix } from '../src/matrix.ts';
import { findRule, rulesFor } from '../src/rules/index.ts';
import { ruleHolds, type LineRule, type PlaceWise, type Rule } from '../src/rules/types.ts';
import { PLACE_LAYOUT_NAMES, type LayoutName } from '../src/layouts.ts';
import { SET_OPERATIONS, applySetOperation } from '../src/rules/sets.ts';
import { formatRuleId } from '../src/rules/id.ts';
import { sameFunction } from '../src/rules/equivalence.ts';

const COUNT: FeatureKind = { type: 'ordinal', min: 0, max: 9 };
const POSITION: FeatureKind = { type: 'cyclic', size: 8 };
const FILL: FeatureKind = { type: 'nominal', values: ['black', 'white', 'gray'] };
const HALVES: FeatureKind = { type: 'placeset', layout: 'halves6' };
const CORNERS: FeatureKind = { type: 'placeset', layout: 'corners4' };

function rule(kind: FeatureKind, id: string): Rule {
  const found = findRule(kind, id);
  if (found === undefined) throw new Error(`No rule ${id}`);
  return found;
}

function holds(kind: FeatureKind, id: string, matrix: Matrix<number>): boolean {
  return ruleHolds(rule(kind, id), matrix);
}

describe('rule catalogue', () => {
  it('gives every rule a unique id that survives formatting', () => {
    for (const kind of [COUNT, POSITION, FILL, HALVES]) {
      const ids = rulesFor(kind).map((candidate) => candidate.key);
      assert.equal(new Set(ids).size, ids.length);
      rulesFor(kind).forEach((candidate) => assert.equal(formatRuleId(candidate.id), candidate.key));
    }
  });

  it('offers set operations only for place sets and arithmetic only for ordinal scales', () => {
    const families = (kind: FeatureKind): Set<string> => new Set(rulesFor(kind).map((candidate) => candidate.id.family));
    assert.equal(families(HALVES).has('setOperation'), true);
    assert.equal(families(FILL).has('setOperation'), false);
    assert.equal(families(COUNT).has('linear'), true);
    assert.equal(families(POSITION).has('linear'), false);
    assert.equal(families(FILL).has('progression'), false);
  });

  it('runs every line rule along rows, columns and both diagonals', () => {
    const scopes = new Set(rulesFor(COUNT).filter((candidate) => candidate.id.family === 'constant').map((candidate) => candidate.id.scope));
    assert.deepEqual([...scopes].sort(), ['antiDiagonal', 'column', 'diagonal', 'row']);
  });

  it('makes diagonals more expensive than rows and columns', () => {
    assert.ok(rule(COUNT, 'constant/diagonal').descriptionLength > rule(COUNT, 'constant/row').descriptionLength);
    assert.equal(rule(COUNT, 'constant/row').descriptionLength, rule(COUNT, 'constant/column').descriptionLength);
  });
});

describe('basic rules', () => {
  it('constant: every line keeps its value', () => {
    assert.equal(holds(FILL, 'constant/row', [[0, 0, 0], [2, 2, 2], [1, 1, 1]]), true);
    assert.equal(holds(FILL, 'constant/row', [[0, 0, 1], [2, 2, 2], [1, 1, 1]]), false);
  });

  it('Latin: every row and every column holds the three values once, on rising or falling stripes', () => {
    const rising: Matrix<number> = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    const falling: Matrix<number> = [[0, 1, 2], [2, 0, 1], [1, 2, 0]];
    const rowsOnly: Matrix<number> = [[0, 1, 2], [2, 0, 1], [0, 2, 1]];
    assert.equal(holds(FILL, 'latin(orientation=rising)/matrix', rising), true);
    assert.equal(holds(FILL, 'latin(orientation=rising)/matrix', falling), false);
    assert.equal(holds(FILL, 'latin(orientation=falling)/matrix', falling), true);
    assert.equal(holds(FILL, 'latin(orientation=falling)/matrix', rising), false);
    assert.equal(holds(FILL, 'latin(orientation=rising)/matrix', rowsOnly), false);
    assert.equal(holds(FILL, 'latin(orientation=falling)/matrix', rowsOnly), false);
    assert.equal(holds(COUNT, 'latin(orientation=rising)/matrix', [[1, 2, 3], [2, 3, 1], [3, 1, 2]]), true);
    assert.equal(holds(COUNT, 'latin(orientation=rising)/matrix', [[1, 1, 1], [1, 1, 1], [1, 1, 1]]), false);
  });

  it('Distribute Three: every line of its direction holds the same three values once', () => {
    const rowsOnly: Matrix<number> = [[0, 1, 2], [2, 0, 1], [0, 2, 1]];
    assert.equal(holds(FILL, 'distributeThree/row', rowsOnly), true);
    assert.equal(holds(FILL, 'distributeThree/column', rowsOnly), false);
    assert.equal(holds(FILL, 'distributeThree/row', [[0, 1, 2], [2, 0, 0], [0, 2, 1]]), false);
    assert.equal(holds(COUNT, 'distributeThree/row', [[1, 2, 3], [2, 3, 4], [3, 1, 2]]), false);
  });

  it('rates a Latin square at level II and Distribute Three at level IV', () => {
    assert.equal(rule(FILL, 'latin(orientation=rising)/matrix').level, 2);
    assert.equal(rule(FILL, 'latin(orientation=falling)/matrix').level, 2);
    assert.equal(rule(FILL, 'distributeThree/row').level, 4);
    assert.equal(rule(FILL, 'distributeThree/column').level, 4);
  });

  it('all different: no value appears twice in the matrix', () => {
    assert.equal(holds(COUNT, 'allDifferent/matrix', [[0, 1, 2], [3, 4, 5], [6, 7, 8]]), true);
    assert.equal(holds(COUNT, 'allDifferent/matrix', [[0, 1, 2], [3, 4, 5], [6, 7, 0]]), false);
  });
});

describe('progressions', () => {
  it('free start: the same step in every line', () => {
    assert.equal(holds(COUNT, 'progression(start=free,step=2)/row', [[1, 3, 5], [0, 2, 4], [4, 6, 8]]), true);
    assert.equal(holds(COUNT, 'progression(start=free,step=2)/row', [[1, 3, 5], [0, 2, 3], [4, 6, 8]]), false);
    assert.equal(holds(COUNT, 'progression(start=free,step=-1)/column', [[3, 5, 7], [2, 4, 6], [1, 3, 5]]), true);
  });

  it('wraps around on cyclic features', () => {
    assert.equal(holds(POSITION, 'progression(start=free,step=3)/row', [[6, 1, 4], [0, 3, 6], [7, 2, 5]]), true);
  });

  it('both directions: steps to the right and downward are fixed', () => {
    assert.equal(holds(COUNT, 'progression(across=1,down=-1)/matrix', [[3, 4, 5], [2, 3, 4], [1, 2, 3]]), true);
    assert.equal(holds(COUNT, 'progression(across=1,down=-1)/matrix', [[3, 4, 5], [2, 3, 4], [0, 1, 2]]), false);
  });

  it('variable step: the step changes by a fixed amount within the line', () => {
    assert.equal(holds(POSITION, 'variableStep(change=1,first=1)/row', [[0, 1, 3], [5, 6, 0], [2, 3, 5]]), true);
    assert.equal(holds(POSITION, 'variableStep(change=1,first=1)/row', [[0, 1, 2], [5, 6, 0], [2, 3, 5]]), false);
  });

  it('step by line: the step changes by a fixed amount from line to line', () => {
    assert.equal(holds(POSITION, 'stepByLine(change=1,first=-1)/column', [[4, 2, 0], [3, 2, 1], [2, 2, 2]]), true);
  });

  it('reading order: a progression through all nine fields', () => {
    assert.equal(holds(COUNT, 'sequence(order=reading,step=1)/matrix', [[0, 1, 2], [3, 4, 5], [6, 7, 8]]), true);
    assert.equal(holds(COUNT, 'sequence(order=snake,step=1)/matrix', [[0, 1, 2], [5, 4, 3], [6, 7, 8]]), true);
  });
});

describe('arithmetic', () => {
  it('linear: field 3 = a * field 1 + b * field 2 + offset', () => {
    assert.equal(holds(COUNT, 'linear(a=1,b=1,offset=0)/row', [[1, 2, 3], [2, 2, 4], [3, 1, 4]]), true);
    assert.equal(holds(COUNT, 'linear(a=1,b=1,offset=-1)/row', [[2, 3, 4], [2, 2, 3], [2, 2, 3]]), true);
    assert.equal(holds(COUNT, 'linear(a=1,b=-1,offset=0)/row', [[5, 2, 3], [4, 4, 0], [3, 1, 2]]), true);
  });

  it('absolute difference', () => {
    assert.equal(holds(COUNT, 'absoluteDifference(offset=0)/row', [[2, 5, 3], [4, 4, 0], [1, 3, 2]]), true);
  });

  it('constant sum per line', () => {
    assert.equal(holds(COUNT, 'constantSum(sum=6)/row', [[1, 2, 3], [4, 0, 2], [2, 2, 2]]), true);
    assert.equal(holds(COUNT, 'constantSum(sum=6)/row', [[1, 2, 3], [4, 0, 1], [2, 2, 2]]), false);
  });
});

describe('set operations', () => {
  it('covers all sixteen boolean functions with the truth tables of their names', () => {
    assert.equal(SET_OPERATIONS.length, 16);
    const first = p([0, 1]);
    const second = p([1, 2]);
    assert.equal(applySetOperation('or', first, second, 4), p([0, 1, 2]));
    assert.equal(applySetOperation('and', first, second, 4), p([1]));
    assert.equal(applySetOperation('xor', first, second, 4), p([0, 2]));
    assert.equal(applySetOperation('firstErasedBySecond', first, second, 4), p([0]));
    assert.equal(applySetOperation('secondErasedByFirst', first, second, 4), p([2]));
    assert.equal(applySetOperation('nor', first, second, 4), p([3]));
    assert.equal(applySetOperation('xnor', first, second, 4), p([1, 3]));
  });

  it('operation: field 3 from field 1 and 2 in every line', () => {
    const matrix: Matrix<number> = [
      [p([0]), p([1]), p([0, 1])],
      [p([2]), p([2, 3]), p([2, 3])],
      [p([]), p([3]), p([3])],
    ];
    assert.equal(holds(CORNERS, 'setOperation(op=or)/row', matrix), true);
    assert.equal(holds(CORNERS, 'setOperation(op=xor)/row', matrix), false);
  });

  it('operation with post-processing: union, then top and bottom swapped', () => {
    const matrix: Matrix<number> = [
      [p([0, 4]), p([1, 4, 5]), p([1, 2, 3, 4])],
      [p([2, 3]), p([0, 3]), p([0, 3, 5])],
      [p([1, 5]), p([0, 1]), p([2, 3, 4])],
    ];
    assert.equal(holds(HALVES, 'setOperation(op=or,post=mirrorTopBottom)/row', matrix), true);
    assert.equal(holds(HALVES, 'setOperation(op=or)/row', matrix), false);
  });

  it('symmetry step: every field is the previous one turned or mirrored', () => {
    const matrix: Matrix<number> = [
      [p([0]), p([1]), p([2])],
      [p([0, 1]), p([1, 2]), p([2, 3])],
      [p([3]), p([0]), p([1])],
    ];
    assert.equal(holds(CORNERS, 'symmetryStep(by=rotate90)/row', matrix), true);
    assert.equal(holds(CORNERS, 'symmetryStep(by=rotate270)/row', matrix), false);
  });

  it('inversion: every field is the complement of the previous one', () => {
    const matrix: Matrix<number> = [
      [p([0]), p([1, 2, 3]), p([0])],
      [p([0, 1]), p([2, 3]), p([0, 1])],
      [p([]), p([0, 1, 2, 3]), p([])],
    ];
    assert.equal(holds(CORNERS, 'inversion/row', matrix), true);
  });

  it('knows which operations can be computed backward from field 3', () => {
    assert.equal(rule(HALVES, 'setOperation(op=xor)/row').operation, 'invertible');
    assert.equal(rule(HALVES, 'setOperation(op=or)/row').operation, 'forwardOnly');
    assert.equal(rule(COUNT, 'linear(a=1,b=1,offset=0)/row').operation, 'invertible');
    assert.equal(rule(COUNT, 'absoluteDifference(offset=0)/row').operation, 'forwardOnly');
    assert.equal(rule(COUNT, 'latin(orientation=rising)/matrix').operation, 'none');
  });

  it('ranks the obvious operations cheaper than the unusual ones', () => {
    const lengthOf = (op: string): number => rule(HALVES, `setOperation(op=${op})/row`).descriptionLength;
    assert.ok(lengthOf('or') < lengthOf('xor'));
    assert.ok(lengthOf('xor') < lengthOf('nor'));
    assert.ok(lengthOf('nor') < lengthOf('firstImpliesSecond'));
    assert.ok(lengthOf('or') < rule(HALVES, 'setOperation(op=or,post=mirrorTopBottom)/row').descriptionLength);
  });
});

describe('levels on an attribute', () => {
  const corners: FeatureKind = { type: 'ordinal', min: 0, max: 8 };
  const level = (id: string, attribute: string | null): number | undefined => findRule(corners, id, attribute)?.level;

  it('makes progression ±1 in both directions a level II rule on the number of corners', () => {
    assert.equal(level('progression(across=1,down=-1)/matrix', null), 1);
    assert.equal(level('progression(across=1,down=-1)/matrix', 'corners'), 2);
  });

  it('keeps higher progressions and other families where they are', () => {
    assert.equal(level('progression(start=free,step=1)/row', 'corners'), 4);
    assert.equal(level('progression(start=free,step=2)/row', 'corners'), 5);
    assert.equal(level('constant/row', 'corners'), 1);
    assert.equal(level('latin(orientation=rising)/matrix', 'corners'), 2);
  });

  it('makes Latin and Distribute Three with an empty value level V rules', () => {
    const withEmpty: FeatureKind = { type: 'nominal', values: ['black', 'white', 'empty'] };
    const of = (kind: FeatureKind, id: string): number | undefined => findRule(kind, id)?.level;
    assert.equal(of(withEmpty, 'latin(orientation=rising)/matrix'), 5);
    assert.equal(of(withEmpty, 'distributeThree/column'), 5);
    assert.equal(of(withEmpty, 'constant/row'), 1);
    assert.equal(of(FILL, 'latin(orientation=rising)/matrix'), 2);
    assert.equal(of(FILL, 'distributeThree/column'), 4);
  });

  it('rates a Latin square with an unused empty value as level II', () => {
    const unused: FeatureKind = { type: 'nominal', values: ['black', 'white', 'empty'], usesEmpty: false };
    assert.equal(findRule(unused, 'latin(orientation=rising)/matrix')?.level, 2);
  });

  it('rates spirals, rotation and movement by their attribute', () => {
    const strokes: FeatureKind = { type: 'ordinal', min: 0, max: 12 };
    const of = (kind: FeatureKind, id: string, attribute: string): number | undefined => findRule(kind, id, attribute)?.level;
    assert.equal(of(strokes, 'progression(across=1,down=1)/matrix', 'spiral'), 2);
    assert.equal(of(strokes, 'progression(start=free,step=1)/row', 'spiral'), 4);
    assert.equal(of(strokes, 'progression(start=free,step=-2)/row', 'spiral'), 5);
    assert.equal(of(strokes, 'progression(across=2,down=1)/matrix', 'spiral'), 5);
    assert.equal(of(strokes, 'progression(start=free,step=3)/row', 'spiral'), 6);
    assert.equal(of({ type: 'cyclic', size: 4 }, 'progression(across=1,down=1)/matrix', 'rotation'), 2);
    assert.equal(of({ type: 'cyclic', size: 8 }, 'progression(across=1,down=1)/matrix', 'movement'), 4);
    assert.equal(of({ type: 'cyclic', size: 8 }, 'progression(start=free,step=2)/row', 'movement'), 5);
  });

  it('keeps the catalogue of a kind without attribute apart from that of an attribute', () => {
    const strokes: FeatureKind = { type: 'ordinal', min: 0, max: 12 };
    const level = (attribute: string | null): number | undefined => findRule(strokes, 'progression(across=1,down=1)/matrix', attribute)?.level;
    assert.deepEqual([level(null), level('spiral'), level(null)], [1, 2, 1]);
  });
});

describe('equivalent rules', () => {
  const kind: FeatureKind = { type: 'placeset', layout: 'grid2x2' };
  const rule = (id: string): Rule => {
    const found = findRule(kind, id);
    assert.ok(found !== undefined, id);
    return found;
  };

  it('treats the same function in another notation as the same rule', () => {
    assert.equal(sameFunction(kind, rule('setOperation(op=xor,post=complement)/row'), rule('setOperation(op=xnor)/row')), true);
    assert.equal(sameFunction(kind, rule('setOperation(op=or,post=complement)/row'), rule('setOperation(op=nor)/row')), true);
  });

  it('tells different functions, directions and matrix rules apart', () => {
    assert.equal(sameFunction(kind, rule('setOperation(op=xor)/row'), rule('setOperation(op=xnor)/row')), false);
    assert.equal(sameFunction(kind, rule('setOperation(op=xnor)/column'), rule('setOperation(op=xnor)/row')), false);
    assert.equal(sameFunction(kind, rule('latin(orientation=rising)/matrix'), rule('latin(orientation=rising)/matrix')), false);
  });
});

describe('the place-wise form of a line rule', () => {
  const SMALL_LAYOUTS = ['corners4', 'edges4', 'grid2x2'] as const;
  const kindsOf = (layout: LayoutName): readonly FeatureKind[] => [{ type: 'placeset', layout }, { type: 'symbols', layout }];
  const placeWiseRules = (kind: FeatureKind): readonly (LineRule & { readonly placeWise: PlaceWise })[] =>
    rulesFor(kind).flatMap((found) => (found.form === 'line' && found.placeWise !== null && found.scope === 'row' ? [{ ...found, placeWise: found.placeWise }] : []));
  const digitAt = (value: number, place: number, base: number): number => Math.floor(value / base ** place) % base;
  const holdsEveryGroup = (form: PlaceWise, values: readonly [number, number, number]): boolean =>
    form.groups.every((group) => form.holdsAt(...(group.map((place, step) => digitAt(values[step] ?? 0, place, form.base)) as [number, number, number])));

  it('is given to every set operation, transform step and symbol operation', () => {
    for (const layout of PLACE_LAYOUT_NAMES) {
      for (const kind of kindsOf(layout)) {
        const lineRules = rulesFor(kind).filter((found): found is LineRule => found.form === 'line');
        const families = new Set(lineRules.filter((found) => (found.placeWise ?? null) === null).map((found) => found.id.family));
        for (const family of ['setOperation', 'inversion', 'symmetryStep', 'symbolSum', 'symbolDifference']) assert.ok(!families.has(family), `${layout} ${family}`);
      }
    }
  });

  it('reads each place of each field in exactly one group', () => {
    for (const layout of PLACE_LAYOUT_NAMES) {
      for (const kind of kindsOf(layout)) {
        for (const found of placeWiseRules(kind)) {
          const { groups, places } = found.placeWise;
          for (const step of [0, 1, 2]) {
            assert.deepEqual(groups.map((group) => group[step]).sort((a, b) => (a ?? 0) - (b ?? 0)), Array.from({ length: places }, (_, place) => place), `${found.key} on ${layout}`);
          }
        }
      }
    }
  });

  it('holds exactly when every group holds, on the layouts of four places', () => {
    for (const layout of SMALL_LAYOUTS) {
      for (const found of placeWiseRules({ type: 'placeset', layout })) {
        const domain = domainOf({ type: 'placeset', layout });
        for (const a of domain) for (const b of domain) for (const c of domain) {
          assert.equal(holdsEveryGroup(found.placeWise, [a, b, c]), found.holds(a, b, c), `${found.key} on ${layout}: ${a} ${b} ${c}`);
        }
      }
      for (const found of placeWiseRules({ type: 'symbols', layout })) {
        // Symbol operations give one field 3 per pair: it and every value one digit away decide the equivalence.
        const domain = domainOf({ type: 'symbols', layout });
        for (const a of domain) for (const b of domain) {
          const third = found.third?.(a, b) ?? 0;
          const near = [third, ...[0, 1, 2, 3].flatMap((place) => [1, 2].map((shift) => third + ((digitAt(third, place, 3) + shift) % 3 - digitAt(third, place, 3)) * 3 ** place))];
          for (const c of near) assert.equal(holdsEveryGroup(found.placeWise, [a, b, c]), found.holds(a, b, c), `${found.key} on ${layout}: ${a} ${b} ${c}`);
        }
      }
    }
  });

  it('covers the whole domain: every product of group digits is a value of the kind', () => {
    for (const layout of PLACE_LAYOUT_NAMES) {
      for (const kind of kindsOf(layout)) {
        for (const found of placeWiseRules(kind)) assert.equal(domainOf(kind).length, found.placeWise.base ** found.placeWise.places, `${found.key} on ${layout}`);
      }
    }
  });
});
