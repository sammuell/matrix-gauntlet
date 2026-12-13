import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cyclic, nominal, ordinal, placeset, singleLayer, type RawFeature, type RawMatrix, type RawPuzzle } from './helpers.ts';
import { errors, messages, runCheck, severities } from './check-helpers.ts';
import { OR_FLIP_OPTIONS_WITHOUT_BLOCKER, orFlipPuzzle, validLevel4 } from './puzzles.ts';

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

describe('hiddenFields', () => {
  it('accepts a puzzle without a hidden field below level VI', () => {
    assert.deepEqual(runCheck('hiddenFields', validLevel4()), []);
  });

  it('allows no hidden field before level VI', () => {
    const findings = runCheck('hiddenFields', { ...validLevel4(), level: 5, hidden: [{ row: 0, column: 0 }] });
    assert.match(messages(errors(findings)), /level V allows no hidden field, found 1/);
  });

  it('allows at most one hidden field on level VIII', () => {
    const hidden = [{ row: 0, column: 0 }, { row: 1, column: 0 }];
    assert.match(messages(errors(runCheck('hiddenFields', { ...validLevel4(), level: 8, hidden }))), /a puzzle has at most one hidden field, found 2/);
  });

  it('requires a hidden field on level X', () => {
    assert.match(messages(errors(runCheck('hiddenFields', { ...validLevel4(), level: 10 }))), /level X needs a hidden field/);
  });

  it('keeps the line of the "?" free of the hidden field for operations', () => {
    const findings = runCheck('hiddenFields', orWithHidden([{ row: 2, column: 0 }]));
    assert.match(messages(errors(findings)), /dots: the row with the "\?" has another hidden field/);
  });

  it('needs a fully visible line for operations', () => {
    const findings = runCheck('hiddenFields', orWithHidden([{ row: 0, column: 0 }, { row: 1, column: 1 }], 8));
    assert.match(messages(errors(findings)), /dots: setOperation\(op=or\)\/row needs a fully visible row/);
  });

  it('accepts an operation with one hidden field outside the line of the "?"', () => {
    assert.deepEqual(runCheck('hiddenFields', orWithHidden([{ row: 0, column: 2 }])), []);
  });

  it('places the hidden field on level VI in the row or column of the "?"', () => {
    const findings = runCheck('hiddenFields', orWithHidden([{ row: 0, column: 0 }]));
    assert.match(messages(errors(findings)), /level VI puts the hidden field in the row or column of the "\?"/);
  });

  it('places no hidden field on level X in the row or column of the "?"', () => {
    const hidden = [{ row: 2, column: 0 }];
    assert.match(messages(errors(runCheck('hiddenFields', { ...validLevel4(), level: 10, hidden }))), /level X puts the hidden field neither in the row nor in the column/);
    assert.deepEqual(runCheck('hiddenFields', { ...validLevel4(), level: 10, hidden: [{ row: 0, column: 1 }] }), []);
  });

  it('places the hidden field in the row or column of the "?" on level VII', () => {
    const findings = runCheck('hiddenFields', { ...validLevel4(), level: 7, hidden: [{ row: 0, column: 0 }] });
    assert.match(messages(errors(findings)), /level VII puts the hidden field in the row or column of the "\?"/);
    assert.deepEqual(runCheck('hiddenFields', { ...validLevel4(), level: 7, hidden: [{ row: 0, column: 2 }] }), []);
  });

  it('places the hidden field anywhere on levels VIII and IX', () => {
    assert.deepEqual(runCheck('hiddenFields', { ...validLevel4(), level: 8, hidden: [{ row: 0, column: 0 }] }), []);
    assert.deepEqual(runCheck('hiddenFields', { ...validLevel4(), level: 9, hidden: [{ row: 0, column: 0 }] }), []);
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

describe('levelConformance', () => {
  it('accepts the valid puzzle', () => {
    assert.deepEqual(runCheck('levelConformance', validLevel4()), []);
  });

  it('counts two layers in different directions as the novelty of level IV', () => {
    const shapes = ['circle', 'square', 'triangle'];
    const byRow: RawMatrix = [['circle', 'circle', 'circle'], ['square', 'square', 'square'], ['triangle', 'triangle', 'triangle']];
    const byColumn: RawMatrix = [['circle', 'square', 'triangle'], ['circle', 'square', 'triangle'], ['circle', 'square', 'triangle']];
    const puzzle = (second: string, values: RawMatrix): RawPuzzle => ({
      ...validLevel4(),
      features: [nominal('shape', shapes, 'constant/row', byRow), nominal('frame', shapes, second, values)],
      options: shapes.flatMap((shape) => shapes.map((frame) => ({ shape, frame }))),
    });
    assert.doesNotMatch(messages(runCheck('levelConformance', puzzle('constant/column', byColumn))), /no layer uses a rule of level IV/);
    assert.match(messages(errors(runCheck('levelConformance', puzzle('constant/row', byRow)))), /no layer uses a rule of level IV/);
  });

  it('counts a Latin layer, which holds in every row and column, as a different direction from a layer by row', () => {
    const shapes = ['circle', 'square', 'triangle'];
    const byRow: RawMatrix = [['circle', 'circle', 'circle'], ['square', 'square', 'square'], ['triangle', 'triangle', 'triangle']];
    const square: RawMatrix = [['circle', 'square', 'triangle'], ['square', 'triangle', 'circle'], ['triangle', 'circle', 'square']];
    const latin = 'latin(orientation=rising)/matrix';
    const puzzle = (first: RawFeature): RawPuzzle => ({
      ...validLevel4(),
      features: [first, nominal('frame', shapes, latin, square)],
      options: shapes.flatMap((shape) => shapes.map((frame) => ({ shape, frame }))),
    });
    assert.doesNotMatch(messages(runCheck('levelConformance', puzzle(nominal('shape', shapes, 'constant/row', byRow)))), /no layer uses a rule of level IV/);
    assert.match(messages(errors(runCheck('levelConformance', puzzle(nominal('shape', shapes, latin, square))))), /no layer uses a rule of level IV/);
  });

  it('allows at most three layers', () => {
    const valid = validLevel4();
    const extra = (name: string): RawFeature => cyclic(name, 4, 'constant/row', [[0, 0, 0], [1, 1, 1], [2, 2, 2]]);
    const raw = { ...valid, features: [...valid.features, extra('a'), extra('b')], options: valid.options.map((option) => ({ ...option, a: 2, b: 2 })) };
    assert.match(messages(errors(runCheck('levelConformance', raw))), /at most 3 layers, found 4/);
  });

  it('reports a rule above the level of the puzzle', () => {
    const findings = runCheck('levelConformance', { ...validLevel4(), level: 3 });
    assert.match(messages(errors(findings)), /count: progression\(start=free,step=1\)\/row belongs to level IV, above level III/);
  });

  it('counts the basic rules of levels I and II as the rules of level III', () => {
    assert.doesNotMatch(messages(runCheck('levelConformance', { ...validLevel4(), level: 3 })), /no layer uses a rule of level III/);
  });

  it('uses one layer on levels I and II and three on level X', () => {
    assert.match(messages(errors(runCheck('levelConformance', { ...validLevel4(), level: 2 }))), /level II uses 1 layer, found 2/);
    const [count] = validLevel4().features;
    if (count === undefined) throw new Error('fixture changed');
    const oneLayer = { ...validLevel4(), level: 8, features: [count] };
    assert.match(messages(errors(runCheck('levelConformance', oneLayer))), /level VIII uses 2 layers, found 1/);
    assert.match(messages(errors(runCheck('levelConformance', { ...validLevel4(), level: 10 }))), /level X uses 3 layers, found 2/);
  });

  it('requires a layer with a rule of the current level', () => {
    assert.match(messages(errors(runCheck('levelConformance', { ...validLevel4(), level: 5 }))), /no layer uses a rule of level V/);
  });

  it('starts noise at level VI, with one noise feature at most', () => {
    assert.match(messages(errors(runCheck('levelConformance', withNoise(PATTERNLESS, NOISE_OPTION_VALUES, 5)))), /noise starts at level VI/);
    const twice = withNoise(PATTERNLESS);
    const second: RawFeature = { name: 'tilt', kind: { type: 'cyclic', size: 4 }, role: 'noise', values: [[0, 1, 3], [2, 0, 1], [3, 3, 0]] };
    const raw = { ...twice, features: [...twice.features, second], options: twice.options.map((option) => ({ ...option, tilt: 1 })) };
    assert.match(messages(errors(runCheck('levelConformance', raw))), /at most 1 noise feature, found 2/);
  });

  it('uses noise or a hidden field on levels VI and VII, not both', () => {
    const raw = { ...withNoise(PATTERNLESS), hidden: [{ row: 0, column: 0 }] };
    assert.match(messages(errors(runCheck('levelConformance', raw))), /levels VI and VII use noise or a hidden field, not both/);
  });

  it('uses only the line styles of the level', () => {
    const valid = validLevel4();
    const line: RawFeature = {
      ...nominal('line', ['solid', 'dotted', 'wavy'], 'constant/row', [['wavy', 'wavy', 'wavy'], ['wavy', 'wavy', 'wavy'], ['wavy', 'wavy', 'wavy']]),
      role: 'constant',
      attribute: 'lineStyle',
    };
    const raw = { ...valid, features: [...valid.features, line], options: valid.options.map((option) => ({ ...option, line: 'wavy' })) };
    assert.match(messages(errors(runCheck('levelConformance', raw))), /line style wavy is not used before level VII/);
  });

  it('needs visible places for operations that fill empty places', () => {
    const raw = singleLayer(placeset('dots', 'halves6', 'setOperation(op=nor)/row', [
      [[0, 1], [2, 3], [4, 5]],
      [[0], [1], [2, 3, 4, 5]],
      [[0, 1, 2], [3], [4, 5]],
    ]), [[4, 5], [5], [4], [3, 4, 5]], 0, 7);
    assert.match(messages(errors(runCheck('levelConformance', raw))), /dots: nor needs visible places \(a grid anchor\)/);
  });
});

describe('history', () => {
  const previous = { question: { row: 0, column: 0 }, rules: ['latin(orientation=rising)/matrix'], anchor: 'cross' };

  it('has nothing to say without a previous puzzle', () => {
    assert.deepEqual(runCheck('history', validLevel4()), []);
  });

  it('accepts a puzzle that differs from the previous one', () => {
    assert.deepEqual(runCheck('history', { ...validLevel4(), history: previous }), []);
  });

  it('reports the same field, the same rules and the same anchor', () => {
    const raw = {
      ...validLevel4(),
      history: { question: { row: 2, column: 2 }, rules: ['latin(orientation=rising)/matrix', 'progression(step=1,start=free)/row'], anchor: 'frame' },
    };
    const text = messages(errors(runCheck('history', raw)));
    assert.match(text, /the "\?" is on the same field as in the previous puzzle/);
    assert.match(text, /same rule combination as the previous puzzle/);
    assert.match(text, /same anchor as the previous puzzle/);
  });

  it('allows the same field on levels I to III, where only the bottom right field has a weight', () => {
    const sameField = { ...previous, question: { row: 2, column: 2 } };
    for (const level of [1, 2, 3]) {
      assert.deepEqual(runCheck('history', { ...validLevel4(), level, history: sameField }), []);
    }
    assert.match(messages(errors(runCheck('history', { ...validLevel4(), history: sameField }))), /same field/);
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
