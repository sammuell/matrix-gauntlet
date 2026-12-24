import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadPuzzle, optionValue, PuzzleFormatError } from '../src/model.ts';
import { build, nominal, ordinal, placeset, singleLayer, type RawFeature, type RawPuzzle } from './helpers.ts';

const COUNT = ordinal('count', 1, 9, 'progression(start=free,step=1)/row', [
  [1, 2, 3],
  [2, 3, 4],
  [3, 4, 5],
]);
const VALID: RawPuzzle = singleLayer(COUNT, [5, 4, 6, 3], 0);
const ROTATION: RawFeature = { name: 'rotation', kind: { type: 'cyclic', size: 8 }, role: 'layer', rule: 'progression(start=free,step=1)/row', attribute: 'rotation', values: [[0, 1, 2], [1, 2, 3], [2, 3, 4]] };

function problemsOf(raw: unknown): readonly string[] {
  try {
    loadPuzzle(raw);
  } catch (error) {
    if (error instanceof PuzzleFormatError) return error.problems;
    throw error;
  }
  return [];
}

function withChange(change: Readonly<Record<string, unknown>>): unknown {
  return JSON.parse(JSON.stringify({ ...VALID, ...change }));
}

describe('model', () => {
  it('reads the outer end of a spiral feature and no other end', () => {
    const spiral = (end: string): RawPuzzle => singleLayer({ ...COUNT, attribute: 'spiral', end }, [5, 4, 6, 3], 0);
    assert.equal(build(spiral('outer')).features[0]?.end, 'outer');
    assert.equal(build(VALID).features[0]?.end, undefined);
    for (const end of ['inner', 'middle']) assert.match(problemsOf(spiral(end)).join(), /end: expected "outer"/);
  });

  it('loads a valid puzzle', () => {
    const puzzle = build(VALID);
    assert.equal(puzzle.level, 4);
    assert.equal(puzzle.features.length, 1);
    assert.deepEqual(puzzle.question, { row: 2, column: 2 });
    assert.equal(optionValue(puzzle.options[2], 'count'), 6);
  });

  it('stores place sets as bit masks and nominal values as indices', () => {
    const puzzle = build({
      ...VALID,
      features: [
        placeset('dots', 'halves6', 'constant/row', [
          [[0, 4], [0, 4], [0, 4]],
          [[1], [1], [1]],
          [[], [], []],
        ]),
        nominal('fill', ['black', 'white', 'gray'], 'constant/row', [
          ['black', 'black', 'black'],
          ['gray', 'gray', 'gray'],
          ['white', 'white', 'white'],
        ]),
      ],
      options: [{ dots: [], fill: 'white' }],
      answer: 0,
    });
    assert.equal(puzzle.features[0]?.values[0][0], 0b10001);
    assert.equal(puzzle.features[1]?.values[1][0], 2);
  });

  it('reads a place set on every stroke layout, and no symbols on one', () => {
    const field = [[[0], [1], [2]], [[1], [2], [0]], [[2], [0], [1]]];
    for (const layout of ['rays', 'squareBlock', 'diagonalBox'] as const) {
      const lines = placeset('lines', layout, 'latin(orientation=rising)/matrix', field as never);
      assert.equal(build({ ...VALID, features: [lines], options: [{ lines: [0] }], answer: 0 }).features[0]?.kind.type, 'placeset');
      const symbols = { ...lines, kind: { type: 'symbols', layout } };
      assert.match(problemsOf({ ...VALID, features: [symbols], options: [{ lines: [0] }], answer: 0 }).join(), /kind\.layout: symbols sit on places, not on strokes/);
    }
  });

  it('rejects something that is not an object', () => {
    assert.match(problemsOf([]).join('\n'), /puzzle: expected an object/);
  });

  it('names every missing or malformed field with its path', () => {
    const problems = problemsOf(withChange({ level: 11, question: { row: 3, column: 0 }, answer: 9 })).join('\n');
    assert.match(problems, /level: expected a level from 1 to 10/);
    assert.match(problems, /question\.row: expected 0, 1 or 2/);
    assert.match(problems, /answer: expected an option index/);
  });

  it('rejects a matrix that is not 3×3', () => {
    const feature = { ...COUNT, values: [[1, 2, 3], [2, 3, 4]] };
    assert.match(problemsOf(withChange({ features: [feature] })).join('\n'), /features\[0\]\.values: expected 3 rows/);
  });

  it('rejects unknown layouts and unknown nominal values', () => {
    const problems = problemsOf(
      withChange({
        features: [
          placeset('dots', 'hexagon', 'constant/row', [[[0], [0], [0]], [[0], [0], [0]], [[0], [0], [0]]]),
          nominal('fill', ['black'], 'constant/row', [['black', 'black', 'black'], ['black', 'red', 'black'], ['black', 'black', 'black']]),
        ],
        options: [{ dots: [0], fill: 'black' }],
        answer: 0,
      }),
    ).join('\n');
    assert.match(problems, /features\[0\]\.kind\.layout: unknown layout "hexagon"/);
    assert.match(problems, /features\[1\]\.values\[1\]\[1\]: unknown value "red"/);
  });

  it('reads the shapes a rotation turns', () => {
    const puzzle = build(singleLayer({ ...ROTATION, shapes: ['arrow', 'triangle'] }, [5, 4, 6, 3], 0));
    assert.deepEqual(puzzle.features[0]?.shapes, ['arrow', 'triangle']);
    assert.equal(build(singleLayer(ROTATION, [5, 4, 6, 3], 0)).features[0]?.shapes, undefined);
  });

  it('rejects an unknown shape among the shapes a rotation turns', () => {
    const problems = problemsOf(JSON.parse(JSON.stringify(singleLayer({ ...ROTATION, shapes: ['arrow', 'kite'] }, [5, 4, 6, 3], 0)))).join('\n');
    assert.match(problems, /features\[0\]\.shapes/);
  });

  it('requires a rule for layers and forbids one for noise', () => {
    const { rule: _unused, ...withoutRule } = COUNT;
    const noisy = { ...COUNT, role: 'noise' };
    const problems = problemsOf(withChange({ features: [withoutRule, noisy], options: [{ count: 5 }] })).join('\n');
    assert.match(problems, /features\[0\]\.rule: a layer needs a rule/);
    assert.match(problems, /features\[1\]\.rule: noise follows no rule/);
  });

  it('rejects malformed rule ids', () => {
    const problems = problemsOf(withChange({ features: [{ ...COUNT, rule: 'progression/sideways' }] })).join('\n');
    assert.match(problems, /features\[0\]\.rule: Unknown scope "sideways"/);
  });

  it('rejects a hidden question mark and duplicate hidden fields', () => {
    const problems = problemsOf(
      withChange({ hidden: [{ row: 2, column: 2 }, { row: 0, column: 1 }, { row: 0, column: 1 }] }),
    ).join('\n');
    assert.match(problems, /hidden: the "\?" field cannot be hidden/);
    assert.match(problems, /hidden: field 0,1 is listed twice/);
  });

  it('requires every option to give a value for every feature', () => {
    const problems = problemsOf(withChange({ options: [{ count: 5 }, {}] })).join('\n');
    assert.match(problems, /options\[1\]\.count: missing/);
  });

  it('reads the optional history of the previous puzzle and ignores an old answer letter', () => {
    const puzzle = build({
      ...VALID,
      history: { question: { row: 1, column: 2 }, rules: ['latin(orientation=rising)/matrix'], answer: 'B' },
    });
    assert.deepEqual(puzzle.history, { question: { row: 1, column: 2 }, rules: ['latin(orientation=rising)/matrix'] });
    assert.equal(build(VALID).history, null);
  });
});
