import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { drawFeatures, withSolutionOnly } from '../src/generator/draft.ts';
import { parsePins } from '../src/generator/pins.ts';
import { randomFrom } from '../src/generator/random.ts';
import { drawScene } from '../src/generator/scene.ts';
import type { Level } from '../src/level.ts';
import type { Element } from '../src/scene.ts';

const SEEDS = 20;

/** Every element of the fields of scenes drawn from pinned layers, one scene per seed. */
export function sceneElements(level: Level, layers: readonly string[], seeds = SEEDS): readonly (readonly Element[])[] {
  const pins = parsePins({ layers });
  return Array.from({ length: seeds }, (_unused, seed) => {
    const blueprint = drawBlueprint({ level, seed, pins }, randomFrom(seed));
    const features = drawFeatures(randomFrom(seed), blueprint);
    assert.ok(features, `values for seed ${seed}`);
    const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
    return scene.fields.flat().flatMap((picture) => picture ?? []);
  });
}

const COUNT_LAYER = 'progression(start=free,step=1)/row@count';

describe('count in the scene', () => {
  it('puts every count element on a place of the 3×3 grid', () => {
    for (const element of sceneElements(2, [COUNT_LAYER]).flat()) assert.match(element.place ?? 'middle', /^grid3x3:\d$/);
  });

  it('puts count elements of a separate layer on the 3×3 grid of its region', () => {
    const placed = sceneElements(4, [COUNT_LAYER, 'distributeThree/row@fill']).flat().filter((element) => element.place !== null);
    assert.ok(placed.length > 0 && placed.every((element) => element.region !== 'whole'));
    for (const element of placed) assert.match(element.place ?? '', /^grid3x3:\d$/);
  });
});

describe('count dots', () => {
  it('draws a count layer of a separate region as dots: filled, solid, at the grade-4 radius of its place', () => {
    const elements = sceneElements(4, [COUNT_LAYER, 'distributeThree/row@fill']).flat().filter((element) => element.place !== null);
    for (const element of elements) {
      assert.equal(element.type, 'dot');
      assert.equal(element.fill, 'black');
      assert.equal(element.lineStyle, 'solid');
      assert.equal(element.radius, 6.8);
    }
  });

  it('keeps shapes for a count layer in the whole field at a fixed grade', () => {
    for (const element of sceneElements(2, [COUNT_LAYER]).flat()) assert.notEqual(element.type, 'dot');
  });
});
