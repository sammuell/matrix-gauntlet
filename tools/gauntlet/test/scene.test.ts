import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { drawFeatures, withSolutionOnly } from '../src/generator/draft.ts';
import { parsePins, type RawPins } from '../src/generator/pins.ts';
import { randomFrom } from '../src/generator/random.ts';
import { asDot, drawScene, drawSolvedScene } from '../src/generator/scene.ts';
import { toPlaces } from '../src/bits.ts';
import { strokeElements } from '../src/generator/strokeElements.ts';
import { layoutOf, STROKE_LAYOUT_NAMES, type StrokeLayoutName } from '../src/layouts.ts';
import { legibleBaseGrade } from '../src/generator/room.ts';
import { radiusOf } from '../src/generator/fieldGeometry.ts';
import { generate } from '../src/generator/generate.ts';
import { needsVisiblePlaces } from '../src/generator/constraints.ts';
import { parseRuleId } from '../src/rules/id.ts';
import type { Level } from '../src/level.ts';
import type { Element, Picture, Scene } from '../src/scene.ts';
import type { Arrangement } from '../src/generator/structures.ts';
import { SCATTERS } from '../src/countPlaces.ts';
import { innerFitsSpiralHole, MIN_RADIUS, minimumRadius, outerShapeAllowed, spiralGap, spiralHoleRadius, SPIRAL_MAX_EXTENT } from '../src/legibility.ts';
import { spiralGapOf } from '../src/render/shapes.ts';

const NARROW_GAP = spiralGap([]);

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

/** A set operation pinned on places, moved to a stroke layout: the values and the scene of one seed. */
function strokeScene(layout: StrokeLayoutName, seed: number): { readonly values: readonly (readonly number[])[]; readonly scene: Scene; readonly solved: Picture[][] } {
  const layer = 'setOperation(op=xor)/row@places:halves6';
  const drawn = drawBlueprint({ level: 6, seed, pins: parsePins({ layers: [layer] }) }, randomFrom(seed));
  const [pinned] = drawn.layers;
  assert.ok(pinned);
  const blueprint = { ...drawn, arrangement: 'single' as const, noise: null, hidden: null, layers: [{ ...pinned, layout }] };
  const features = drawFeatures(randomFrom(seed), blueprint);
  assert.ok(features, `values for seed ${seed}`);
  const puzzle = withSolutionOnly(blueprint, features, null);
  const { scene, solvedFields } = drawSolvedScene(randomFrom(seed), blueprint, puzzle);
  const [feature] = puzzle.features;
  assert.ok(feature);
  return { values: feature.values, scene, solved: solvedFields.map((row) => [...row]) };
}

describe('stroke figures in the scene', () => {
  const strokesIn = (picture: Picture): readonly Element[] => picture.filter((element) => element.type === 'stroke');
  const placesOfStrokes = (picture: Picture): readonly number[] => strokesIn(picture).map((element) => Number(element.place?.split(':')[1]));

  for (const layout of STROKE_LAYOUT_NAMES) {
    it(`draws one stroke per set place on ${layout}, at the same ends everywhere`, () => {
      const endsByPlace = new Map<string, string>();
      for (let seed = 0; seed < SEEDS; seed++) {
        const { values, scene, solved } = strokeScene(layout, seed);
        for (const [row, pictures] of solved.entries()) {
          for (const [column, picture] of pictures.entries()) assert.deepEqual(placesOfStrokes(picture), toPlaces(values[row]?.[column] ?? 0));
        }
        for (const element of [...solved.flat(), ...scene.options].flatMap(strokesIn)) {
          const ends = JSON.stringify(element.ends);
          const key = element.place ?? '';
          assert.equal(endsByPlace.get(key) ?? ends, ends, key);
          endsByPlace.set(key, ends);
        }
        assert.deepEqual(scene.separations, []);
      }
      assert.equal(endsByPlace.size, layoutOf(layout).size);
    });
  }

  it('shows the center dot of rays in every field, and no dot on the other layouts', () => {
    for (const layout of STROKE_LAYOUT_NAMES) {
      for (let seed = 0; seed < SEEDS; seed++) {
        for (const picture of strokeScene(layout, seed).solved.flat()) {
          const dots = picture.filter((element) => element.type === 'dot');
          assert.equal(dots.length, layout === 'rays' ? 1 : 0);
          for (const dot of dots) assert.deepEqual(dot.center, [50, 50]);
        }
      }
    }
  });

  it('shows only the center dot of an empty ray figure', () => {
    const box = { x: 5, y: 5, width: 90, height: 90 };
    assert.deepEqual(strokeElements({ region: 'whole', box }, layoutOf('rays'), []).map((element) => element.type), ['dot']);
    assert.deepEqual(strokeElements({ region: 'whole', box }, layoutOf('squareBlock'), []), []);
  });
});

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

  it('scatters a count drawn as dots too: random places are an arrangement, not a feature of the dot', () => {
    const fields = fieldPictures(4, [COUNT_LAYER, 'distributeThree/row@fill'], SEEDS, 'countPlaces').flat()
      .map((picture) => picture.filter((element) => element.type === 'dot').map((element) => Number(element.place?.split(':')[1])))
      .filter((field) => field.length > 0);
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

/** Field pictures of blueprints of `arrangement` drawn on `level`, with the noise forced to `noise` where given. */
function arrangementPictures(arrangement: Arrangement, level: Level, seeds: number, noise?: string | null): readonly Picture[] {
  return Array.from({ length: seeds }, (_unused, seed) => drawBlueprint({ level, seed }, randomFrom(seed)))
    .filter((blueprint) => blueprint.arrangement === arrangement)
    .flatMap((drawn) => {
      const blueprint = noise === undefined ? drawn : { ...drawn, noise };
      const features = drawFeatures(randomFrom(blueprint.seed), blueprint);
      if (features === undefined) return [];
      const scene = drawScene(randomFrom(blueprint.seed), blueprint, withSolutionOnly(blueprint, features, null));
      return scene.fields.flat().filter((picture) => picture !== null);
    });
}

/** Overlay blueprints drawn on `level`, each with the pictures of its shown fields and options. */
function overlayScenes(level: Level, seeds: number): readonly { readonly layers: number; readonly pictures: readonly Picture[] }[] {
  return Array.from({ length: seeds }, (_unused, seed) => drawBlueprint({ level, seed }, randomFrom(seed)))
    .filter((blueprint) => blueprint.arrangement === 'overlay')
    .flatMap((blueprint) => {
      const features = drawFeatures(randomFrom(blueprint.seed), blueprint);
      if (features === undefined) return [];
      const scene = drawScene(randomFrom(blueprint.seed), blueprint, withSolutionOnly(blueprint, features, null));
      return [{ layers: blueprint.layers.length, pictures: [...scene.fields.flat().filter((picture) => picture !== null), ...scene.options] }];
    });
}

describe('overlay', () => {
  const scenes = [...overlayScenes(7, 200), ...overlayScenes(10, 200)];

  it('draws outlines without fill, since a filled or white shape would hide what lies under it on the same place', () => {
    for (const { pictures } of scenes) assert.deepEqual([...new Set(pictures.flat().map((element) => element.fill))], ['none']);
  });

  it('gives each overlaid layer its own pair of shape and size, so every element belongs to one layer', () => {
    assert.ok(scenes.length > 10);
    assert.ok(scenes.some(({ layers }) => layers === 3));
    for (const { layers, pictures } of scenes) {
      const looks = new Set(pictures.flat().map((element) => `${element.type} ${element.size}`));
      assert.equal(looks.size, layers, [...looks].join(', '));
    }
  });
});

describe('nesting', () => {
  it('never turns the outer figure: rotation noise turns only the inner figure', () => {
    const outer = ['rotationPerField', 'rotationPerShape'].flatMap((noise) => arrangementPictures('nesting', 6, 150, noise)).flat().filter((element) => element.region === 'outer');
    assert.ok(outer.length > 0);
    for (const element of outer) assert.equal(element.rotation, 0, element.type);
  });

  it('draws the outer figure single, in the middle, white, at size grade 4', () => {
    const pictures = [...arrangementPictures('nesting', 6, 150), ...arrangementPictures('nesting', 9, 150, 'size')];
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
    for (const picture of [...arrangementPictures('nesting', 6, 300), ...arrangementPictures('nesting', 9, 300)]) {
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
    for (const picture of arrangementPictures('nesting', 6, 150)) {
      const outer = picture.find((element) => element.region === 'outer');
      const inner = picture.filter((element) => element.region === 'inner');
      // A spiral fills its box whatever the grade (from the outer end), and its hole is no 0.6 share.
      if (outer?.strokes !== undefined || inner.length !== 1 || inner[0]?.place !== null || inner[0]?.strokes !== undefined) continue;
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
          // Solid shapes below 7 px are the size grades' problem, not the line style's.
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
    for (let seed = 0; seed < 500; seed++) {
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

function onSegment(point: string, from: readonly [number, number], to: readonly [number, number]): boolean {
  const [x, y] = point.split(',').map(Number) as [number, number];
  const within = (value: number, a: number, b: number): boolean => value >= Math.min(a, b) && value <= Math.max(a, b);
  return (from[0] === to[0] ? x === from[0] : y === from[1]) && within(x, from[0], to[0]) && within(y, from[1], to[1]);
}

describe('separations', () => {
  /** The scene of the first seed whose values can be drawn for the pinned layers. */
  function sceneOf(level: Level, layers: readonly string[], pins: Omit<RawPins, 'layers'> = {}): Scene {
    for (let seed = 0; ; seed++) {
      const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers, ...pins }) }, randomFrom(seed));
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
    const sides = scene.fields.flat().flatMap((picture) => picture ?? []).find((element) => element.place !== null);
    assert.equal(lines[0]?.region, sides?.region);
  });

  it('shows the places of a filling set operation as faint dots, one on every place', () => {
    const scene = sceneOf(7, ['setOperation(op=nor)/row@places:corners4'], { separation: 'faintDots' });
    assert.deepEqual(scene.separations.map((separation) => separation.kind), ['faintDots']);
    const [dots] = scene.separations;
    assert.equal(dots?.kind === 'faintDots' ? dots.centers.length : 0, 4);
  });

  /** A scene of levels VII–IX whose places of `layout` are shown by guide lines; their regions are not pinned. */
  function guidedScene(layout: string): Scene {
    for (let seed = 0; seed < 400; seed++) {
      for (const level of [7, 8, 9] as const) {
        const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers: [], separation: 'guideLines' }) }, randomFrom(seed));
        if (!blueprint.layers.some((layer) => layer.layout === layout && needsVisiblePlaces(parseRuleId(layer.rule)))) continue;
        const features = drawFeatures(randomFrom(seed), blueprint);
        if (features !== undefined) return drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
      }
    }
    throw new Error(`no puzzle shows the places of ${layout}`);
  }

  for (const [layout, count] of [['corners4', 4], ['grid3x3', 6], ['ring8', 6], ['edges4', 2]] as const) {
    it(`shows the places of ${layout} as ${count} guide lines through their centers, from the first place to the last`, () => {
      const scene = guidedScene(layout);
      const guides = scene.separations.find((separation) => separation.kind === 'guideLines' && separation.layout === layout);
      assert.ok(guides?.kind === 'guideLines');
      assert.equal(guides.lines.length, count);
      const elements = scene.fields.flat().flatMap((picture) => picture ?? []).filter((element) => element.region === guides.region && element.place?.startsWith(`${layout}:`));
      const places = new Set(elements.map((element) => element.center.join()));
      for (const [from, to] of guides.lines) {
        assert.ok((from[0] === to[0]) !== (from[1] === to[1]), `horizontal or vertical, not a point: ${from} ${to}`);
        assert.ok(places.size > 0);
      }
      const ends = guides.lines.flatMap(([from, to]) => [from.join(), to.join()]);
      for (const place of places) assert.ok(guides.lines.some(([from, to]) => onSegment(place, from, to)), `place ${place} on a guide line; ends ${ends.join(' ')}`);
    });
  }

  /** A scene of levels VIII–X with side as sign on `division`; a diagonal finds room in the whole field only. */
  function dividedScene(division: string): Scene {
    for (let seed = 0; seed < 400; seed++) {
      for (const level of [8, 9, 10] as const) {
        const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers: [], division }) }, randomFrom(seed));
        if (!blueprint.layers.some((layer) => layer.carrier === 'sides')) continue;
        const features = drawFeatures(randomFrom(seed), blueprint);
        if (features !== undefined) return drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
      }
    }
    throw new Error(`no puzzle divides its places ${division}`);
  }

  it('runs a diagonal dividing line from corner to corner of its region', () => {
    const line = dividedScene('diagonal').separations.find((separation) => separation.kind === 'line');
    assert.deepEqual([line?.region, line?.from, line?.to], ['whole', [5, 5], [95, 95]]);
  });

  for (const division of ['horizontal', 'vertical', 'diagonal', 'antiDiagonal'] as const) {
    it(`puts the elements of side as sign on both sides of a ${division} dividing line`, () => {
      const scene = dividedScene(division);
      const line = scene.separations.find((separation) => separation.kind === 'line');
      assert.ok(line?.kind === 'line');
      const [[x1, y1], [x2, y2]] = [line.from, line.to];
      const sideOf = ([x, y]: readonly [number, number]): number => Math.sign((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1));
      const elements = scene.fields.flat().flatMap((picture) => picture ?? []).filter((element) => element.region === line.region && element.place !== null);
      assert.ok(elements.length > 0);
      for (const element of elements) assert.notEqual(sideOf(element.center), 0, `${element.place} on the line`);
      const direction = { horizontal: y1 === y2, vertical: x1 === x2, diagonal: (x2 - x1) * (y2 - y1) > 0, antiDiagonal: (x2 - x1) * (y2 - y1) < 0 }[division];
      assert.ok(direction, `${line.from} ${line.to}`);
    });
  }

  it('shows no places for a set operation on the elements alone', () => {
    assert.deepEqual(sceneOf(5, ['setOperation(op=or)/row@places:corners4']).separations, []);
  });
});

describe('spiral from the outer end', () => {
  function spiralScenes(layers: readonly string[], level: Level, count: number): readonly { readonly scene: Scene }[] {
    const scenes: { scene: Scene }[] = [];
    for (let seed = 0; scenes.length < count && seed < 400; seed++) {
      const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers }) }, randomFrom(seed));
      const features = drawFeatures(randomFrom(seed), blueprint);
      if (features !== undefined) scenes.push({ scene: drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null)) });
    }
    return scenes;
  }

  const spiralsOf = (scene: Scene): readonly Element[] => [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()].filter((element) => element.strokes !== undefined);

  it('draws the spiral at the full size of its region in every field, whatever the strokes', () => {
    const scenes = spiralScenes(['progression(start=free,step=1)/row@spiral'], 6, 10);
    assert.ok(scenes.length > 0);
    for (const { scene } of scenes) {
      for (const spiral of spiralsOf(scene)) {
        const full = spiral.region === 'whole' ? SPIRAL_MAX_EXTENT / 2 : undefined;
        if (full !== undefined) assert.equal(spiral.radius, full, `${spiral.strokes} strokes`);
      }
      const radii = new Set(spiralsOf(scene).map((spiral) => `${spiral.region} ${spiral.radius}`));
      assert.equal(radii.size, new Set(spiralsOf(scene).map((spiral) => spiral.region)).size, [...radii].join(', '));
    }
  });

  it('fits an inner figure into the hole the most strokes leave', () => {
    let seen = 0;
    for (let seed = 0; seed < 300; seed++) {
      const blueprint = drawBlueprint({ level: 6, seed }, randomFrom(seed));
      if (blueprint.arrangement !== 'nesting' || blueprint.layers[0]?.carrier !== 'spiral') continue;
      const features = drawFeatures(randomFrom(seed), blueprint);
      if (features === undefined) continue;
      const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
      const most = Math.max(...spiralsOf(scene).map((spiral) => spiral.strokes ?? 0));
      for (const picture of [...scene.fields.flat(), ...scene.options]) {
        const outer = (picture ?? []).find((element) => element.region === 'outer');
        if (outer === undefined) continue;
        const hole = spiralHoleRadius(outer.type, outer.radius, most, spiralGapOf(spiralsOf(scene)));
        for (const inner of (picture ?? []).filter((element) => element.region === 'inner')) {
          assert.ok(innerFitsSpiralHole(inner.radius, hole), `seed ${seed}: inner ${inner.radius} in hole ${hole}`);
          seen++;
        }
      }
    }
    assert.ok(seen > 0);
  });
});

describe('size grades by room', () => {
  it('gives every shape at least 7 px in every region, raising the base grade or avoiding the layout', () => {
    let seen = 0;
    for (const level of [3, 5, 8, 10] as const) {
      for (let seed = 0; seed < 40; seed++) {
        const blueprint = drawBlueprint({ level, seed }, randomFrom(seed));
        const features = drawFeatures(randomFrom(seed), blueprint);
        if (features === undefined) continue;
        const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
        // The fields only: withSolutionOnly leaves the noise of the options undrawn.
        for (const element of scene.fields.flat().flatMap((picture) => picture ?? [])) {
          if (element.type === 'dot') continue;
          seen++;
          assert.ok(element.radius >= MIN_RADIUS, `level ${level} seed ${seed}: ${element.type} in ${element.region} at ${element.place}, ${element.radius} px`);
        }
      }
    }
    assert.ok(seen > 0);
  });

  it('raises the base grade of a figure whose grade 3 would fall below 7 px', () => {
    // An inner figure on the 3×3 places of the ring: 16.2 px places, 5.6 px at grade 3 and 7.3 px at grade 4.
    const room = { arrangement: 'nesting', layers: [{ carrier: 'type', layout: null }, { carrier: 'places', layout: 'ring8' }], noise: null, division: null, regions: null, spiralGap: NARROW_GAP } as const;
    assert.equal(legibleBaseGrade(room, 1), 4);
  });

  it('raises the base grade for the largest minimum the figure may need: sectors need 20 px', () => {
    // A band's single place is 45 px: grade 3 is 15.5 px, grade 4 is 20.3 px.
    for (const rule of ['distributeThree/row@sectors', 'constant/row@corners', 'distributeThree/row@strokeWidth']) {
      const pins = parsePins({ layers: [rule, 'distributeThree/row@fill'] });
      const blueprint = drawBlueprint({ level: 5, seed: 1, pins }, randomFrom(1));
      assert.equal(blueprint.layers[0]?.baseGrade, 4, rule);
    }
  });

  it('spreads the places of a band over its long side', () => {
    const room = (regions: 'topToBottom' | 'leftToRight') => ({ arrangement: 'separate', layers: [{ carrier: 'places', layout: 'halves6' }, { carrier: 'fill', layout: null }], noise: null, division: null, regions, spiralGap: NARROW_GAP }) as const;
    // halves6 is 3 places across and 2 down: 22.5 px places in a wide band, 15 px in a tall one.
    assert.equal(legibleBaseGrade(room('topToBottom'), 0), 3);
    assert.equal(legibleBaseGrade(room('leftToRight'), 0), null);
  });
});

describe('side as sign', () => {
  const SIDES_LAYER = 'sideSum/row@sides';

  it('lets a field hold up to 4 elements on a side', () => {
    const blueprint = drawBlueprint({ level: 8, seed: 0, pins: parsePins({ layers: [SIDES_LAYER] }) }, randomFrom(0));
    const features = drawFeatures(randomFrom(0), blueprint);
    assert.deepEqual(features?.[0]?.kind, { type: 'sides', capacity: 4 });
  });

  const separateWith = (division: string, seed: number): ReturnType<typeof drawBlueprint> =>
    drawBlueprint({ level: 8, seed, pins: parsePins({ layers: [SIDES_LAYER, 'distributeThree/row@fill'], division }) }, randomFrom(seed));

  it('runs the regions along the dividing line, where its places have room: top to bottom for a horizontal one', () => {
    for (let seed = 0; seed < 10; seed++) assert.equal(separateWith('horizontal', seed).regions, 'topToBottom');
  });

  it('runs the regions left to right for a vertical dividing line', () => {
    for (let seed = 0; seed < 10; seed++) assert.equal(separateWith('vertical', seed).regions, 'leftToRight');
  });

  it('refuses a diagonal division beside another layer: its places would fall below 7 px', () => {
    assert.throws(() => separateWith('diagonal', 0), /--division diagonal: a diagonal division needs the whole field/);
  });

  it('fills one side of a field from its first place: the plus side from place 0, the minus side from place 4', () => {
    let seen = 0;
    for (let seed = 0; seed < 20; seed++) {
      const blueprint = drawBlueprint({ level: 8, seed, pins: parsePins({ layers: [SIDES_LAYER] }) }, randomFrom(seed));
      const features = drawFeatures(randomFrom(seed), blueprint);
      if (features === undefined) continue;
      for (const picture of drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null)).fields.flat()) {
        const indexes = (picture ?? []).filter((element) => element.place?.includes('8:')).map((element) => Number(element.place?.split(':')[1]));
        if (indexes.length === 0) continue;
        seen++;
        const first = (indexes[0] ?? 0) < 4 ? 0 : 4;
        assert.deepEqual(indexes, indexes.map((_index, position) => first + position));
      }
    }
    assert.ok(seen > 0);
  });
});

describe('scene of a sectors layer', () => {
  it('keeps sectors 0 on a divided figure with no piece filled, so it still shows its dividing lines', () => {
    const pins = parsePins({ layers: ['progression(start=free,step=1)/row@sectors'] });
    let empty = 0;
    for (let seed = 0; seed < 40; seed++) {
      const blueprint = drawBlueprint({ level: 5, seed, pins }, randomFrom(seed));
      const features = drawFeatures(randomFrom(seed), blueprint);
      if (features === undefined) continue;
      const elements = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null)).fields.flat().flatMap((picture) => picture ?? []);
      const divided = new Set(elements.filter((element) => element.sectors !== undefined).map((element) => element.region));
      for (const element of elements.filter((candidate) => divided.has(candidate.region))) {
        assert.ok(element.sectors !== undefined, JSON.stringify(element));
        if (element.sectors === 0) empty++;
      }
    }
    assert.ok(empty > 0);
  });
});

describe('halo', () => {
  const scenePictures = (level: Level, seed: number): Picture[] => {
    const { scene } = generate({ level, seed, history: null, avoid: {} });
    return [...scene.fields.flat(), ...scene.options].filter((picture) => picture !== null);
  };
  const halos = (pictures: readonly Picture[], region: string): (boolean | undefined)[] =>
    [...new Set(pictures.flat().filter((element) => element.region === region).map((element) => element.halo))];

  it('halos the inner figure on a sector-filled outer figure, never the outer figure (IX/17)', () => {
    const pictures = scenePictures(9, 17);
    assert.deepEqual(halos(pictures, 'inner'), [true]);
    assert.deepEqual(halos(pictures, 'outer'), [undefined]);
  });

  it('halos every later layer drawn on a filled figure, a whole-field spiral included (X/43; seeds move as the pools grow)', () => {
    const pictures = scenePictures(10, 43);
    assert.deepEqual(halos(pictures, 'inner'), [true]);
    assert.deepEqual(halos(pictures, 'whole'), [true]);
    assert.deepEqual(halos(pictures, 'outer'), [undefined]);
  });

  it('keeps the halo of a dot, since a dot on a filled area still merges into it without one (IX/15)', () => {
    const figure = { region: 'whole', type: 'square', size: 3, fill: 'black', halo: true, dots: true } as unknown as Parameters<typeof asDot>[0];
    assert.equal(asDot(figure).halo, true);
  });

  it('halos nothing in a plain nesting, in separate regions or in a single layer', () => {
    for (const [level, seed] of [[6, 5], [4, 1], [1, 1]] as const) {
      assert.ok(scenePictures(level, seed).flat().every((element) => element.halo === undefined), `level ${level}, seed ${seed}`);
    }
    for (const elements of sceneElements(4, ['progression(start=free,step=1)/row@count', 'distributeThree/row@fill'], 3)) {
      assert.ok(elements.every((element) => element.halo === undefined));
    }
  });
});

describe('small arrow and dart in black', () => {
  /** The elements of every field and option of scenes with the base figure pinned to `shape`. */
  function pinnedShapeElements(shape: string, layers: readonly string[]): readonly Element[] {
    const pins = parsePins({ layers });
    return Array.from({ length: SEEDS }, (_unused, seed) => {
      const blueprint = { ...drawBlueprint({ level: 4, seed, pins }, randomFrom(seed)), shape };
      const features = drawFeatures(randomFrom(seed), blueprint);
      assert.ok(features, `values for seed ${seed}`);
      const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
      return [...scene.fields.flat(), ...scene.options].flatMap((picture) => picture ?? []);
    }).flat();
  }

  it('fills an arrow or a dart black where white or gray would fall below its fill limit', () => {
    for (const shape of ['arrow', 'dart']) {
      const small = pinnedShapeElements(shape, [COUNT_LAYER]).filter((element) => element.type === shape && element.radius < minimumRadius(element));
      const rescued = pinnedShapeElements(shape, [COUNT_LAYER]).filter((element) => element.type === shape && element.fill === 'black' && element.radius < minimumRadius({ ...element, fill: 'white' }));
      assert.deepEqual(small, [], `${shape}: no element below its minimum`);
      assert.ok(rescued.length > 0, `${shape}: some small element drawn black`);
    }
  });

  it('leaves the fill to a fill rule, which needs every fill it draws', () => {
    const fills = new Set(pinnedShapeElements('arrow', [COUNT_LAYER, 'distributeThree/row@fill']).filter((element) => element.type === 'arrow').map((element) => element.fill));
    assert.ok(fills.size > 1, `fills ${[...fills].join(', ')}`);
  });
});

describe('a spiral whose outer end changes', () => {
  const RULE = 'progression(across=1,down=1)/matrix@spiral:outer';
  const innermostOf = (spiral: Element): number => (spiral.outerStroke ?? 1) - 1 + (spiral.strokes ?? 0);

  function drawnOf(seed: number, pin = RULE) {
    const blueprint = drawBlueprint({ level: 2, seed, pins: parsePins({ layers: [pin] }) }, randomFrom(seed));
    const features = drawFeatures(randomFrom(seed), blueprint);
    assert.ok(features, `values for seed ${seed}`);
    const puzzle = withSolutionOnly(blueprint, features, null);
    const scene = drawScene(randomFrom(seed), blueprint, puzzle);
    const spirals = [...scene.fields.flat(), ...scene.options].flatMap((picture) => picture ?? []);
    return { scene, spirals, feature: features[0]! };
  }

  it('keeps the inner end at the same stroke in every field and option', () => {
    for (let seed = 0; seed < SEEDS; seed++) assert.equal(new Set(drawnOf(seed).spirals.map(innermostOf)).size, 1, `seed ${seed}`);
  });

  it('shows the first stroke of the full spiral in some field or option', () => {
    for (let seed = 0; seed < SEEDS; seed++) assert.ok(drawnOf(seed).spirals.some((spiral) => spiral.outerStroke === undefined), `seed ${seed}`);
  });

  it('shows the strokes from the value of a field to the fixed inner end', () => {
    for (let seed = 0; seed < SEEDS; seed++) {
      const { scene, feature } = drawnOf(seed);
      assert.ok(feature.kind.type === 'ordinal');
      const most = feature.kind.max;
      assert.equal(scene.fields[0]?.[0]?.[0]?.strokes, most - feature.values[0][0] + 1, `seed ${seed}`);
    }
  });

  it('leaves a spiral of the inner end starting at stroke 1', () => {
    for (const spiral of drawnOf(1, 'progression(across=1,down=1)/matrix@spiral').spirals) assert.equal(spiral.outerStroke, undefined);
  });

  it('fits an inner figure into the hole of the innermost stroke shown anywhere', () => {
    let seen = 0;
    for (let seed = 0; seed < 120; seed++) {
      const drawn = drawBlueprint({ level: 6, seed }, randomFrom(seed));
      if (drawn.arrangement !== 'nesting' || drawn.layers[0]?.carrier !== 'spiral') continue;
      const blueprint = { ...drawn, layers: drawn.layers.map((layer, index) => (index === 0 ? { ...layer, end: 'outer' as const } : layer)) };
      const features = drawFeatures(randomFrom(seed), blueprint);
      if (features === undefined) continue;
      const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
      const pictures = [...scene.fields.flat(), ...scene.options];
      const spirals = pictures.flatMap((picture) => picture ?? []).filter((element) => element.strokes !== undefined);
      const most = Math.max(...spirals.map(innermostOf));
      for (const picture of pictures) {
        const outer = (picture ?? []).find((element) => element.region === 'outer');
        if (outer === undefined) continue;
        const hole = spiralHoleRadius(outer.type, outer.radius, most, spiralGapOf(spirals));
        for (const inner of (picture ?? []).filter((element) => element.region === 'inner')) {
          assert.ok(innerFitsSpiralHole(inner.radius, hole), `seed ${seed}: inner ${inner.radius} in hole ${hole}`);
          seen++;
        }
      }
    }
    assert.ok(seen > 0);
  });
});

describe('a two-ended spiral', () => {
  const PINS = ['progression(across=1,down=1)/matrix@spiral:inner', 'progression(start=free,step=1)/row@spiral:outer'];

  function drawnOf(seed: number) {
    const blueprint = drawBlueprint({ level: 4, seed, pins: parsePins({ layers: PINS }) }, randomFrom(seed));
    const features = drawFeatures(randomFrom(seed), blueprint);
    assert.ok(features, `values for seed ${seed}`);
    return drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
  }

  it('draws one spiral per picture, from its outer to its inner end', () => {
    for (let seed = 0; seed < SEEDS; seed++) {
      const scene = drawnOf(seed);
      const pictures = [...scene.fields.flat(), ...scene.options].filter((picture) => picture !== null);
      for (const picture of pictures) {
        assert.equal(picture.length, 1, `seed ${seed}`);
        assert.ok((picture[0]?.strokes ?? 0) >= 1, `seed ${seed}`);
      }
      const spirals = pictures.flatMap((picture) => picture);
      assert.equal(new Set(spirals.map((spiral) => `${spiral.type} ${spiral.radius} ${spiral.center.join()}`)).size, 1, `seed ${seed}: one spiral`);
      assert.ok(spirals.some((spiral) => spiral.outerStroke === undefined), `seed ${seed}: as large as it can be`);
    }
  });
});
