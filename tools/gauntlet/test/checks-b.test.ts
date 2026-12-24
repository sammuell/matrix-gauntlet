import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cyclic, nominal, ordinal, placeset, singleLayer, type RawFeature, type RawMatrix, type RawPuzzle } from './helpers.ts';
import { errors, messages, runCheck, severities } from './check-helpers.ts';
import { OR_FLIP_OPTIONS_WITHOUT_BLOCKER, orFlipPuzzle, overlayPuzzle, validLevel4 } from './puzzles.ts';

const NOISE_OPTION_VALUES = [3, 1, 5, 2, 4, 6, 2, 5];

function withNoise(values: RawFeature['values'], optionValues: readonly number[] = NOISE_OPTION_VALUES, level = 6): RawPuzzle {
  const valid = validLevel4();
  const noise: RawFeature = { name: 'size', kind: { type: 'ordinal', min: 1, max: 6 }, role: 'noise', attribute: 'size', values };
  return {
    ...valid,
    level,
    features: [...valid.features, noise],
    options: valid.options.map((option, index) => ({ ...option, size: optionValues[index] ?? 1 })),
  };
}

const PATTERNLESS: RawFeature['values'] = [
  [1, 4, 2],
  [5, 3, 6],
  [2, 6, 3],
];

/** An OR layer at level VI, with the hidden field to place. */
function orWithHidden(hidden: RawPuzzle['hidden'], level = 6): RawPuzzle {
  return {
    ...singleLayer(placeset('dots', 'corners4', 'setOperation(op=or)/row', [
      [[0], [1], [0, 1]],
      [[2], [2, 3], [2, 3]],
      [[0, 1], [1], [0, 1]],
    ]), [[0, 1], [0], [1], [0, 1, 2]], 0, level),
    hidden,
  };
}

/** A constant sum of 9 per row at level VIII, with the hidden fields to place. */
function constantSumWithHidden(hidden: RawPuzzle['hidden']): RawPuzzle {
  return {
    ...singleLayer(ordinal('count', 1, 5, 'constantSum(sum=9)/row', [
      [2, 3, 4],
      [5, 1, 3],
      [4, 4, 1],
    ]), [1, 2, 3, 4], 0, 8),
    hidden,
  };
}

/** Distribute Three by row at level VIII, with the hidden fields to place. */
function distributeThreeWithHidden(hidden: RawPuzzle['hidden']): RawPuzzle {
  return {
    ...singleLayer(nominal('fill', ['black', 'white', 'gray'], 'distributeThree/row', [
      ['black', 'white', 'gray'],
      ['gray', 'black', 'white'],
      ['white', 'gray', 'black'],
    ]), ['black', 'white', 'gray'], 2, 8),
    hidden,
  };
}

describe('hiddenFields', () => {


  it('allows at most one hidden field on level VIII', () => {
    const hidden = [{ row: 0, column: 0 }, { row: 1, column: 0 }];
    assert.match(messages(errors(runCheck('hiddenFields', { ...validLevel4(), level: 8, hidden }))), /a puzzle has at most one hidden field, found 2/);
  });


  it('keeps the line of the "?" free of the hidden field for operations', () => {
    const findings = runCheck('hiddenFields', orWithHidden([{ row: 2, column: 0 }]));
    assert.match(messages(errors(findings)), /dots: the row with the "\?" has another hidden field/);
  });

  it('needs a fully visible line for operations', () => {
    const findings = runCheck('hiddenFields', orWithHidden([{ row: 0, column: 0 }, { row: 1, column: 1 }], 8));
    assert.match(messages(errors(findings)), /dots: setOperation\(op=or\)\/row needs a fully visible row/);
  });

  it('keeps the line of the "?" free of the hidden field for a constant sum', () => {
    const findings = runCheck('hiddenFields', constantSumWithHidden([{ row: 2, column: 0 }]));
    assert.match(messages(errors(findings)), /count: the row with the "\?" has another hidden field/);
  });

  it('needs a fully visible line for a constant sum', () => {
    const findings = runCheck('hiddenFields', constantSumWithHidden([{ row: 0, column: 0 }, { row: 1, column: 1 }]));
    assert.match(messages(errors(findings)), /count: constantSum\(sum=9\)\/row needs a fully visible row/);
  });

  it('keeps the line of the "?" free of the hidden field for Distribute Three', () => {
    const findings = runCheck('hiddenFields', distributeThreeWithHidden([{ row: 2, column: 0 }]));
    assert.match(messages(errors(findings)), /fill: the row with the "\?" has another hidden field/);
  });

  it('lets Distribute Three do without a fully visible line', () => {
    const findings = runCheck('hiddenFields', distributeThreeWithHidden([{ row: 0, column: 0 }, { row: 1, column: 1 }]));
    assert.doesNotMatch(messages(errors(findings)), /needs a fully visible/);
  });

  it('accepts an operation with one hidden field outside the line of the "?"', () => {
    assert.deepEqual(runCheck('hiddenFields', orWithHidden([{ row: 0, column: 2 }])), []);
  });




});

describe('realWork', () => {
  it('has nothing to say without a hidden field', () => {
    assert.deepEqual(runCheck('realWork', validLevel4()), []);
  });

  it('accepts an alternative that fits the full row and fails only on the partly hidden one', () => {
    const raw: RawPuzzle = {
      ...singleLayer(ordinal('count', 1, 9, 'progression(start=free,step=1)/row', [
        [2, 3, 4],
        [5, 6, 7],
        [1, 2, 3],
      ]), [3, 2, 4, 1], 0, 6),
      hidden: [{ row: 1, column: 0 }],
    };
    assert.deepEqual(runCheck('realWork', raw), []);
  });

  it('reports a hidden field that excludes no obvious alternative', () => {
    const raw: RawPuzzle = {
      ...singleLayer(nominal('fill', ['black', 'white'], 'constant/row', [
        ['black', 'black', 'black'],
        ['white', 'white', 'white'],
        ['black', 'black', 'black'],
      ]), ['black', 'white'], 0, 6),
      hidden: [{ row: 1, column: 0 }],
    };
    assert.match(messages(errors(runCheck('realWork', raw))), /no obvious alternative rule fits a fully visible line and fails only on a partly hidden one/);
  });
});

describe('noise', () => {
  it('accepts noise without a pattern and without an extreme solution', () => {
    assert.deepEqual(runCheck('noise', withNoise(PATTERNLESS)), []);
  });

  it('rejects rotation noise on arrows next to a mirroring rule', () => {
    const mirrored = orFlipPuzzle();
    const noise: RawFeature = { name: 'turn', kind: { type: 'cyclic', size: 8 }, role: 'noise', attribute: 'rotation', shapes: ['arrow', 'dart'], values: [[1, 6, 2], [7, 2, 0], [4, 0, 5]] };
    const puzzle = { ...mirrored, features: [...mirrored.features, noise], options: mirrored.options.map((option, index) => ({ ...option, turn: index % 8 })) };
    assert.match(messages(errors(runCheck('noise', puzzle))), /turn: rotation noise next to a turning or mirroring rule/);
  });

  it('reports noise that happens to form a rule in a line', () => {
    const findings = runCheck('noise', withNoise([[2, 2, 2], [5, 3, 6], [1, 6, 3]]));
    assert.match(messages(errors(findings)), /size: noise forms constant in row 1/);
  });

  it('reports noise that forms a Latin square', () => {
    const findings = runCheck('noise', withNoise([[1, 4, 6], [4, 6, 1], [6, 1, 4]]));
    assert.match(messages(errors(findings)), /size: noise forms latin\(orientation=rising\)\/matrix/);
  });

  it('reports noise that holds the same three values in every row', () => {
    const findings = runCheck('noise', withNoise([[1, 4, 6], [6, 1, 4], [1, 6, 4]]));
    assert.match(messages(errors(findings)), /size: noise forms distributeThree\/row/);
  });

  it('reports a solution with the only largest noise value', () => {
    const findings = runCheck('noise', withNoise(PATTERNLESS, [3, 1, 5, 2, 6, 4, 2, 5]));
    assert.match(messages(errors(findings)), /size: the solution has the only largest value/);
  });

  it('forbids rotation noise next to a rotating shape', () => {
    const angle: RawFeature = { ...cyclic('angle', 4, 'progression(across=1,down=1)/matrix', [[0, 1, 2], [1, 2, 3], [2, 3, 0]]), attribute: 'rotation' };
    const rotation: RawFeature = { name: 'turn', kind: { type: 'cyclic', size: 8 }, role: 'noise', attribute: 'rotation', values: [[0, 3, 1], [6, 2, 7], [4, 1, 5]] };
    const raw: RawPuzzle = {
      ...singleLayer(angle, [0, 1, 2, 3], 0, 6),
      features: [angle, rotation],
      options: [0, 1, 2, 3].map((value, index) => ({ angle: value, turn: [2, 5, 0, 6][index] ?? 0 })),
    };
    assert.match(messages(errors(runCheck('noise', raw))), /turn: rotation noise next to a turning or mirroring rule/);
  });

  it('forbids rotation noise next to a turning rule', () => {
    const layer = placeset('dots', 'corners4', 'symmetryStep(by=rotate90)/row', [
      [[0], [1], [2]],
      [[0, 1], [1, 2], [2, 3]],
      [[3], [0], [1]],
    ]);
    const rotation: RawFeature = { name: 'turn', kind: { type: 'cyclic', size: 8 }, role: 'noise', attribute: 'rotation', values: [[0, 3, 1], [6, 2, 7], [4, 1, 5]] };
    const raw: RawPuzzle = {
      ...singleLayer(layer, [[1], [0], [2], [3]], 0, 6),
      features: [layer, rotation],
      options: [[1], [0], [2], [3]].map((dots, index) => ({ dots, turn: [2, 5, 0, 6][index] ?? 0 })),
    };
    assert.match(messages(errors(runCheck('noise', raw))), /turn: rotation noise next to a turning or mirroring rule/);
  });
});

describe('history', () => {
  const previous = { question: { row: 0, column: 0 }, rules: ['latin(orientation=rising)/matrix'] };

  it('has nothing to say without a previous puzzle', () => {
    assert.deepEqual(runCheck('history', validLevel4()), []);
  });

  it('accepts a puzzle that differs from the previous one', () => {
    assert.deepEqual(runCheck('history', { ...validLevel4(), history: previous }), []);
  });

  it('reports the same rules', () => {
    const raw = {
      ...validLevel4(),
      history: { question: { row: 2, column: 2 }, rules: ['latin(orientation=rising)/matrix', 'progression(step=1,start=free)/row'] },
    };
    const text = messages(errors(runCheck('history', raw)));
    assert.match(text, /same rule combination as the previous puzzle/);
  });

});

describe('distractors', () => {
  it('explains every wrong value of the valid puzzle', () => {
    const findings = runCheck('distractors', validLevel4());
    assert.ok(findings.length > 0);
    assert.deepEqual(severities(findings).filter((severity) => severity !== 'info'), []);
    assert.match(messages(findings), /count: 2 comes from linear\(a=0,b=1,offset=0\)\/row/);
  });

  it('warns about a wrong value that no typical mistake explains', () => {
    const valid = validLevel4();
    const [count] = valid.features;
    if (count === undefined) throw new Error('fixture changed');
    const fill = nominal('fill', ['black', 'white', 'gray', 'red'], 'latin(orientation=rising)/matrix', [
      ['black', 'white', 'gray'],
      ['white', 'gray', 'black'],
      ['gray', 'black', 'white'],
    ]);
    const options = valid.options.map((option) => (option['fill'] === 'gray' ? { ...option, fill: 'red' } : option));
    assert.match(messages(runCheck('distractors', { ...valid, features: [count, fill], options })), /warning: fill: red is no typical mistake/);
  });
});

describe('shortcut', () => {
  it('reports Distribute Three on a Latin square as solvable with the easier Latin rule', () => {
    const raw: RawPuzzle = {
      ...validLevel4(),
      features: [
        ordinal('count', 1, 9, 'progression(across=1,down=1)/matrix', [[1, 2, 3], [2, 3, 4], [3, 4, 5]]),
        nominal('fill', ['black', 'white', 'gray'], 'distributeThree/column', [
          ['black', 'white', 'gray'],
          ['white', 'gray', 'black'],
          ['gray', 'black', 'white'],
        ]),
      ],
      options: ['white', 'gray'].flatMap((fill) => [5, 4, 6, 3].map((count) => ({ count, fill }))),
      answer: 0,
    };
    assert.match(messages(errors(runCheck('shortcut', raw))), /fill: latin\(orientation=rising\)\/matrix \(difficulty 2\) alone leads to option A/);
  });

  it('finds the counting rule c = a + b - 1 and the option A that blocks it', () => {
    const findings = runCheck('shortcut', orFlipPuzzle());
    assert.match(messages(findings), /info: circles\.count: \S+ \(difficulty 5\) leaves options A, E; A blocks the shortcut/);
  });

  it('finds the second shortcut of the puzzle: one circle more below the line than in field 1', () => {
    const findings = runCheck('shortcut', orFlipPuzzle());
    assert.match(messages(errors(findings)), /circles\.bottom: linear\(a=1,b=0,offset=1\)\/row \(difficulty 5\) alone leads to option E/);
  });

  it('reports the counting rule as a shortcut once no option blocks it', () => {
    const findings = runCheck('shortcut', orFlipPuzzle(OR_FLIP_OPTIONS_WITHOUT_BLOCKER));
    assert.match(messages(errors(findings)), /circles\.count: \S+ \(difficulty 5\) alone leads to option E/);
  });

  it('finds no shortcut in the valid puzzle', () => {
    assert.deepEqual(runCheck('shortcut', validLevel4()), []);
  });
});

describe('shortcut with equivalent notations', () => {
  it('does not count the intended function written another way as a shortcut', () => {
    const raw = { ...validLevel4(), level: 8 };
    const xnorRows: RawMatrix = [[[0], [1], [2, 3]], [[0, 1], [0, 2], [0, 3]], [[1, 2], [1], [0, 1, 3]]];
    const withXnor = {
      ...raw,
      features: raw.features.map((feature) =>
        feature.name === 'count' ? placeset('count', 'grid2x2', 'setOperation(op=xnor)/row', xnorRows) : feature,
      ),
      options: raw.options.map((option, index) => ({ ...option, count: [[0, 1, 3], [3], [1], [1, 3]][index % 4] ?? [] })),
    };
    assert.deepEqual(errors(runCheck('intendedRule', withXnor)), []);
    assert.doesNotMatch(messages(runCheck('shortcut', withXnor)), /op=xor,post=complement/);
  });
});

describe('a stroke overlay is judged on what a player sees', () => {
  /** OR by row also fits both complete rows, and in the "?" row it gives the strokes 0, 3 and 4. */
  const misleading = (): RawPuzzle => ({
    ...overlayPuzzle('rays', [[4], [4, 5], [0]], [[3, 4], [4], [3]]),
    options: [{ lines: [0], lines2: [3] }, { lines: [0], lines2: [3, 4] }, { lines: [4], lines2: [3] }, { lines: [4], lines2: [3, 4] }],
  });
  /** The column figures are built so that each field 3 is the OR of fields 1 and 2 of its row. */
  const readableAsOr = (): RawPuzzle => ({
    ...overlayPuzzle('rays', [[0], [1], [7]], [[3], [4], [3, 4]]),
    options: [{ lines: [7], lines2: [3, 4] }, { lines: [0], lines2: [3, 4] }, { lines: [7], lines2: [4] }, { lines: [0], lines2: [4] }],
  });

  it('fails when a rule on the union leads to another option', () => {
    const findings = errors(runCheck('uniqueSolution', misleading(), 10));
    assert.match(messages(findings), /union: setOperation\(op=or\)\/row gives .* leads to option B/);
    assert.ok(findings.every((found) => found.subject?.startsWith('union')), messages(findings));
  });

  it('fails when a toolkit rule on the union alone leads to the solution, harder than the layers as it is', () => {
    const findings = errors(runCheck('shortcut', readableAsOr()));
    assert.match(messages(findings), /union: setOperation\(op=or\)\/row .* alone leads to option A/);
    assert.ok(findings.every((found) => found.subject?.startsWith('union')), messages(findings));
  });

  it('counts another figure of the matrix as a typical mistake', () => {
    const findings = runCheck('distractors', readableAsOr());
    assert.deepEqual(findings.filter((found) => found.severity !== 'info'), []);
  });
});
