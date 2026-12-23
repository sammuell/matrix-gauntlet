import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { FeatureKind } from '../src/features.ts';
import { findRule } from '../src/rules/index.ts';
import type { Rule } from '../src/rules/types.ts';

const ORDINAL: FeatureKind = { type: 'ordinal', min: 1, max: 5 };
const NOMINAL_WITH_EMPTY: FeatureKind = { type: 'nominal', values: ['a', 'b', 'empty'] };
const PLACES: FeatureKind = { type: 'placeset', layout: 'corners4' };

function rule(kind: FeatureKind, id: string, attribute: string | null = null): Rule {
  const found = findRule(kind, id, attribute);
  assert.ok(found, `${id} exists`);
  return found;
}

const sources = (found: Rule): string[] => found.contributions.map((entry) => `${entry.source}:${entry.name}=${entry.value}`);

describe('rule level and rule type', () => {
  it('takes the level from the largest contribution of axes, carrier and scope', () => {
    const found = rule(ORDINAL, 'progression(start=free,step=2)/row');
    assert.deepEqual(sources(found), ['family:family=progression', 'axis:start=free', 'axis:step=2', 'scope:scope=row']);
    assert.equal(found.level, 5);
  });

  it('names the type after the group of the winning contribution', () => {
    assert.equal(rule(ORDINAL, 'progression(start=free,step=2)/row').type, 'stepTwo');
    assert.equal(rule(ORDINAL, 'progression(start=free,step=1)/row').type, 'freeStart');
    assert.equal(rule(PLACES, 'setOperation(op=xor)/row').type, 'xorDifference');
  });

  it('gives a tie to the first contribution in declared order', () => {
    // op=xor is level VI and post=mirrorTopBottom level VII: the post-processing wins; a tie would go to the operation.
    const found = rule(PLACES, 'setOperation(op=xor,post=mirrorTopBottom)/row');
    assert.equal(found.level, 7);
    assert.equal(found.type, 'postProcessing');
    const tie = rule(PLACES, 'setOperation(op=nor,post=mirrorTopBottom)/row');
    assert.equal(tie.level, 7);
    assert.equal(tie.type, 'nor');
  });

  it('falls back to the base group of the family when nothing is above level I', () => {
    const found = rule(ORDINAL, 'progression(across=1,down=1)/matrix');
    assert.equal(found.level, 1);
    assert.equal(found.type, 'progression');
    assert.equal(rule({ type: 'nominal', values: ['a', 'b', 'c'] }, 'constant/row').type, 'constant');
  });

  it('adds the carrier and the scope as contributions', () => {
    const corners = rule(ORDINAL, 'progression(across=1,down=1)/matrix', 'corners');
    assert.equal(corners.level, 2);
    assert.equal(corners.type, 'corners');
    assert.deepEqual(sources(corners).slice(-3), ['axis:step=1', 'carrier:carrier=corners', 'scope:scope=matrix']);
    const diagonal = rule(NOMINAL_WITH_EMPTY, 'constant/diagonal');
    assert.equal(diagonal.level, 9);
    assert.equal(diagonal.type, 'wholeMatrix');
  });

  it('raises Latin on an empty value to level V, and not when the empty value is unused', () => {
    assert.equal(rule(NOMINAL_WITH_EMPTY, 'latin(orientation=rising)/matrix').level, 5);
    assert.equal(rule(NOMINAL_WITH_EMPTY, 'latin(orientation=rising)/matrix').type, 'emptyValue');
    assert.equal(rule({ ...NOMINAL_WITH_EMPTY, usesEmpty: false } as FeatureKind, 'latin(orientation=rising)/matrix').level, 2);
  });
});

describe('a spiral end', () => {
  const RULES: readonly (readonly [string, number, number, string])[] = [
    ['progression(across=1,down=1)/matrix', 2, 2, 'spiral'],
    ['progression(across=-2,down=1)/matrix', 3, 5, 'stepTwo'],
    ['progression(across=2,down=2)/matrix', 3, 5, 'stepTwo'],
    ['progression(start=free,step=-1)/row', 3, 4, 'freeStart'],
    ['progression(start=free,step=2)/column', 4, 5, 'stepTwo'],
  ];

  it('weighs less for a free start and for step ±2 than other progressions, at the same level and type', () => {
    for (const [id, difficulty, level, type] of RULES) {
      const found = rule(ORDINAL, id, 'spiral');
      assert.deepEqual([found.difficulty, found.level, found.type], [difficulty, level, type], id);
      assert.equal(found.difficulty, found.contributions.reduce((sum, entry) => sum + entry.difficulty, 0), id);
    }
  });

  it('leaves progressions on other features as they are', () => {
    assert.equal(rule(ORDINAL, 'progression(start=free,step=2)/row').difficulty, 7);
    assert.equal(rule(ORDINAL, 'progression(start=free,step=2)/row', 'size').difficulty, 7);
  });
});

describe('carrier and scope together', () => {
  it('keeps a spiral along a diagonal at level IX: the scope is never overwritten by the carrier', () => {
    // Before the rule specs, the spiral level replaced the scope level and put this rule on level IV.
    assert.equal(rule(ORDINAL, 'progression(start=free,step=-1)/diagonal', 'spiral').level, 9);
    assert.equal(rule(ORDINAL, 'progression(start=free,step=-1)/row', 'spiral').level, 4);
  });
});
