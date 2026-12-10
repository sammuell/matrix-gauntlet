import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cyclic, nominal, ordinal, placeset, singleLayer, type RawPuzzle } from './helpers.ts';
import { errors, failingChecks, messages, runCheck, severities } from './check-helpers.ts';
import { validLevel4 } from './puzzles.ts';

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

  it('is the only check that fails on an out-of-scale option', () => {
    const valid = validLevel4();
    const options = valid.options.map((option, index) => (index === 0 ? { ...option, count: 0 } : option));
    assert.ok(failingChecks({ ...valid, options }).includes('bounds'));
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

  it('rejects a step of ±2 on a scale with fewer than 5 levels', () => {
    const raw = singleLayer(ordinal('width', 1, 4, 'progression(start=free,step=-2)/row', [[3, 1, -1], [4, 2, 0], [3, 1, -1]]), [-1, 1, 0, 2], 0);
    assert.match(messages(errors(runCheck('intendedRule', raw))), /needs at least 5 levels/);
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

  it('ignores alternatives that cost more than the intended rule plus the margin', () => {
    assert.deepEqual(errors(runCheck('uniqueSolution', orXor([[0, 1], [0], [1], [0, 2]]), 0)), []);
  });
});

describe('options', () => {
  it('accepts complete 2×4 option combinations', () => {
    assert.deepEqual(runCheck('options', validLevel4()), []);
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

  it('gives the four values to the layer with the higher rule level', () => {
    const valid = validLevel4();
    const [count] = valid.features;
    if (count === undefined) throw new Error('fixture changed');
    const fourFills: RawPuzzle = {
      ...valid,
      features: [count, nominal('fill', ['black', 'white', 'gray', 'red'], 'latin/column', [
        ['black', 'white', 'gray'],
        ['white', 'gray', 'black'],
        ['gray', 'black', 'white'],
      ])],
      options: ['white', 'gray', 'black', 'red'].flatMap((fill) => [3, 2].map((count) => ({ count, fill }))),
      answer: 0,
    };
    assert.match(messages(errors(runCheck('options', fourFills))), /count has the higher rule level and should get the 4 values/);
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
    const raw = singleLayer(nominal('fill', ['black', 'white', 'gray'], 'latin/row', [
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

  it('accepts an inverse problem with an invertible operation from level VII', () => {
    assert.deepEqual(runCheck('questionPosition', xorAt({ row: 2, column: 0 }, 7)), []);
  });

  it('reports an inverse problem before level VII', () => {
    assert.match(messages(errors(runCheck('questionPosition', xorAt({ row: 2, column: 0 }, 6)))), /inverse problems start at level VII/);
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

  it('keeps the "?" at the bottom right on levels I to III', () => {
    const valid = validLevel4();
    assert.match(messages(errors(runCheck('questionPosition', { ...valid, level: 3, question: { row: 1, column: 2 } }))), /class B is not used on level III/);
  });

  it('puts the "?" on a hard field on level X', () => {
    const valid = validLevel4();
    assert.match(messages(errors(runCheck('questionPosition', { ...valid, level: 10 }))), /class A is not used on level X/);
  });
});
