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

/** The grid places of each field, split where the place order restarts: one list per field, in field order. */
function fieldsOf(elements: readonly Element[]): readonly (readonly number[])[] {
  const fields: number[][] = [];
  let last = Infinity;
  for (const element of elements) {
    const place = Number(element.place?.split(':')[1]);
    if (place <= last) fields.push([]);
    fields.at(-1)?.push(place);
    last = place;
  }
  return fields;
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

describe('count placement', () => {
  /** Places of the 3×3 grid in reading order: 0 top left, 4 the middle, 8 bottom right. */
  const DICE: Readonly<Record<number, readonly number[]>> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
    7: [0, 2, 3, 4, 5, 6, 8],
    8: [0, 1, 2, 3, 5, 6, 7, 8],
    9: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  };

  it('places the count as dice patterns: 1–6 as on a die, 7 an H, 8 all but the middle, 9 all', () => {
    let seen = 0;
    for (const elements of sceneElements(2, [COUNT_LAYER], 40)) {
      for (const field of fieldsOf(elements)) {
        assert.deepEqual(field, DICE[field.length]);
        seen |= 1 << field.length;
      }
    }
    assert.ok(seen > 1 << 6, 'counts above 6 drawn');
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
