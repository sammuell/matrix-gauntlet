import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fromPlaces as p } from '../src/bits.ts';
import { viewsOf, type View } from '../src/derived.ts';
import { eliminate } from '../src/eliminate.ts';
import { solutionTable, candidates, solveRule, type Candidate } from '../src/solve.ts';
import { findRule } from '../src/rules/index.ts';
import { matrixRule } from '../src/rules/types.ts';
import { ALL_POSITIONS } from '../src/matrix.ts';
import { LINE_ASSIGNMENT_WORK, MATRIX_ASSIGNMENT_WORK, meterFor } from '../src/workMeter.ts';
import { build, nominal, ordinal, placeset, singleLayer, type RawPuzzle } from './helpers.ts';
import { OR_FLIP_OPTIONS_WITHOUT_BLOCKER, orFlipPuzzle } from './puzzles.ts';

function view(raw: RawPuzzle, name: string): View {
  const found = viewsOf(build(raw)).find((candidate) => candidate.name === name);
  if (found === undefined) throw new Error(`No view ${name}`);
  return found;
}

function solutionsOf(raw: RawPuzzle, viewName: string, ruleId: string): readonly number[] | null {
  const puzzle = build(raw);
  const target = view(raw, viewName);
  const rule = findRule(target.kind, ruleId);
  if (rule === undefined) throw new Error(`No rule ${ruleId}`);
  const solved = solveRule(puzzle, target, rule);
  return solved === null ? null : [...solved].sort((a, b) => a - b);
}

function byKey(list: readonly Candidate[], key: string): Candidate | undefined {
  return list.find((candidate) => candidate.rule.key === key);
}

describe('derived views', () => {
  it('offers every feature itself at no extra description length', () => {
    const circles = view(orFlipPuzzle(), 'circles');
    assert.equal(circles.extraDescriptionLength, 0);
    assert.equal(circles.values[0][0], p([0, 4]));
  });

  it('counts the occupied places of a place set', () => {
    const count = view(orFlipPuzzle(), 'circles.count');
    assert.deepEqual(count.values, [[2, 3, 4], [2, 2, 3], [2, 2, 3]]);
    assert.deepEqual(count.kind, { type: 'ordinal', min: 0, max: 6 });
    assert.equal(count.extraDescriptionLength, 1);
  });

  it('counts the places of every region of the layout', () => {
    assert.deepEqual(view(orFlipPuzzle(), 'circles.top').values, [[1, 1, 2], [1, 1, 1], [1, 2, 1]]);
    assert.deepEqual(view(orFlipPuzzle(), 'circles.bottom').values, [[1, 2, 2], [1, 1, 2], [1, 0, 2]]);
  });

  it('evaluates derived views on the options too', () => {
    const puzzle = build(orFlipPuzzle());
    const count = view(orFlipPuzzle(), 'circles.count');
    assert.deepEqual(puzzle.options.map((option) => count.valueOfOption(option)), [3, 3, 2, 2, 3, 3]);
  });

  it('adds up the elements of several place-set layers', () => {
    const raw = singleLayer(placeset('dots', 'corners4', 'constant/row', [[[0], [0], [0]], [[1], [1], [1]], [[2], [2], [2]]]), [[2]], 0);
    const twoLayers: RawPuzzle = {
      ...raw,
      features: [...raw.features, placeset('bars', 'edges4', 'constant/row', [[[0, 1], [0, 1], [0, 1]], [[1], [1], [1]], [[], [], []]])],
      options: [{ dots: [2], bars: [] }],
    };
    assert.deepEqual(view(twoLayers, 'elements').values, [[3, 3, 3], [2, 2, 2], [1, 1, 1]]);
  });
});

describe('solver', () => {
  it('finds the solution of the intended rule', () => {
    assert.deepEqual(solutionsOf(orFlipPuzzle(), 'circles', 'setOperation(op=or,post=mirrorTopBottom)/row'), [p([2, 3, 4])]);
  });

  it('returns null for a rule that contradicts the visible fields', () => {
    assert.equal(solutionsOf(orFlipPuzzle(), 'circles', 'setOperation(op=xor)/row'), null);
  });

  it('finds the counting rule that the overlap of one place creates', () => {
    assert.deepEqual(solutionsOf(orFlipPuzzle(), 'circles.count', 'linear(a=1,b=1,offset=-1)/row'), [3]);
    assert.deepEqual(solutionsOf(orFlipPuzzle(), 'circles.count', 'linear(a=0,b=1,offset=1)/row'), [3]);
  });

  it('reconstructs a hidden field when Latin leaves exactly one value', () => {
    const raw: RawPuzzle = {
      ...singleLayer(nominal('fill', ['black', 'white', 'gray'], 'latin(orientation=rising)/matrix', [
        ['black', 'white', 'gray'],
        ['white', 'gray', 'black'],
        ['gray', 'black', 'white'],
      ]), ['white', 'black', 'gray'], 0, 6),
      hidden: [{ row: 0, column: 1 }],
    };
    assert.deepEqual(solutionsOf(raw, 'fill', 'latin(orientation=rising)/matrix'), [1]);
  });

  it('tells progressions of ±1 and ±2 apart', () => {
    const raw = singleLayer(ordinal('size', 1, 9, 'progression(start=free,step=2)/row', [[1, 3, 5], [2, 4, 6], [3, 5, 7]]), [7, 6, 8, 5], 0);
    assert.equal(solutionsOf(raw, 'size', 'progression(start=free,step=1)/row'), null);
    assert.deepEqual(solutionsOf(raw, 'size', 'progression(start=free,step=2)/row'), [7]);
  });

  it('sees OR and XOR give different solutions when no visible row shows a shared place', () => {
    const raw = singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
      [[0], [1], [0, 1]],
      [[2], [3], [2, 3]],
      [[0, 1], [1], [0, 1]],
    ]), [[0, 1], [0], [1], [0, 2]], 0, 6);
    const list = candidates(build(raw), view(raw, 'dots'));
    assert.deepEqual([...(byKey(list, 'setOperation(op=or)/row')?.solutions ?? [])], [p([0, 1])]);
    assert.deepEqual([...(byKey(list, 'setOperation(op=xor)/row')?.solutions ?? [])], [p([0])]);
  });

  it('leaves several solutions for an inverse problem with OR', () => {
    const raw: RawPuzzle = {
      ...singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
        [[0], [1], [0, 1]],
        [[2], [2, 3], [2, 3]],
        [[0], [1], [0, 1]],
      ]), [[0]], 0, 7),
      question: { row: 2, column: 0 },
    };
    const solutions = solutionsOf(raw, 'dots', 'setOperation(op=or)/row');
    assert.ok(solutions !== null && solutions.length > 1);
  });

  it('can solve with more fields treated as unknown', () => {
    const puzzle = build(orFlipPuzzle());
    const target = view(orFlipPuzzle(), 'circles');
    const rule = findRule(target.kind, 'setOperation(op=or,post=mirrorLeftRight)/row');
    assert.ok(rule !== undefined);
    assert.equal(solveRule(puzzle, target, rule), null);
    const onlyFirstRow = { unknown: ALL_POSITIONS.filter((position) => position.row > 0) };
    assert.notEqual(solveRule(puzzle, target, rule, onlyFirstRow), null);
  });

  it('stops at the first completion when only existence matters', () => {
    const raw: RawPuzzle = {
      ...singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
        [[0], [1], [0, 1]],
        [[2], [2, 3], [2, 3]],
        [[0], [1], [0, 1]],
      ]), [[0]], 0, 7),
      question: { row: 2, column: 0 },
    };
    const puzzle = build(raw);
    const target = view(raw, 'dots');
    const rule = findRule(target.kind, 'setOperation(op=or)/row');
    assert.ok(rule !== undefined);
    assert.equal(solveRule(puzzle, target, rule, { firstOnly: true })?.size, 1);
    const latin = findRule(target.kind, 'distributeThree/row');
    assert.ok(latin !== undefined);
    const onlyFirstRow = { unknown: ALL_POSITIONS.filter((position) => position.row > 0), firstOnly: true };
    assert.equal(solveRule(puzzle, target, latin, onlyFirstRow)?.size, 1);
  });

  it('groups consistent rules by their solution, cheapest first', () => {
    const table = solutionTable(candidates(build(orFlipPuzzle()), view(orFlipPuzzle(), 'circles.count')));
    const three = table.get(3) ?? [];
    assert.ok(three.length > 1);
    assert.ok(three.every((candidate, index) => index === 0 || (three[index - 1]?.descriptionLength ?? 0) <= candidate.descriptionLength));
  });
});

describe('eliminate', () => {
  it('keeps the options whose values every chosen view allows', () => {
    const puzzle = build(orFlipPuzzle());
    const views = viewsOf(puzzle);
    const count = views.find((candidate) => candidate.name === 'circles.count');
    const color = views.find((candidate) => candidate.name === 'color');
    assert.ok(count !== undefined && color !== undefined);
    const kept = eliminate(puzzle, [
      { view: count, allowed: new Set([3]) },
      { view: color, allowed: new Set([1]) },
    ]);
    assert.deepEqual(kept, [0, 4]);
    const withoutBlocker = build(orFlipPuzzle(OR_FLIP_OPTIONS_WITHOUT_BLOCKER));
    assert.deepEqual(eliminate(withoutBlocker, [
      { view: count, allowed: new Set([3]) },
      { view: color, allowed: new Set([1]) },
    ]), [4]);
  });
});

describe('work of the solver', () => {
  const NEVER = Number.POSITIVE_INFINITY;
  /** Hidden at the start of the bottom row: that row has one free field before the rule computes the third. */
  const progression: RawPuzzle = {
    ...singleLayer(ordinal('size', 1, 9, 'progression(start=free,step=2)/row', [[1, 3, 5], [2, 4, 6], [3, 5, 7]]), [7, 6, 8, 5], 0),
    hidden: [{ row: 2, column: 0 }],
  };
  const latin: RawPuzzle = {
    ...singleLayer(nominal('fill', ['black', 'white', 'gray'], 'latin(orientation=rising)/matrix', [
      ['black', 'white', 'gray'],
      ['white', 'gray', 'black'],
      ['gray', 'black', 'white'],
    ]), ['white', 'black', 'gray'], 0, 6),
    hidden: [{ row: 0, column: 1 }],
  };

  function workOf(raw: RawPuzzle, viewName: string, ruleId: string, firstOnly = false): number {
    const target = view(raw, viewName);
    const rule = findRule(target.kind, ruleId);
    if (rule === undefined) throw new Error(`No rule ${ruleId}`);
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    solveRule(build(raw), target, rule, { firstOnly, meter });
    return meter.used;
  }

  it('charges a line search one unit per assignment tried', () => {
    // Two full rows try one assignment each; the bottom row tries all 9 sizes for its hidden field.
    assert.equal(workOf(progression, 'size', 'progression(start=free,step=2)/row'), (1 + 1 + 9) * LINE_ASSIGNMENT_WORK);
  });

  it('charges a matrix search more per assignment', () => {
    // Two unknown fields over three fills: 9 assignments.
    assert.equal(workOf(latin, 'fill', 'latin(orientation=rising)/matrix'), 9 * MATRIX_ASSIGNMENT_WORK);
  });

  it('charges less when the first completion is enough', () => {
    const full = workOf(progression, 'size', 'progression(start=free,step=2)/row');
    assert.ok(workOf(progression, 'size', 'progression(start=free,step=2)/row', true) < full);
  });

  it('stops a matrix search at the same assignment when the first completion is enough', () => {
    // Hidden field 1,2 steps slower than the "?": its correct size 3 is the third of nine, then the "?" 7 the seventh.
    const sizes: RawPuzzle = {
      ...singleLayer(ordinal('size', 1, 9, 'progression(across=2,down=1)/matrix', [[1, 3, 5], [2, 4, 6], [3, 5, 7]]), [7, 6, 8, 5], 0),
      hidden: [{ row: 0, column: 1 }],
    };
    assert.equal(workOf(sizes, 'size', 'progression(across=2,down=1)/matrix', true), (2 * 9 + 7) * MATRIX_ASSIGNMENT_WORK);
    assert.equal(workOf(latin, 'fill', 'latin(orientation=rising)/matrix', true), 9 * MATRIX_ASSIGNMENT_WORK);
  });

  it('shows a matrix rule every assignment in order, the last unknown field stepping fastest', () => {
    const target = view(latin, 'fill');
    const seen: string[] = [];
    const recording = matrixRule({ family: 'recording', descriptionLength: 0, contributions: [] }, 'matrix', false, (matrix) => {
      seen.push(`${matrix[0][1]}${matrix[2][2]}`);
      return false;
    });
    solveRule(build(latin), target, recording);
    assert.deepEqual(seen, ['00', '01', '02', '10', '11', '12', '20', '21', '22']);
  });

  it('finds the same solutions with a meter as without', () => {
    const target = view(progression, 'size');
    const rule = findRule(target.kind, 'progression(start=free,step=2)/row');
    assert.ok(rule !== undefined);
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    assert.deepEqual(solveRule(build(progression), target, rule, { meter }), solveRule(build(progression), target, rule));
  });
});
