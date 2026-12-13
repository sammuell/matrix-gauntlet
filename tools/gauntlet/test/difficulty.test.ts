import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { puzzleDifficulty } from '../src/difficulty.ts';
import type { FeatureKind } from '../src/features.ts';
import { findRule } from '../src/rules/index.ts';
import type { Rule } from '../src/rules/types.ts';
import { build } from './helpers.ts';
import { validLevel4 } from './puzzles.ts';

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
  it('puts counting below the difference (test/fixtures/invalid/difference-count-shortcut.json)', () => {
    const counting = rule(ORDINAL, 'linear(a=1,b=1,offset=0)/row');
    const difference = rule(PLACES, 'setOperation(op=firstMinusSecond)/row');
    assert.ok(counting.difficulty < difference.difficulty);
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
    assert.ok(result.parts.some((part) => part.name.startsWith('layer ')));
    assert.ok(result.parts.some((part) => part.name === 'field class'));
  });
});
