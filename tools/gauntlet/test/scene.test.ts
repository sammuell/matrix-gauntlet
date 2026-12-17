import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { drawFeatures, withSolutionOnly } from '../src/generator/draft.ts';
import { parsePins } from '../src/generator/pins.ts';
import { randomFrom } from '../src/generator/random.ts';
import { drawScene, radiusOf } from '../src/generator/scene.ts';
import type { Level } from '../src/level.ts';
import type { Element, Picture, Scene } from '../src/scene.ts';
import { SCATTERS } from '../src/countPlaces.ts';
import { minimumRadius, outerShapeAllowed } from '../src/legibility.ts';

const SEEDS = 20;

/** Every element of the fields of scenes drawn from pinned layers, one scene per seed. */
export function sceneElements(level: Level, layers: readonly string[], seeds = SEEDS, noise?: string): readonly (readonly Element[])[] {
  return fieldPictures(level, layers, seeds, noise).map((scene) => scene.flat());
}

/** The pictures of the shown fields of scenes drawn from pinned layers, one list per seed. */
function fieldPictures(level: Level, layers: readonly string[], seeds = SEEDS, noise?: string): readonly (readonly Picture[])[] {
  const pins = parsePins({ layers });
  return Array.from({ length: seeds }, (_unused, seed) => {
    const drawn = drawBlueprint({ level, seed, pins }, randomFrom(seed));
    const blueprint = noise === undefined ? drawn : { ...drawn, noise };
    const features = drawFeatures(randomFrom(seed), blueprint);
    assert.ok(features, `values for seed ${seed}`);
    const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
    return scene.fields.flat().filter((picture) => picture !== null);
  });
}

/** The grid places of each shown field, in drawing order. */
function placesOfFields(level: Level, layers: readonly string[], seeds = SEEDS, noise?: string): readonly (readonly number[])[] {
  return fieldPictures(level, layers, seeds, noise).flat().map((picture) => picture.map((element) => Number(element.place?.split(':')[1])));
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
    for (const field of placesOfFields(2, [COUNT_LAYER], 40)) {
      assert.deepEqual(field, DICE[field.length]);
      seen |= 1 << field.length;
    }
    assert.ok(seen > 1 << 6, 'counts above 6 drawn');
  });
});

describe('random count places', () => {
  it('scatters the count over the grid instead of the layer placement, when the noise is drawn', () => {
    const fields = placesOfFields(2, [COUNT_LAYER], SEEDS, 'countPlaces');
    assert.ok(fields.length > 0);
    for (const field of fields) assert.ok(SCATTERS.some((order) => field.every((place, index) => place === order[index])), field.join(' '));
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

/** Field pictures of nesting blueprints drawn on `level`, with the noise forced to `noise` where given. */
function nestingPictures(level: Level, seeds: number, noise?: string | null): readonly Picture[] {
  return Array.from({ length: seeds }, (_unused, seed) => drawBlueprint({ level, seed }, randomFrom(seed)))
    .filter((blueprint) => blueprint.arrangement === 'nesting')
    .flatMap((drawn) => {
      const blueprint = noise === undefined ? drawn : { ...drawn, noise };
      const features = drawFeatures(randomFrom(blueprint.seed), blueprint);
      if (features === undefined) return [];
      const scene = drawScene(randomFrom(blueprint.seed), blueprint, withSolutionOnly(blueprint, features, null));
      return scene.fields.flat().filter((picture) => picture !== null);
    });
}

describe('nesting', () => {
  it('draws the outer figure single, in the middle, white, at size grade 4', () => {
    const pictures = [...nestingPictures(6, 150), ...nestingPictures(9, 150, 'size')];
    assert.ok(pictures.length > 20);
    for (const picture of pictures) {
      const outer = picture.filter((element) => element.region === 'outer');
      assert.equal(outer.length, 1, JSON.stringify(outer));
      const [shape] = outer;
      assert.deepEqual(shape?.center, [50, 50]);
      if (shape?.strokes !== undefined) continue;
      assert.equal(shape?.fill, 'white');
      assert.equal(shape?.size, 4);
      assert.ok(outerShapeAllowed(shape?.type ?? ''), shape?.type);
    }
  });

  it('draws an inner count as shapes on the 2×2 grid of the inner box', () => {
    let seen = 0;
    for (const picture of [...nestingPictures(6, 300), ...nestingPictures(9, 300)]) {
      const counted = picture.filter((element) => element.region === 'inner' && element.place !== null);
      for (const element of counted) {
        seen++;
        assert.match(element.place ?? '', /^grid2x2:[0-3]$/);
        assert.ok(element.radius >= 8, `${element.radius} px`);
      }
    }
    assert.ok(seen > 0);
  });

  it('gives the inner figure a box of 0.6 of the outer radius', () => {
    const innerBox = 2 * 0.6 * radiusOf(4, 90);
    let seen = 0;
    for (const picture of nestingPictures(6, 150)) {
      const outer = picture.find((element) => element.region === 'outer');
      const inner = picture.filter((element) => element.region === 'inner');
      if (outer?.strokes !== undefined || inner.length !== 1 || inner[0]?.place !== null) continue;
      seen++;
      assert.equal(inner[0]?.radius, radiusOf(inner[0]?.size ?? 0, innerBox));
    }
    assert.ok(seen > 0);
  });
});

describe('constant line style', () => {
  it('draws every shape in the style of the blueprint, dots stay solid', () => {
    const pins = parsePins({ layers: [COUNT_LAYER, 'distributeThree/row@fill'], lineStyle: 'dotted' });
    const blueprint = drawBlueprint({ level: 4, seed: 3, pins }, randomFrom(3));
    const features = drawFeatures(randomFrom(3), blueprint);
    assert.ok(features);
    const elements = drawScene(randomFrom(3), blueprint, withSolutionOnly(blueprint, features, null)).fields.flat().flatMap((picture) => picture ?? []);
    assert.ok(elements.length > 0);
    for (const element of elements) assert.equal(element.lineStyle, element.type === 'dot' ? 'solid' : 'dotted');
  });
});

describe('line style filter', () => {
  it('draws the constant style only where every element of the puzzle has room for it', () => {
    let styled = 0;
    for (const level of [3, 5, 7, 9] as const) {
      for (let seed = 0; seed < 60; seed++) {
        const blueprint = drawBlueprint({ level, seed }, randomFrom(seed));
        if (blueprint.layers.some((layer) => layer.carrier === 'lineStyle')) continue;
        const features = drawFeatures(randomFrom(seed), blueprint);
        if (features === undefined) continue;
        const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
        if (blueprint.lineStyle !== 'solid') styled++;
        for (const element of scene.fields.flat().flatMap((picture) => picture ?? [])) {
          // Solid shapes below 8 px are the size grades' problem (A-03), not the line style's.
          if (element.type === 'dot' || element.strokes !== undefined || element.lineStyle === 'solid') continue;
          const room = minimumRadius({ type: 'circle', lineStyle: element.lineStyle, strokeWidth: element.strokeWidth });
          assert.ok(element.radius >= room, `level ${level} seed ${seed}: ${element.lineStyle} ${element.strokeWidth} at ${element.radius} px`);
        }
      }
    }
    assert.ok(styled > 0);
  });

  it('draws line style noise as one style per field, shared by its shapes', () => {
    let seen = 0;
    for (let seed = 0; seed < 300; seed++) {
      const blueprint = drawBlueprint({ level: 9, seed }, randomFrom(seed));
      if (blueprint.noise !== 'lineStyle') continue;
      const features = drawFeatures(randomFrom(seed), blueprint);
      if (features === undefined) continue;
      for (const picture of drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null)).fields.flat()) {
        const styles = new Set((picture ?? []).filter((element) => element.type !== 'dot').map((element) => element.lineStyle));
        assert.ok(styles.size <= 1, [...styles].join(', '));
        for (const style of styles) assert.ok(blueprint.fittingLineStyles.includes(style), style);
        seen++;
      }
    }
    assert.ok(seen > 0);
  });

  it('keeps counted carriers solid', () => {
    for (const blueprint of Array.from({ length: 300 }, (_unused, seed) => drawBlueprint({ level: 7, seed }, randomFrom(seed)))) {
      if (blueprint.layers.some((layer) => ['corners', 'spiral'].includes(layer.carrier))) assert.equal(blueprint.lineStyle, 'solid');
    }
  });
});

describe('regions', () => {
  function separateElements(regions: string): readonly Element[] {
    const pins = parsePins({ layers: [COUNT_LAYER, 'distributeThree/row@fill'], regions });
    const blueprint = drawBlueprint({ level: 4, seed: 2, pins }, randomFrom(2));
    const features = drawFeatures(randomFrom(2), blueprint);
    assert.ok(features);
    return drawScene(randomFrom(2), blueprint, withSolutionOnly(blueprint, features, null)).fields.flat().flatMap((picture) => picture ?? []);
  }

  it('puts the start region left and the end region right when the regions run left to right', () => {
    const elements = separateElements('leftToRight');
    assert.deepEqual([...new Set(elements.map((element) => element.region))].sort(), ['end', 'start']);
    for (const element of elements) assert.ok(element.region === 'start' ? element.center[0] < 50 : element.center[0] > 50, JSON.stringify(element.center));
  });

  it('puts the start region on top when the regions run top to bottom', () => {
    for (const element of separateElements('topToBottom')) assert.ok(element.region === 'start' ? element.center[1] < 50 : element.center[1] > 50, JSON.stringify(element.center));
  });
});

describe('separations', () => {
  /** The scene of the first seed whose values can be drawn for the pinned layers. */
  function sceneOf(level: Level, layers: readonly string[]): Scene {
    for (let seed = 0; ; seed++) {
      const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers }) }, randomFrom(seed));
      const features = drawFeatures(randomFrom(seed), blueprint);
      if (features !== undefined) return drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
    }
  }

  it('draws no separation where no rule needs one: the field frame is enough', () => {
    assert.deepEqual(sceneOf(2, [COUNT_LAYER]).separations, []);
  });

  it('draws the dividing line of side as sign across its region', () => {
    const scene = sceneOf(8, ['sideSum/row@sides']);
    const lines = scene.separations.filter((separation) => separation.kind === 'line');
    assert.equal(lines.length, 1);
    const sides = scene.fields.flat().flatMap((picture) => picture ?? []).find((element) => element.place?.startsWith('halves6'));
    assert.equal(lines[0]?.region, sides?.region);
  });

  it('shows the places of a set operation that fills empty places', () => {
    const scene = sceneOf(7, ['setOperation(op=nor)/row@places:corners4']);
    const places = scene.separations.filter((separation) => separation.kind === 'places');
    assert.equal(places.length, 1);
    assert.equal(places[0]?.kind === 'places' ? places[0].centers.length : 0, 4);
  });

  it('shows no places for a set operation on the elements alone', () => {
    assert.deepEqual(sceneOf(5, ['setOperation(op=or)/row@places:corners4']).separations.filter((separation) => separation.kind === 'places'), []);
  });
});
