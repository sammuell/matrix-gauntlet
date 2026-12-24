import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pickVariant, POST_PROCESSED_CHANCE, type Variant } from '../src/generator/variants.ts';
import { randomFrom, type Random } from '../src/generator/random.ts';
import { drawBlueprint } from '../src/generator/blueprint.ts';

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
