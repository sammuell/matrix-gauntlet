import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fromPlaces as p } from '../src/bits.ts';
import { viewsOf, type View } from '../src/derived.ts';
import { eliminate } from '../src/eliminate.ts';
import { solutionTable, candidates, limitSearch, questionLineValues, SearchTooLargeError, solveRule, unknownPositions, type Candidate } from '../src/solve.ts';
import { findRule, rulesFor } from '../src/rules/index.ts';
import { lineRule, matrixRule } from '../src/rules/types.ts';
import { ALL_POSITIONS, linesOf, samePosition, valueAt, type Matrix, type Position } from '../src/matrix.ts';
import { domainOf, type FeatureKind } from '../src/features.ts';
import { layoutOf, type LayoutName } from '../src/layouts.ts';
import { toPlaces } from '../src/bits.ts';
import { toDigits } from '../src/symbols.ts';
import type { Puzzle } from '../src/model.ts';
import type { LineRule, MatrixRule } from '../src/rules/types.ts';
import { meterFor, SEARCH_LIMIT, WORK_WEIGHTS } from '../src/workMeter.ts';
import { build, nominal, ordinal, placeset, singleLayer, symbols, type RawMatrix, type RawPuzzle, type RawValue } from './helpers.ts';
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
    assert.equal(workOf(progression, 'size', 'progression(start=free,step=2)/row'), (1 + 1 + 9) * WORK_WEIGHTS.line);
  });

  it('charges a matrix search more per assignment', () => {
    // Two unknown fields over three fills: 9 assignments.
    assert.equal(workOf(latin, 'fill', 'latin(orientation=rising)/matrix'), 9 * WORK_WEIGHTS.matrix);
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
    assert.equal(workOf(sizes, 'size', 'progression(across=2,down=1)/matrix', true), (2 * 9 + 7) * WORK_WEIGHTS.matrix);
    assert.equal(workOf(latin, 'fill', 'latin(orientation=rising)/matrix', true), 9 * WORK_WEIGHTS.matrix);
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

describe('line rules in place-wise form', () => {
  const LAYOUTS = ['corners4', 'edges4', 'grid2x2'] as const;
  type Kind = { readonly type: 'placeset' | 'symbols'; readonly layout: string };
  const INTENDED = { placeset: 'setOperation(op=xor)/row', symbols: 'symbolSum/row' } as const;
  /** The "?" and the fields treated as unknown besides it: one unknown field per line, two on the "?" line, and one off it. */
  const UNKNOWNS: readonly (readonly [Position, readonly Position[]])[] = [
    [{ row: 2, column: 0 }, []],
    [{ row: 2, column: 1 }, []],
    [{ row: 2, column: 2 }, []],
    [{ row: 2, column: 0 }, [{ row: 2, column: 1 }]],
    [{ row: 2, column: 1 }, [{ row: 2, column: 2 }]],
    [{ row: 2, column: 2 }, [{ row: 2, column: 0 }]],
    [{ row: 2, column: 2 }, [{ row: 1, column: 0 }]],
  ];

  function rawValue(kind: Kind, value: number): RawValue {
    const places = layoutOf(kind.layout as LayoutName).size;
    return kind.type === 'placeset' ? toPlaces(value) : toDigits(value, places);
  }

  function marksOf(puzzle: Puzzle): View {
    const found = viewsOf(puzzle).find((candidate) => candidate.name === 'marks');
    if (found === undefined) throw new Error('No view marks');
    return found;
  }

  /** Rows that follow the rule, the first fields drawn by a fixed sequence; `broken` changes the top-left field. */
  function puzzleFor(kind: Kind, rule: LineRule, question: Position, broken: boolean): Puzzle {
    const domain = domainOf(kind as FeatureKind).length;
    const rows = [0, 1, 2].map((row) => {
      const first = (row * 37 + 11) % domain;
      const second = (row * 53 + 29) % domain;
      return [first, second, rule.third?.(first, second) ?? 0];
    });
    if (broken) rows[0] = [((rows[0]?.[0] ?? 0) + 1) % domain, rows[0]?.[1] ?? 0, rows[0]?.[2] ?? 0];
    const values = rows.map((row) => row.map((value) => rawValue(kind, value))) as unknown as RawMatrix;
    const feature = kind.type === 'placeset' ? placeset('marks', kind.layout, INTENDED.placeset, values) : symbols('marks', kind.layout, INTENDED.symbols, values);
    return build({ ...singleLayer(feature, [rawValue(kind, 0)], 0, 10), question });
  }

  /** The brute force the place-wise search replaces: every value of every unknown field of each line, the earlier field stepping slower. */
  function bruteForce(puzzle: Puzzle, target: View, rule: LineRule, extra: readonly Position[]): readonly number[] | null {
    const unknown = [puzzle.question, ...extra];
    const domain = domainOf(target.kind);
    const solutions = new Set<number>();
    for (const line of linesOf(rule.scope)) {
      const open = line.flatMap((position, step) => (unknown.some((other) => samePosition(other, position)) ? [step] : []));
      const questionStep = line.findIndex((position) => samePosition(position, puzzle.question));
      let fits = false;
      for (let index = 0; index < domain.length ** open.length; index++) {
        const values = line.map((position) => valueAt(target.values, position));
        open.forEach((step, slot) => (values[step] = domain[Math.floor(index / domain.length ** (open.length - 1 - slot)) % domain.length] ?? 0));
        const [a = 0, b = 0, c = 0] = values;
        if (!rule.holds(a, b, c)) continue;
        fits = true;
        if (questionStep >= 0) solutions.add(values[questionStep] ?? 0);
      }
      if (!fits) return null;
    }
    return [...solutions];
  }

  it('finds the same values for the "?" as the brute force, in its order, and fits on the same lines', () => {
    for (const layout of LAYOUTS) {
      for (const type of ['placeset', 'symbols'] as const) {
        const kind: Kind = { type, layout };
        const rules = rulesFor(kind as FeatureKind).flatMap((found) => (found.form === 'line' && found.placeWise !== null && found.scope === 'row' ? [found] : []));
        assert.ok(rules.length > 0);
        for (const rule of rules) {
          for (const [question, extra] of UNKNOWNS) {
            for (const broken of [false, true]) {
              const puzzle = puzzleFor(kind, rule, question, broken);
              const target = marksOf(puzzle);
              const solved = solveRule(puzzle, target, rule, { unknown: extra });
              const expected = bruteForce(puzzle, target, rule, extra);
              assert.deepEqual(solved === null ? null : [...solved], expected, `${rule.key} on ${layout}, "?" ${question.column}, unknown ${JSON.stringify(extra)}, broken ${broken}`);
            }
          }
        }
      }
    }
  });

  it('solves a symbol rule on a 3×3 grid with fields 1 and 2 of the "?" line unknown', () => {
    const kind: Kind = { type: 'symbols', layout: 'grid3x3' };
    const rule = findRule(kind as FeatureKind, 'symbolSum/row');
    assert.ok(rule !== undefined && rule.form === 'line');
    const puzzle = puzzleFor(kind, rule, { row: 2, column: 0 }, false);
    const solved = solveRule(puzzle, marksOf(puzzle), rule, { unknown: [{ row: 2, column: 1 }] });
    assert.equal(solved?.size, 3 ** 9);
  });
});

describe('symbolic matrix rules with unseen values', () => {
  const NEVER = Number.POSITIVE_INFINITY;
  const LATIN: RawMatrix = [[1, 2, 3], [2, 3, 1], [3, 1, 2]];
  const DIFFERENT: RawMatrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const RULES = ['latin(orientation=rising)/matrix', 'latin(orientation=falling)/matrix', 'distributeThree/row', 'distributeThree/column', 'allDifferent/matrix'];
  /** Six fields off one fully visible line, as `realWork` asks; the "?" sits at the bottom right. */
  const OFF_LINE: readonly (readonly Position[])[] = [
    ALL_POSITIONS.filter((position) => position.row > 0),
    ALL_POSITIONS.filter((position) => position.column > 0),
    ALL_POSITIONS.filter((position) => position.row !== 1),
  ];

  /** Sizes up to `max`: the larger the scale, the more unseen values and the longer the search in this test. */
  function sizes(values: RawMatrix, max: number): Puzzle {
    return build(singleLayer(ordinal('size', 1, max, 'latin(orientation=rising)/matrix', values), [max], 0, 6));
  }

  /** Every assignment of the known values and one unseen value per unknown field, the last field stepping fastest. */
  function fullSearch(puzzle: Puzzle, target: View, rule: MatrixRule, unknown: readonly Position[]): readonly number[] {
    const isUnknown = (position: Position): boolean => unknown.some((other) => samePosition(other, position));
    const known = new Set(ALL_POSITIONS.filter((position) => !isUnknown(position)).map((position) => valueAt(target.values, position)));
    const pool = [...known, ...domainOf(target.kind).filter((value) => !known.has(value)).slice(0, unknown.length)];
    const solutions = new Set<number>();
    const matrix = target.values.map((row) => [...row]);
    for (let index = 0; index < pool.length ** unknown.length; index++) {
      unknown.forEach((position, slot) => {
        const row = matrix[position.row];
        if (row !== undefined) row[position.column] = pool[Math.floor(index / pool.length ** (unknown.length - 1 - slot)) % pool.length] ?? 0;
      });
      if (rule.holds(matrix as unknown as Matrix<number>)) solutions.add(valueAt(matrix as unknown as Matrix<number>, puzzle.question));
    }
    return [...solutions];
  }

  function matrixRuleOf(target: View, id: string): MatrixRule {
    const found = findRule(target.kind, id);
    assert.ok(found !== undefined && found.form === 'matrix', id);
    return found;
  }

  it('finds the same values for the "?" as the search over every unseen value, in its order', () => {
    const samples = [
      { values: LATIN, max: 6, rules: RULES, lines: OFF_LINE },
      { values: DIFFERENT, max: 9, rules: ['allDifferent/matrix'], lines: OFF_LINE.slice(0, 1) },
    ];
    for (const { values, max, rules, lines } of samples) {
      const puzzle = sizes(values, max);
      const target = viewsOf(puzzle).find((candidate) => candidate.name === 'size');
      assert.ok(target !== undefined);
      for (const id of rules) {
        const rule = matrixRuleOf(target, id);
        for (const unknown of lines) {
          const solved = solveRule(puzzle, target, rule, { unknown });
          assert.deepEqual(solved === null ? [] : [...solved], fullSearch(puzzle, target, rule, unknownPositions(puzzle, { unknown })), `${id}, ${JSON.stringify(unknown[0])}`);
        }
      }
    }
  });

  it('gives the "?" every unseen value of the pool when it takes one', () => {
    const puzzle = sizes(DIFFERENT, 9);
    const target = viewsOf(puzzle).find((candidate) => candidate.name === 'size');
    assert.ok(target !== undefined);
    const solved = solveRule(puzzle, target, matrixRuleOf(target, 'allDifferent/matrix'), { unknown: OFF_LINE[0] ?? [] });
    assert.deepEqual(solved === null ? [] : [...solved].sort((a, b) => a - b), [4, 5, 6, 7, 8, 9]);
  });

  it('tries each renaming of the unseen values once: six unknown fields and three known values', () => {
    const puzzle = sizes(DIFFERENT, 9);
    const target = viewsOf(puzzle).find((candidate) => candidate.name === 'size');
    assert.ok(target !== undefined);
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    solveRule(puzzle, target, matrixRuleOf(target, 'allDifferent/matrix'), { unknown: OFF_LINE[0] ?? [], meter });
    assert.ok(meter.used <= 10_481 * WORK_WEIGHTS.matrix, `${meter.used / WORK_WEIGHTS.matrix} assignments`);
  });
});

describe('values for the "?" on its own line', () => {
  const NEVER = Number.POSITIVE_INFINITY;

  it('are the values of the rule with every field off the line of the "?" unknown, for less work', () => {
    const samples: readonly [RawPuzzle, string][] = [
      [orFlipPuzzle(), 'circles'],
      [singleLayer(ordinal('size', 1, 9, 'progression(start=free,step=2)/row', [[1, 3, 5], [2, 4, 6], [3, 5, 7]]), [7, 6, 8, 5], 0), 'size'],
    ];
    let compared = 0;
    for (const [raw, name] of samples) {
      const puzzle = build(raw);
      const target = view(raw, name);
      for (const rule of rulesFor(target.kind, target.attribute)) {
        if (rule.form !== 'line') continue;
        const line = linesOf(rule.scope).find((candidate) => candidate.some((position) => samePosition(position, puzzle.question)));
        assert.ok(line !== undefined);
        const unknown = ALL_POSITIONS.filter((position) => !line.some((other) => samePosition(other, position)));
        const [wide, narrow] = [meterFor({ budget: NEVER, timeLimitMs: NEVER }), meterFor({ budget: NEVER, timeLimitMs: NEVER })];
        const expected = solveRule(puzzle, target, rule, { unknown, meter: wide });
        const found = questionLineValues({ puzzle, view: target, rule }, { meter: narrow });
        assert.deepEqual(found === null ? null : [...found], expected === null ? null : [...expected], rule.key);
        assert.ok(narrow.used <= wide.used, rule.key);
        compared++;
      }
    }
    assert.ok(compared > 100);
  });
});

describe('the limit of one search', () => {
  const NEVER = Number.POSITIVE_INFINITY;
  const SIZES: RawMatrix = [[1, 3, 5], [2, 4, 6], [3, 5, 7]];

  it('lets a search run whose worst case stays within its share of the work budget, and refuses one beyond', () => {
    const subject = { view: 'size', rule: 'any' };
    for (const kind of ['line', 'matrix'] as const) {
      const largest = Math.floor(SEARCH_LIMIT / WORK_WEIGHTS[kind]);
      assert.doesNotThrow(() => limitSearch(kind, largest, subject), kind);
      assert.throws(() => limitSearch(kind, largest + 1, subject), SearchTooLargeError, kind);
    }
  });

  it('refuses a matrix search too large before trying any assignment', () => {
    const raw = singleLayer(ordinal('size', 1, 9, 'progression(across=2,down=1)/matrix', SIZES), [7], 0);
    const target = view(raw, 'size');
    const rule = findRule(target.kind, 'progression(across=2,down=1)/matrix');
    assert.ok(rule !== undefined);
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    // Seven unknown fields over nine sizes: 9^7 assignments, more than its share allows at the weight of a matrix search.
    const unknown = ALL_POSITIONS.filter((position) => position.row > 0 || position.column === 2);
    assert.ok(9 ** 7 * WORK_WEIGHTS.matrix > SEARCH_LIMIT);
    assert.throws(() => solveRule(build(raw), target, rule, { unknown, meter }), SearchTooLargeError);
    assert.equal(meter.used, 0);
  });

  it('refuses a line search too large before trying any assignment', () => {
    const values = Math.ceil(Math.sqrt(SEARCH_LIMIT / WORK_WEIGHTS.line)) + 1;
    // The "?" and the hidden field on the top row: the first line searched is the one too large.
    const raw = { ...singleLayer(ordinal('size', 1, values, 'progression(start=free,step=2)/row', SIZES), [5], 0), question: { row: 0, column: 2 }, hidden: [{ row: 0, column: 1 }] };
    const target = view(raw, 'size');
    const anyTriple = lineRule({ family: 'anyTriple', descriptionLength: 0, contributions: [] }, 'row', { holds: () => true });
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    assert.throws(() => solveRule(build(raw), target, anyTriple, { meter }), SearchTooLargeError);
    assert.equal(meter.used, 0);
  });
});
