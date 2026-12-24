import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { build, cyclic, nominal, ordinal, placeset, singleLayer, symbols, type RawFeature, type RawMatrix, type RawPuzzle } from './helpers.ts';
import { errors, failingChecks, messages, runCheck, severities } from './check-helpers.ts';
import { validLevel4 } from './puzzles.ts';
import { CHECKS, firstBlockingFindings, GENERATOR_ORDER, runChecksIn, runMatrixChecks } from '../src/checks/index.ts';
import { createContext } from '../src/checks/context.ts';
import { finding, type Finding } from '../src/checks/types.ts';
import { viewsOf } from '../src/derived.ts';
import { meterFor, UNLIMITED, WorkBudgetExceeded } from '../src/workMeter.ts';

function withCount(values: RawPuzzle['features'][number]['values']): RawPuzzle {
  const valid = validLevel4();
  const [count, fill] = valid.features;
  if (count === undefined || fill === undefined) throw new Error('fixture changed');
  return { ...valid, features: [{ ...count, values }, fill] };
}

describe('all checks on the valid level IV puzzle', () => {
  it('report no error', () => {
    assert.deepEqual(failingChecks(validLevel4()), []);
  });
});

describe('bounds', () => {
  it('accepts values inside every scale', () => {
    assert.deepEqual(runCheck('bounds', validLevel4()), []);
  });

  it('reports a value outside the scale', () => {
    const findings = runCheck('bounds', withCount([[2, 3, 4], [5, 6, 7], [1, 12, 3]]));
    assert.match(messages(errors(findings)), /count: field 3,2 has 12, outside 1–9/);
  });

  it('reports a solution option that differs from the "?" field', () => {
    const valid = validLevel4();
    const findings = runCheck('bounds', { ...valid, answer: 5 });
    assert.match(messages(errors(findings)), /option F differs from the "\?" field in count/);
  });

  it('reports an option value outside the scale', () => {
    const valid = validLevel4();
    const options = valid.options.map((option, index) => (index === 0 ? { ...option, count: 0 } : option));
    assert.match(messages(errors(runCheck('bounds', { ...valid, options }))), /count: option A has 0, outside 1–9/);
  });
});

describe('intendedRule', () => {
  it('accepts a rule that holds and gives the solution', () => {
    assert.deepEqual(runCheck('intendedRule', validLevel4()), []);
  });

  it('reports a rule that does not hold in the full matrix', () => {
    const findings = runCheck('intendedRule', withCount([[2, 3, 4], [5, 6, 8], [1, 2, 3]]));
    assert.match(messages(errors(findings)), /count: progression\(start=free,step=1\)\/row does not hold/);
  });

  it('reports a rule the verifier does not know as unsupported', () => {
    const valid = validLevel4();
    const [count, fill] = valid.features;
    if (count === undefined || fill === undefined) throw new Error('fixture changed');
    const findings = runCheck('intendedRule', { ...valid, features: [{ ...count, rule: 'spiral(ends=2)/row' }, fill] });
    assert.deepEqual(severities(findings), ['unsupported']);
  });

  it('refuses arithmetic on the number of corners of a single shape', () => {
    const corners = { ...ordinal('corners', 0, 8, 'linear(a=1,b=1,offset=0)/row', [[1, 1, 2], [2, 1, 3], [1, 3, 4]]), attribute: 'corners' };
    assert.match(messages(errors(runCheck('intendedRule', singleLayer(corners, [4, 3, 5, 2], 0, 6)))), /corners carries no arithmetic/);
  });

  it('refuses a spiral step above ±2', () => {
    const spiral = { ...ordinal('strokes', 0, 12, 'progression(start=free,step=3)/row', [[0, 3, 6], [1, 4, 7], [2, 5, 8]]), attribute: 'spiral' };
    assert.match(messages(errors(runCheck('intendedRule', singleLayer(spiral, [8, 7, 9, 5], 0, 6)))), /a spiral steps at most ±2 per end/);
  });

  it('refuses arithmetic on size and on nothing else', () => {
    const sum: RawMatrix = [[1, 1, 2], [2, 1, 3], [1, 3, 4]];
    const size = { ...ordinal('size', 1, 6, 'linear(a=1,b=1,offset=0)/row', sum), attribute: 'size' };
    const count = ordinal('count', 1, 6, 'linear(a=1,b=1,offset=0)/row', sum);
    assert.match(messages(errors(runCheck('intendedRule', singleLayer(size, [4, 3, 5, 2], 0, 6)))), /size carries no arithmetic/);
    assert.doesNotMatch(messages(runCheck('intendedRule', singleLayer(count, [4, 3, 5, 2], 0, 5))), /carries no arithmetic/);
  });

  it('reports a rule that leaves several values for the "?"', () => {
    const raw: RawPuzzle = {
      ...singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
        [[0], [1], [0, 1]],
        [[2], [2, 3], [2, 3]],
        [[0], [1], [0, 1]],
      ]), [[0], [1], [2], [3]], 0, 7),
      question: { row: 2, column: 0 },
    };
    assert.match(messages(errors(runCheck('intendedRule', raw))), /leaves 2 values for the "\?"/);
  });

  it('rejects a step of half a cycle on a cyclic scale', () => {
    const raw = singleLayer(cyclic('corner', 6, 'progression(start=free,step=3)/row', [[0, 3, 0], [1, 4, 1], [2, 5, 2]]), [2, 1, 3, 4], 0);
    assert.match(messages(errors(runCheck('intendedRule', raw))), /half a cycle/);
  });

  it('refuses a size step above ±1', () => {
    const size = { ...ordinal('size', 1, 6, 'progression(start=free,step=2)/row', [[1, 3, 5], [2, 4, 6], [1, 3, 5]]), attribute: 'size' };
    assert.match(messages(errors(runCheck('intendedRule', singleLayer(size, [5, 4, 6, 3], 0)))), /size has 4 grades and carries no ±2/);
  });

  it('rejects a step of ±2 on a scale with fewer than 5 grades', () => {
    const raw = singleLayer(ordinal('width', 1, 4, 'progression(start=free,step=-2)/row', [[3, 1, -1], [4, 2, 0], [3, 1, -1]]), [-1, 1, 0, 2], 0);
    assert.match(messages(errors(runCheck('intendedRule', raw))), /needs at least 5 grades/);
  });

  it('requires a constant feature to be the same in all nine fields', () => {
    const valid = validLevel4();
    const constant = { ...nominal('line', ['solid', 'dotted'], 'constant/row', [['solid', 'solid', 'solid'], ['dotted', 'dotted', 'dotted'], ['solid', 'solid', 'solid']]), role: 'constant' as const };
    const findings = runCheck('intendedRule', { ...valid, features: [...valid.features, constant], options: valid.options.map((option) => ({ ...option, line: 'solid' })) });
    assert.match(messages(errors(findings)), /line: a constant feature has the same value in all nine fields/);
  });
});

describe('uniqueSolution', () => {
  const orXor = (options: readonly (readonly number[])[]): RawPuzzle =>
    singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
      [[0], [1], [0, 1]],
      [[2], [3], [2, 3]],
      [[0, 1], [1], [0, 1]],
    ]), options, 0, 6);

  it('accepts a puzzle where every obvious rule gives the same solution', () => {
    assert.deepEqual(errors(runCheck('uniqueSolution', validLevel4())), []);
  });

  it('reports an equally obvious rule that points to another option', () => {
    const findings = runCheck('uniqueSolution', orXor([[0, 1], [0], [1], [0, 2]]), 2);
    assert.match(messages(errors(findings)), /dots: setOperation\(op=xor\)\/row gives \{0\} instead of \{0,1\}/);
  });

  it('only warns when the other solution is not among the options', () => {
    const findings = runCheck('uniqueSolution', orXor([[0, 1], [1], [1, 2], [0, 2]]), 2);
    assert.deepEqual(errors(findings), []);
    assert.ok(severities(findings).includes('warning'));
  });

  it('ignores alternatives longer than the intended rule plus the margin', () => {
    assert.deepEqual(errors(runCheck('uniqueSolution', orXor([[0, 1], [0], [1], [0, 2]]), 0)), []);
  });
});

describe('options', () => {
  it('accepts complete 2×4 option combinations', () => {
    assert.deepEqual(runCheck('options', validLevel4()), []);
  });

  it('gives the 4 values to the other layer when the harder one has fewer plausible variants', () => {
    const valid = validLevel4();
    const [count, fill] = valid.features;
    if (count === undefined || fill === undefined) throw new Error('fixture changed');
    const easyCount = { ...count, rule: 'progression(across=1,down=1)/matrix' };
    const hardFill = { ...fill, kind: { type: 'nominal' as const, values: ['black', 'white', 'gray', 'striped', 'dotted'] }, rule: 'distributeThree/column' };
    const raw = (variants?: number): RawPuzzle => ({ ...valid, features: [easyCount, variants === undefined ? hardFill : { ...hardFill, variants }] });
    assert.match(messages(errors(runCheck('options', raw()))), /fill has the higher rule difficulty/);
    assert.doesNotMatch(messages(runCheck('options', raw(2))), /higher rule difficulty/);
  });

  it('reports duplicate options', () => {
    const valid = validLevel4();
    const options = valid.options.map((option, index) => (index === 1 ? valid.options[0] ?? option : option));
    assert.match(messages(errors(runCheck('options', { ...valid, options }))), /options A and B are equal/);
  });

  it('requires 8 options for two layers', () => {
    const valid = validLevel4();
    assert.match(messages(errors(runCheck('options', { ...valid, options: valid.options.slice(0, 6), answer: 4 }))), /2 layers need 8 options, found 6/);
  });

  it('requires every combination of the layer values', () => {
    const valid = validLevel4();
    const options = valid.options.map((option, index) => (index === 0 ? { count: 9, fill: 'gray' } : option));
    assert.match(messages(errors(runCheck('options', { ...valid, options }))), /not every combination/);
  });

  it('gives the four values to the layer with the higher rule difficulty', () => {
    const valid = validLevel4();
    const [count] = valid.features;
    if (count === undefined) throw new Error('fixture changed');
    const fourFills: RawPuzzle = {
      ...valid,
      features: [count, nominal('fill', ['black', 'white', 'gray', 'red'], 'latin(orientation=rising)/matrix', [
        ['black', 'white', 'gray'],
        ['white', 'gray', 'black'],
        ['gray', 'black', 'white'],
      ])],
      options: ['white', 'gray', 'black', 'red'].flatMap((fill) => [3, 2].map((count) => ({ count, fill }))),
      answer: 0,
    };
    assert.match(messages(errors(runCheck('options', fourFills))), /count has the higher rule difficulty and should get the 4 values/);
  });
});

describe('everyRuleNeeded', () => {
  it('accepts options that miss each layer on its own', () => {
    assert.deepEqual(runCheck('everyRuleNeeded', validLevel4()), []);
  });

  it('reports a layer that no option misses on its own', () => {
    const valid = validLevel4();
    const options = [
      { count: 3, fill: 'white' },
      { count: 2, fill: 'gray' },
      { count: 4, fill: 'gray' },
      { count: 1, fill: 'gray' },
    ];
    assert.match(messages(errors(runCheck('everyRuleNeeded', { ...valid, options, answer: 0 }))), /no option misses only fill/);
  });
});

describe('noMajority', () => {
  it('accepts a solution value that is not more frequent than the wrong ones', () => {
    assert.deepEqual(runCheck('noMajority', validLevel4()), []);
  });

  it('reports a solution value that appears more often than any wrong value', () => {
    const raw = singleLayer(nominal('fill', ['black', 'white', 'gray'], 'latin(orientation=rising)/matrix', [
      ['black', 'white', 'gray'],
      ['white', 'gray', 'black'],
      ['gray', 'black', 'white'],
    ]), ['white', 'white', 'black', 'gray'], 0, 2);
    assert.match(messages(errors(runCheck('noMajority', raw))), /fill: the solution value appears 2 times/);
  });
});

describe('noCenter', () => {
  it('accepts a valid puzzle', () => {
    assert.deepEqual(runCheck('noCenter', validLevel4()), []);
  });

  it('reports a solution that alone lies closest to all other options', () => {
    const raw = singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
      [[0], [1], [0, 1]],
      [[2], [3], [2, 3]],
      [[0], [1], [0, 1]],
    ]), [[0, 1], [0], [1], [0, 1, 2]], 0, 5);
    assert.match(messages(errors(runCheck('noCenter', raw))), /the solution is the only option closest to all others/);
  });
});

describe('questionPosition', () => {
  const xorAt = (question: { row: number; column: number }, level: number): RawPuzzle => ({
    ...singleLayer(placeset('dots', 'corners4', 'setOperation(op=xor)/row', [
      [[0], [0, 1], [1]],
      [[2], [3], [2, 3]],
      [[0, 2], [2], [0]],
    ]), [[0, 2], [0], [2], [0, 1, 2]], 0, level),
    question,
  });

  it('accepts the "?" on field 3 of an operation', () => {
    assert.deepEqual(runCheck('questionPosition', xorAt({ row: 2, column: 2 }, 6)), []);
  });



  it('reports an inverse problem with an operation that cannot be computed backward', () => {
    const raw: RawPuzzle = {
      ...singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
        [[0], [1], [0, 1]],
        [[2], [2, 3], [2, 3]],
        [[0], [1], [0, 1]],
      ]), [[0], [1], [2], [3]], 0, 7),
      question: { row: 2, column: 0 },
    };
    assert.match(messages(errors(runCheck('questionPosition', raw))), /cannot be computed backward/);
  });


});

describe('what each check depends on', () => {
  const namesDependingOn = (dependency: string): readonly string[] =>
    CHECKS.filter((check) => check.dependsOn === dependency).map((check) => check.name).sort();

  it('names the checks whose outcome only a new matrix can change', () => {
    assert.deepEqual(namesDependingOn('matrix'), ['everyCase', 'hiddenFields', 'history', 'intendedRule', 'questionPosition', 'realWork', 'strokeReadings']);
  });

  it('names the checks that read the drawn scene', () => {
    assert.deepEqual(namesDependingOn('scene'), ['decomposition', 'legibility']);
  });

  it('lets a table per place of another arrangement depend on the options it may lead to', () => {
    assert.ok(namesDependingOn('options').includes('tableCounterRule'));
  });
});

describe('findings of the checks that depend only on the matrix', () => {
  const NOT_CACHED: readonly Finding[] = [finding('bounds', 'info', null, 'not cached')];
  const matrixChecks = CHECKS.filter((check) => check.dependsOn === 'matrix');
  const optionChecks = CHECKS.filter((check) => check.dependsOn === 'options');

  it('are kept once per draft and shared by every option attempt, while the other checks run each time', () => {
    const draft = createContext(build(validLevel4()), 1);
    const findings = runChecksIn(draft);
    const attempt = draft.withOptions(draft.puzzle.options, draft.puzzle.answer);
    for (const check of matrixChecks) {
      const kept = attempt.shared(`check:${check.name}`, () => NOT_CACHED);
      assert.deepEqual(kept, findings.filter((found) => found.check === check.name), check.name);
    }
    for (const check of optionChecks) assert.equal(attempt.shared(`check:${check.name}`, () => NOT_CACHED), NOT_CACHED, check.name);
  });

  it('keep a search that grew too large as the error it became', () => {
    const digits = (seed: number): number[] => Array.from({ length: 9 }, (_, place) => (seed + place * place) % 3);
    const row = (first: number, second: number): [number[], number[], number[]] => {
      const [a, b] = [digits(first), digits(second)];
      return [a, b, a.map((digit, place) => (digit + (b[place] ?? 0)) % 3)];
    };
    const marks = symbols('marks', 'grid3x3', 'symbolSum/row', [row(0, 1), row(1, 2), row(2, 0)]);
    const raw = { ...singleLayer(marks, [row(2, 0)[2], digits(1)], 0, 9), hidden: [{ row: 2, column: 1 }] };
    const draft = createContext(build(raw), 1);
    const tooLarge = runChecksIn(draft).filter((found) => found.check === 'everyCase');
    assert.match(messages(errors(tooLarge)), /Too many unknown fields/);
    const attempt = draft.withOptions(draft.puzzle.options, draft.puzzle.answer);
    assert.deepEqual(attempt.shared('check:everyCase', () => NOT_CACHED), tooLarge);
  });
});

describe('the checks in the order of the generator', () => {
  const NOT_RUN: readonly Finding[] = [finding('bounds', 'info', null, 'not run')];
  /** An inverse problem with OR, which cannot be computed backward: `questionPosition` blocks it. */
  const inverseOr: RawPuzzle = {
    ...singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
      [[0], [1], [0, 1]],
      [[2], [2, 3], [2, 3]],
      [[0], [1], [0, 1]],
    ]), [[0], [1], [2], [3]], 0, 7),
    question: { row: 2, column: 0 },
  };
  const isBlocking = (found: Finding): boolean => found.severity === 'error' || found.severity === 'unsupported';

  it('holds every check exactly once', () => {
    assert.deepEqual([...GENERATOR_ORDER].sort(), CHECKS.map((check) => check.name).sort());
  });

  it('stops at the first check that blocks the puzzle and returns its findings alone', () => {
    const context = createContext(build(inverseOr), 1);
    const found = firstBlockingFindings(context);
    const blocker = GENERATOR_ORDER.find((name) => runChecksIn(createContext(build(inverseOr), 1)).some((other) => other.check === name && isBlocking(other)));
    assert.ok(blocker !== undefined);
    assert.ok(found.some(isBlocking));
    assert.ok(found.every((other) => other.check === blocker));
    const later = GENERATOR_ORDER.slice(GENERATOR_ORDER.indexOf(blocker) + 1);
    for (const name of later.filter((other) => CHECKS.find((check) => check.name === other)?.dependsOn === 'matrix')) {
      assert.equal(context.shared(`check:${name}`, () => NOT_RUN), NOT_RUN, `${name} ran after ${blocker}`);
    }
  });

  it('returns nothing blocking when every check passes', () => {
    assert.deepEqual(firstBlockingFindings(createContext(build(validLevel4()), 1)).filter(isBlocking), []);
  });

  it('runs the checks that depend only on the matrix before any option is drawn, and keeps them for the draft', () => {
    const context = createContext(build(inverseOr), 1);
    const found = runMatrixChecks(context);
    const matrixNames = CHECKS.filter((check) => check.dependsOn === 'matrix').map((check) => check.name);
    assert.ok(found.some(isBlocking));
    assert.ok(found.every((other) => matrixNames.includes(other.check)));
    const kept = matrixNames.filter((name) => context.shared(`check:${name}`, () => NOT_RUN) !== NOT_RUN);
    assert.ok(kept.length > 0);
    for (const name of kept) assert.deepEqual(context.shared(`check:${name}`, () => NOT_RUN), found.filter((other) => other.check === name));
  });
});

describe('the work meter of a check context', () => {
  const NEVER = Number.POSITIVE_INFINITY;

  it('is charged by the solver searches of the checks', () => {
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    const context = createContext(build(validLevel4()), 1, meter);
    runChecksIn(context);
    assert.ok(meter.used > 0);
  });

  it('stays the same with other options', () => {
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    const context = createContext(build(validLevel4()), 1, meter);
    assert.equal(context.withOptions(context.puzzle.options, context.puzzle.answer).meter, meter);
  });

  it('ends the checks once its budget is used up, instead of becoming a finding', () => {
    const context = createContext(build(validLevel4()), 1, meterFor({ budget: 1, timeLimitMs: NEVER }));
    assert.throws(() => runChecksIn(context), WorkBudgetExceeded);
  });

  it('is unlimited when none is given', () => {
    assert.equal(createContext(build(validLevel4()), 1).meter, UNLIMITED);
  });
});

describe('the strokes of a spiral whose outer end changes', () => {
  const MOST = 12;
  /** Stroke indices whose numbers of strokes are `counts`. */
  const indicesOf = (counts: RawMatrix): RawMatrix => counts.map((row) => row.map((count) => MOST + 1 - Number(count))) as unknown as RawMatrix;
  const spiral = (counts: RawMatrix): RawFeature =>
    ({ ...ordinal('spiral', 1, MOST, 'progression(across=1,down=1)/matrix', indicesOf(counts)), attribute: 'spiral', end: 'outer' });

  it('are a view rules run on', () => {
    const puzzle = build(singleLayer(spiral([[1, 2, 3], [2, 3, 4], [3, 4, 5]]), [8, 7, 9, 6], 0, 2));
    const view = viewsOf(puzzle).find(({ name }) => name === 'spiral.strokes');
    assert.deepEqual(view?.values, [[1, 2, 3], [2, 3, 4], [3, 4, 5]]);
    assert.equal(view?.valueOfOption(puzzle.options[0]!), 5);
    assert.equal(view?.attribute, 'spiral');
    assert.equal(view?.extraDescriptionLength, 0);
  });

  it('report a rule on them that leads to another option', () => {
    // The visible fields also fit "field 1 plus field 2 strokes give field 3": 7 strokes instead of 5, stroke index 6.
    const puzzle = singleLayer(spiral([[1, 2, 3], [2, 3, 5], [3, 4, 5]]), [8, 7, 6, 9], 0, 2);
    const onStrokes = errors(runCheck('uniqueSolution', puzzle)).filter((finding) => finding.subject === 'spiral.strokes');
    assert.ok(onStrokes.length > 0);
  });
});

describe('a two-ended spiral', () => {
  const MOST = 12;
  const end = (name: string, rule: string, values: RawMatrix): RawFeature => ({ ...ordinal(name, 1, MOST, rule, values), attribute: 'spiral' });
  // Both ends move one stroke inward per field, so every field shows 5 strokes.
  const INNER = end('spiral', 'progression(across=1,down=1)/matrix', [[5, 6, 7], [6, 7, 8], [7, 8, 9]]);
  const OUTER: RawFeature = { ...end('spiral2', 'progression(across=1,down=1)/matrix', [[1, 2, 3], [2, 3, 4], [3, 4, 5]]), end: 'outer' };
  const sliding = (options: readonly (readonly [number, number])[]): RawPuzzle =>
    ({ ...singleLayer(INNER, [], 0, 2), features: [INNER, OUTER], options: options.map(([inner, outer]) => ({ spiral: inner, spiral2: outer })) });
  const SLIDING = sliding([[9, 5], [8, 5], [9, 4], [8, 4]]);

  it('counts its strokes between the ends, and offers no count of one end', () => {
    const views = viewsOf(build(SLIDING)).filter(({ name }) => name.endsWith('.strokes'));
    assert.deepEqual(views.map(({ name, sources }) => [name, sources]), [['spiral.strokes', ['spiral', 'spiral2']]]);
    assert.deepEqual(views[0]?.values, [[5, 5, 5], [5, 5, 5], [5, 5, 5]]);
    assert.equal(views[0]?.valueOfOption(build(SLIDING).options[3]!), 5);
  });

  it('passes when it slides with a constant number of strokes', () => {
    assert.deepEqual(errors(runCheck('uniqueSolution', SLIDING)), []);
  });

  it('is an error when an option ends before it starts', () => {
    assert.match(messages(errors(runCheck('legibility', sliding([[9, 5], [3, 5], [9, 4], [3, 4]])))), /fewer than 2 strokes/);
  });

  it('is an error when an option is a single stroke', () => {
    assert.match(messages(errors(runCheck('legibility', sliding([[9, 5], [5, 5], [9, 4], [5, 4]])))), /fewer than 2 strokes/);
  });
});
