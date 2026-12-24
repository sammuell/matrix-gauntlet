import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { puzzleDifficulty } from '../src/difficulty.ts';
import { generate } from '../src/generator/generate.ts';
import { parsePins } from '../src/generator/pins.ts';
import type { FeatureKind } from '../src/features.ts';
import { findRule } from '../src/rules/index.ts';
import type { Rule } from '../src/rules/types.ts';
import { build, nominal, ordinal, singleLayer } from './helpers.ts';
import { countPuzzle, orFlipPuzzle, overlayPuzzle, validLevel4 } from './puzzles.ts';
import type { RawPuzzle } from './helpers.ts';

const ORDINAL: FeatureKind = { type: 'ordinal', min: 1, max: 5 };
const PLACES: FeatureKind = { type: 'placeset', layout: 'corners4' };

function rule(kind: FeatureKind, id: string, attribute: string | null = null): Rule {
  const found = findRule(kind, id, attribute);
  assert.ok(found, `${id} exists`);
  return found;
}

describe('rule difficulty', () => {
  it('is the sum of the contributions of family, axes, carrier and scope', () => {
    const found = rule(ORDINAL, 'progression(start=free,step=2)/diagonal', 'corners');
    assert.equal(found.difficulty, found.contributions.reduce((sum, entry) => sum + entry.difficulty, 0));
    assert.ok(found.contributions.length >= 5);
  });

  // The ordering the shortcut check relies on; each line names the fixture or test the pair comes from.
  it('puts counting below the erasure (test/fixtures/invalid/erasure-count-shortcut.json)', () => {
    const counting = rule(ORDINAL, 'linear(a=1,b=1,offset=0)/row');
    const erasure = rule(PLACES, 'setOperation(op=firstErasedBySecond)/row');
    assert.ok(counting.difficulty < erasure.difficulty);
  });

  it('puts counting below OR plus flip (test/fixtures/invalid/or-flip-count-shortcut.json)', () => {
    const counting = rule(ORDINAL, 'linear(a=1,b=1,offset=0)/row');
    const orFlip = rule(PLACES, 'setOperation(op=or,post=mirrorTopBottom)/row');
    assert.ok(counting.difficulty < orFlip.difficulty);
  });

  it('puts Latin below the rules of later levels (test/checks-b.test.ts, shortcut)', () => {
    const latin = rule({ type: 'nominal', values: ['a', 'b', 'c'] }, 'latin(orientation=rising)/matrix');
    assert.ok(latin.difficulty < rule({ type: 'nominal', values: ['a', 'b', 'c'] }, 'distributeThree/row').difficulty);
  });

  it('makes a diagonal and a larger step harder', () => {
    const base = rule(ORDINAL, 'progression(start=free,step=1)/row');
    assert.ok(base.difficulty < rule(ORDINAL, 'progression(start=free,step=1)/diagonal').difficulty);
    assert.ok(base.difficulty < rule(ORDINAL, 'progression(start=free,step=2)/row').difficulty);
    assert.ok(rule(ORDINAL, 'progression(start=free,step=2)/row').difficulty < rule(ORDINAL, 'progression(start=free,step=3)/row').difficulty);
  });

  it('keeps operations that are never the intended rule out of the toolkit', () => {
    for (const op of ['nand', 'first', 'second', 'empty', 'full', 'firstImpliesSecond', 'secondImpliesFirst']) {
      assert.equal(rule(PLACES, `setOperation(op=${op})/row`).toolkit, false, op);
    }
    assert.equal(rule(PLACES, 'setOperation(op=xor)/row').toolkit, true);
    assert.equal(rule(PLACES, 'setOperation(op=notFirst)/row').toolkit, true);
  });
});

describe('puzzle difficulty', () => {
  it('lists the parts and adds them up', () => {
    const result = puzzleDifficulty(build(validLevel4()));
    assert.ok(result.parts.length >= 2);
    assert.equal(result.total, result.parts.reduce((sum, part) => sum + part.value, 0));
    assert.ok(result.parts.some((part) => part.name.startsWith('layer:')));
    assert.ok(result.parts.some((part) => part.name === 'fieldClass'));
  });

  /** The count puzzle with its count layer placed by `placement`. */
  function placedBy(placement: string): RawPuzzle {
    const raw = countPuzzle();
    return { ...raw, features: raw.features.map((feature) => ({ ...feature, placement })) };
  }

  const fillOrderPart = (raw: RawPuzzle): number | undefined => puzzleDifficulty(build(raw)).parts.find((part) => part.name === 'fillOrder')?.value;

  it('adds 0.5 for a count that fills from a bottom corner, nothing for dice or a fill from the top', () => {
    assert.equal(fillOrderPart(placedBy('bottomLeftByColumn')), 0.5);
    assert.equal(fillOrderPart(placedBy('bottomRightByRow')), 0.5);
    assert.equal(fillOrderPart(placedBy('topRightByColumn')), 0);
    assert.equal(fillOrderPart(placedBy('dice')), 0);
    assert.equal(fillOrderPart(countPuzzle()), 0);
  });

  it('rejects a placement that is neither dice nor a fill order', () => {
    assert.throws(() => build(placedBy('sideways')), /placement/);
  });

  const hiddenFieldPart = (raw: RawPuzzle): number | undefined => puzzleDifficulty(build(raw)).parts.find((part) => part.name === 'hiddenField')?.value;
  const HIDDEN = [{ row: 1, column: 0 }];

  it('weighs a hidden field 3 when every rule holds within a row', () => {
    assert.equal(hiddenFieldPart({ ...countPuzzle(), hidden: HIDDEN }), 3);
    assert.equal(hiddenFieldPart(countPuzzle()), 0);
  });

  it('weighs a hidden field 6 when a layer has an operation rule', () => {
    assert.equal(hiddenFieldPart({ ...orFlipPuzzle(), hidden: HIDDEN }), 6);
    assert.equal(hiddenFieldPart(orFlipPuzzle()), 0);
  });

  it('weighs a hidden field 6 with a constant sum, 3 with Distribute Three', () => {
    const constantSum = ordinal('count', 1, 5, 'constantSum(sum=9)/row', [[2, 3, 4], [5, 1, 3], [4, 4, 1]]);
    const distributeThree = nominal('fill', ['black', 'white', 'gray'], 'distributeThree/row', [
      ['black', 'white', 'gray'],
      ['gray', 'black', 'white'],
      ['white', 'gray', 'black'],
    ]);
    assert.equal(hiddenFieldPart({ ...singleLayer(constantSum, [1, 2, 3, 4], 0, 8), hidden: HIDDEN }), 6);
    assert.equal(hiddenFieldPart({ ...singleLayer(distributeThree, ['black', 'white', 'gray'], 2, 8), hidden: HIDDEN }), 3);
  });

  const ROTATION = { name: 'rotation', kind: { type: 'cyclic', size: 8 }, role: 'layer', rule: 'progression(start=free,step=1)/row', attribute: 'rotation', values: [[0, 1, 2], [1, 2, 3], [2, 3, 4]] } as const;
  const turning = (shapes?: readonly string[]): RawPuzzle => singleLayer({ ...ROTATION, ...(shapes === undefined ? {} : { shapes }) }, [5, 4, 6, 3], 0);
  const trianglePart = (raw: RawPuzzle): number | undefined => puzzleDifficulty(build(raw)).parts.find((part) => part.name === 'triangleDirection')?.value;

  it('adds 0.5 once when a rotation turns a triangle, nothing for teardrop, arrow, dart or without shapes', () => {
    assert.equal(trianglePart(turning(['triangle'])), 0.5);
    assert.equal(trianglePart(turning(['arrow', 'triangle'])), 0.5);
    assert.equal(trianglePart(turning(['teardrop', 'arrow', 'dart'])), 0);
    assert.equal(trianglePart(turning()), 0);
  });

  const lineStylePart = (raw: RawPuzzle): number | undefined => puzzleDifficulty(build(raw)).parts.find((part) => part.name === 'lineStyle')?.value;

  it('adds 0.5 for a constant line style other than solid', () => {
    assert.equal(lineStylePart({ ...countPuzzle(), lineStyle: 'dotted' }), 0.5);
    assert.equal(lineStylePart({ ...countPuzzle(), lineStyle: 'solid' }), 0);
    assert.equal(lineStylePart(countPuzzle()), 0);
  });
});

describe('the weight of a spiral', () => {
  it('counts a free start on a spiral end as 1', () => {
    const spiral = { ...ordinal('spiral', 1, 12, 'progression(start=free,step=1)/row', [[1, 2, 3], [2, 3, 4], [3, 4, 5]]), attribute: 'spiral' };
    const part = puzzleDifficulty(build(singleLayer(spiral, [5, 4, 6, 3], 0))).parts.find(({ name }) => name === 'layer:spiral');
    assert.equal(part?.value, 3);
  });
});

describe('the weight of a two-ended spiral', () => {
  const PLAIN = 'progression(across=1,down=1)/matrix';
  const FREE = 'progression(start=free,step=1)/row';
  const DOUBLE = 'progression(start=free,step=2)/row';
  const ends = (inner: string, outer: string): number => {
    const end = (name: string, rule: string) => ({ ...ordinal(name, 1, 12, rule, [[1, 2, 3], [2, 3, 4], [3, 4, 5]]), attribute: 'spiral' });
    const raw = singleLayer(end('spiral', inner), [], 0);
    const puzzle = build({ ...raw, features: [end('spiral', inner), { ...end('spiral2', outer), end: 'outer' }], options: [{ spiral: 5, spiral2: 1 }] });
    return puzzleDifficulty(puzzle).parts.filter(({ name }) => name.startsWith('layer:')).reduce((sum, part) => sum + part.value, 0);
  };

  it('counts the heavier end in full and the lighter one at half', () => {
    assert.equal(ends(PLAIN, PLAIN), 3);
    assert.equal(ends(PLAIN, FREE), 4);
    assert.equal(ends(FREE, FREE), 4.5);
    assert.equal(ends(DOUBLE, DOUBLE), 6);
  });
});

describe('the weight of stroke figures', () => {
  const part = (raw: RawPuzzle, name: string): number => puzzleDifficulty(build(raw)).parts.find((other) => other.name === name)?.value ?? Number.NaN;
  const generated = (level: 5 | 9, layers: readonly string[]) => {
    const { puzzle } = generate({ level, seed: 1, pins: parsePins({ layers }) });
    return Object.fromEntries(puzzleDifficulty(puzzle).parts.map((other) => [other.name, other.value]));
  };

  it('weighs a stroke overlay by its layers and by the strokes its fields show', () => {
    // Two constant layers of 5 each; the nine fields show 14 strokes, 3 each on average, rounded to halves.
    const constants = overlayPuzzle('rays', [[0], [], [4]], [[2, 6], [4], []]);
    assert.equal(part(constants, 'strokeOverlay'), 10);
    assert.equal(part(constants, 'strokes'), 4.5);
  });

  it('weighs a Latin layer double a constant one', () => {
    assert.equal(generated(9, ['latin(orientation=rising)/matrix@places:rays', 'constant/row@places:rays'])['strokeOverlay'], 15);
    assert.equal(generated(9, ['latin(orientation=rising)/matrix@places:rays', 'latin(orientation=falling)/matrix@places:rays'])['strokeOverlay'], 20);
  });

  it('adds a point per stroke a field of a single set operation shows on average', () => {
    const parts = generated(5, ['setOperation(op=or)/row@places:squareBlock']);
    assert.ok(parts['strokes']! > 0 && parts['strokes']! <= 7);
    assert.equal(parts['strokeOverlay'], 0);
  });

  it('adds nothing to any other puzzle', () => {
    assert.equal(part(validLevel4(), 'strokeOverlay'), 0);
    assert.equal(part(validLevel4(), 'strokes'), 0);
  });
});
