import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pickVariant, POST_PROCESSED_CHANCE, ZERO_OFFSET_CHANCE, type Variant } from '../src/generator/variants.ts';
import { randomFrom, type Random } from '../src/generator/random.ts';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { candidatesAt } from '../src/generator/candidates.ts';
import { lineStylesAt } from '../src/generator/levels.ts';
import { rulesFor } from '../src/rules/index.ts';
import type { Rule } from '../src/rules/types.ts';

const variant = (params: Variant['rule']['id']['params']): Variant => ({ rule: { id: { params } } });

/** Answers every chance with `outcome`, records what was asked, and picks the first item. */
function fixedRandom(outcome: boolean): Random & { readonly asked: number[] } {
  const asked: number[] = [];
  const first = <T>(items: readonly T[]): T => items[0] as T;
  return {
    asked,
    int: () => 0,
    chance: (p) => {
      asked.push(p);
      return outcome;
    },
    pick: first,
    pickWeighted: (items) => first(items),
  };
}

describe('post-processed or plain', () => {
  const plain = variant({ op: 'and' });
  const mirrored = variant({ op: 'and', post: 'mirrorTopBottom' });

  it('gives a post-processed variant when the chance succeeds', () => {
    const random = fixedRandom(true);
    assert.equal(pickVariant(random, [plain, mirrored]), mirrored);
    assert.deepEqual(random.asked, [POST_PROCESSED_CHANCE]);
  });

  it('gives a plain variant when the chance fails', () => {
    assert.equal(pickVariant(fixedRandom(false), [mirrored, plain]), plain);
  });

  it('asks no chance when only one kind fits', () => {
    for (const only of [plain, mirrored]) {
      const random = fixedRandom(true);
      assert.equal(pickVariant(random, [only]), only);
      assert.deepEqual(random.asked, []);
    }
  });
});

describe('offset 0 or another offset', () => {
  const plain = variant({ a: 1, b: 1, offset: 0 });
  const shifted = variant({ a: 1, b: 1, offset: 2 });

  it('gives offset 0 when the chance succeeds', () => {
    const random = fixedRandom(true);
    assert.equal(pickVariant(random, [shifted, plain]), plain);
    assert.deepEqual(random.asked, [ZERO_OFFSET_CHANCE]);
  });

  it('gives another offset when the chance fails', () => {
    assert.equal(pickVariant(fixedRandom(false), [plain, shifted]), shifted);
  });

  it('asks no chance when only one kind fits, or the rules have no offset', () => {
    for (const only of [[plain], [shifted], [variant({ sum: 3 }), variant({ sum: 4 })]]) {
      const random = fixedRandom(true);
      assert.equal(pickVariant(random, only), only[0]);
      assert.deepEqual(random.asked, []);
    }
  });
});

describe('the arithmetic the generator draws', () => {
  const COUNT = { type: 'ordinal', min: 1, max: 9 } as const;
  const TWO_FIELD_FORMS = ['1,1', '1,-1', '-1,1'];
  const formOf = (rule: Rule): string => `${rule.id.params['a']},${rule.id.params['b']}`;

  it('is a sum or a difference of the two fields, never one field alone or both subtracted', () => {
    const drawn = candidatesAt(9, lineStylesAt(9)).filter((candidate) => candidate.rule.id.family === 'linear');
    assert.deepEqual([...new Set(drawn.map((candidate) => formOf(candidate.rule)))].sort(), [...TWO_FIELD_FORMS].sort());
  });

  it('leaves every form in the catalog, for the verifier', () => {
    const catalog = rulesFor(COUNT, null).filter((rule) => rule.id.family === 'linear');
    assert.ok(catalog.some((rule) => formOf(rule) === '1,0'));
    assert.ok(catalog.some((rule) => formOf(rule) === '-1,-1'));
  });
});

describe('the draw of a blueprint', () => {
  const LEVEL = 8;
  const SEEDS = 200;
  const MIXED_TYPES = ['nor', 'xnor'];

  /** The seeded draw, but post-processing never succeeds. */
  function withoutPostProcessing(seed: number): Random {
    const random = randomFrom(seed);
    return { ...random, chance: (p) => (p === POST_PROCESSED_CHANCE ? false : random.chance(p)) };
  }

  it('draws the kind first: with post-processing failing, a group with plain variants gives none', () => {
    const mixed = Array.from({ length: SEEDS }, (_unused, seed) => drawBlueprint({ level: LEVEL, seed }, withoutPostProcessing(seed)))
      .flatMap((blueprint) => blueprint.layers)
      .filter((layer) => MIXED_TYPES.includes(layer.type));
    assert.ok(mixed.length > 0, 'some layer is a NOR or XNOR');
    assert.deepEqual(mixed.filter((layer) => layer.rule.includes('post=')), []);
  });
});
