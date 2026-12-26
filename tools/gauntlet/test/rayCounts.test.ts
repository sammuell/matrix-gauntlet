import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawBlueprint, type Blueprint } from '../src/generator/blueprint.ts';
import { carrierNamed } from '../src/generator/carriers.ts';
import { explanationOf } from '../src/explanation/explanation.ts';
import { generate, GenerateFailure, type Generated } from '../src/generator/generate.ts';
import { solutionBlock } from '../src/generator/solution.ts';
import { levelOfPins, parsePins, type RawPins } from '../src/generator/pins.ts';
import { randomFrom } from '../src/generator/random.ts';
import { MIN_RAY_LENGTH } from '../src/legibility.ts';
import { carrierContributions } from '../src/rules/axes.ts';
import { RAY_FILL_ORDERS, raysShown, type RayFillOrder } from '../src/rayPlaces.ts';
import type { Level } from '../src/level.ts';
import type { Picture } from '../src/scene.ts';

export const COUNT_RAYS = 'progression(across=1,down=1)/matrix@count:rays';
const SEEDS = [1, 2, 3, 4, 5, 6];

export function pinned(layers: readonly string[], level: Level, seed: number, more: Omit<RawPins, 'layers'> = {}): Generated {
  return generate({ level, seed, pins: parsePins({ layers, ...more }) });
}

export function picturesOf({ scene }: Generated): readonly Picture[] {
  return [...scene.fields.flat().flatMap((picture) => (picture === null ? [] : [picture])), ...scene.options];
}

/** The rays a picture shows, by their index from the top. */
export function raysOf(picture: Picture): readonly number[] {
  return picture.flatMap(({ place }) => (place?.startsWith('rays:') ? [Number(place.slice('rays:'.length))] : [])).sort((a, b) => a - b);
}

const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

/** Whether the rays of a picture are the first of the fill order, from any start ray if `start` is absent. */
export function followsOrder(picture: Picture, order: RayFillOrder, start?: number): boolean {
  const shown = raysOf(picture);
  return JSON.stringify(shown) === JSON.stringify(sorted(raysShown(order, shown.length, start)));
}

describe('the carrier of a count on rays', () => {
  const kindOf = (layout: 'rays' | 'grid3x3' | 'grid2x2') => carrierNamed('count')!.kindOf({ lineStyles: ['solid'], layout, withEmpty: false });

  it('counts 0 to 8 rays, and as before 1 to 9 and 1 to 4 on its grids', () => {
    assert.deepEqual(kindOf('rays'), { type: 'ordinal', min: 0, max: 8 });
    assert.deepEqual(kindOf('grid3x3'), { type: 'ordinal', min: 1, max: 9 });
    assert.deepEqual(kindOf('grid2x2'), { type: 'ordinal', min: 1, max: 4 });
  });
});

describe('ray pins', () => {
  it('pins a count on rays and a ray fill order', () => {
    const pins = parsePins({ layers: [COUNT_RAYS], fillOrder: 'rays2Counterclockwise' });
    assert.equal(pins.layers[0]?.candidate.layout, 'rays');
    assert.equal(pins.fillOrder, 'rays2Counterclockwise');
  });

  it('keeps a plain count pin off the rays', () => {
    assert.equal(parsePins({ layers: ['progression(across=1,down=1)/matrix@count'] }).layers[0]?.candidate.layout, 'grid3x3');
  });

  it('rejects a fill order of the wrong kind, naming the pin', () => {
    assert.throws(() => pinned([COUNT_RAYS], 2, 1, { fillOrder: 'topLeftByRow' }), /--fill-order topLeftByRow/);
    assert.throws(() => pinned(['progression(across=1,down=1)/matrix@count'], 4, 1, { fillOrder: 'rays0Clockwise' }), /--fill-order rays0Clockwise/);
  });
});

describe('a ray count puzzle', () => {
  const puzzles = SEEDS.map((seed) => pinned([COUNT_RAYS], 2, seed));

  it('counts rays from 0 to 8 in a ray fill order, with 4 options', () => {
    for (const { puzzle } of puzzles) {
      const [count] = puzzle.features;
      assert.deepEqual(count?.kind, { type: 'ordinal', min: 0, max: 8 });
      assert.ok((RAY_FILL_ORDERS as readonly unknown[]).includes(count?.placement));
      assert.equal(puzzle.options.length, 4);
    }
  });

  it('shows the rays next to each other from the same start ray in every field and option', () => {
    for (const generated of puzzles) {
      const order = generated.puzzle.features[0]!.placement as RayFillOrder;
      for (const picture of picturesOf(generated)) assert.ok(followsOrder(picture, order), `${order}: ${raysOf(picture).join()}`);
    }
  });

  it('draws the center dot and solid medium lines, never a shape or a dot per element', () => {
    for (const generated of puzzles) {
      for (const picture of picturesOf(generated)) {
        assert.equal(picture.filter(({ type }) => type === 'dot').length, 1);
        for (const element of picture) {
          if (element.type === 'dot') continue;
          assert.deepEqual([element.type, element.lineStyle, element.strokeWidth], ['stroke', 'solid', 'medium']);
        }
      }
      assert.equal(solutionBlock(generated).layers[0]?.layout, 'rays');
      assert.equal(solutionBlock(generated).layers[0]?.figure.shape, 'stroke');
      assert.equal(solutionBlock(generated).layers[0]?.figure.dots, false);
    }
  });

  it('takes a pinned fill order', () => {
    assert.equal(pinned([COUNT_RAYS], 2, 1, { fillOrder: 'rays5Counterclockwise' }).puzzle.features[0]?.placement, 'rays5Counterclockwise');
  });

  it('may have a hidden field', () => {
    assert.equal(pinned([COUNT_RAYS], 4, 1, { hidden: '0,0' }).puzzle.hidden.length, 1);
  });
});

const hasRays = ({ layers }: Blueprint) => layers.some((layer) => layer.layout === 'rays');

describe('rays beside other layers', () => {
  const shortest = (picture: Picture) => Math.min(...picture.flatMap(({ ends }) => (ends === undefined ? [] : [Math.hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1])])));

  it('shrink to their region and stay long enough to read', () => {
    for (const seed of SEEDS) {
      const generated = pinned([COUNT_RAYS], 5, seed);
      assert.equal(generated.blueprint.layers.length, 2);
      for (const picture of picturesOf(generated)) assert.ok(shortest(picture) >= MIN_RAY_LENGTH);
    }
  });

  it('are refused where three layers leave them too short, naming the pin', () => {
    const pins = parsePins({ layers: [COUNT_RAYS] });
    assert.throws(() => drawBlueprint({ level: 10, seed: 1, pins }, randomFrom(1)), /@count:rays/);
  });

  it('are drawn without a pin, never on a figure that another feature of a shape shares', () => {
    const drawn = Array.from({ length: 600 }, (_unused, seed) => drawnBlueprint(seed)).filter((blueprint) => blueprint !== undefined && hasRays(blueprint));
    assert.ok(drawn.length > 0);
    for (const { arrangement, layers } of drawn as Blueprint[]) {
      const rotated = layers.some((layer) => layer.carrier === 'rayStart');
      assert.ok(arrangement === 'single' || arrangement === 'separate' || (arrangement === 'bundle' && rotated), arrangement);
    }
  });
});

function drawnBlueprint(seed: number): Blueprint | undefined {
  try {
    return drawBlueprint({ level: 5, seed }, randomFrom(seed));
  } catch {
    return undefined;
  }
}

describe('random rays', () => {
  /** Level VI draws noise and adds a second layer to the pinned one. */
  const noisy = Array.from({ length: 40 }, (_unused, seed) => pinned([COUNT_RAYS], 6, seed + 1)).filter(({ blueprint }) => blueprint.noise === 'countPlaces' && blueprint.layers.filter((layer) => layer.layout === 'rays').length === 1).slice(0, 4);
  const contiguous = (picture: Picture) => RAY_FILL_ORDERS.some((order) => followsOrder(picture, order));

  it('stand on new places, their number still following the rule', () => {
    assert.ok(noisy.length > 0);
    for (const generated of noisy) {
      assert.ok(!picturesOf(generated).every(contiguous));
      const [count] = generated.puzzle.features;
      generated.scene.options.forEach((picture, index) => assert.equal(raysOf(picture).length, generated.puzzle.options[index]!.get(count!.name)));
    }
  });

  it('form no rule of their own: no row or column repeats or rearranges which rays it shows', () => {
    for (const { solvedFields } of noisy) {
      const shown = solvedFields.map((row) => row.map((picture) => raysOf(picture).join()));
      const columns = shown[0]!.map((_field, column) => shown.map((row) => row[column]!));
      for (const lines of [shown, columns]) {
        assert.ok(!lines.every((line) => new Set(line).size === 1), 'constant');
        assert.ok(new Set(lines.map((line) => [...line].sort().join(';'))).size > 1, 'the same three in every line');
      }
    }
  });

  it('never tell two options apart by places alone', () => {
    for (const { puzzle } of noisy) {
      const ruled = puzzle.features.filter((feature) => feature.role === 'layer');
      const values = puzzle.options.map((option) => ruled.map((feature) => option.get(feature.name)).join());
      assert.equal(new Set(values).size, values.length);
    }
  });
});

const MOST_SEEDS = 40;

function firstThatPasses(draw: (seed: number) => Generated): Generated {
  for (let seed = 1; seed < MOST_SEEDS; seed++) {
    try {
      return draw(seed);
    } catch (error) {
      if (!(error instanceof GenerateFailure)) throw error;
    }
  }
  return draw(MOST_SEEDS);
}

describe('every count rule on rays', () => {
  const rules = [
    'constant/row',
    'allDifferent/matrix',
    'latin(orientation=falling)/matrix',
    'distributeThree/row',
    'progression(start=free,step=2)/row',
    'progression(start=free,step=-2)/column',
    'progression(across=1,down=1)/matrix',
    'variableStep(first=1,change=1)/row',
    'stepByLine(first=1,change=1)/row',
    'sequence(order=reading,step=1)/matrix',
    'linear(a=1,b=1,offset=0)/row',
    'linear(a=1,b=1,offset=-1)/row',
    'linear(a=1,b=-1,offset=0)/column',
    'absoluteDifference(offset=0)/row',
    'constantSum(sum=12)/row',
  ];
  for (const rule of rules) {
    it(`gives a puzzle of ${rule} on rays`, () => {
      const pins = parsePins({ layers: [`${rule}@count:rays`] });
      // Few seeds of a sequence pass the checks, on rays as on dots.
      const generated = firstThatPasses((seed) => generate({ level: levelOfPins(pins)!, seed, pins }));
      assert.equal(generated.puzzle.features[0]?.rule?.family, rule.split(/[(/]/)[0]);
    });
  }
});

const ROTATE_RAYS = 'progression(across=1,down=1)/matrix@rayStart';

describe('the rules of a ray rotation', () => {
  it('are those of a rotating sector fill, on a cycle of 8 start rays', () => {
    const rotation = (carrier: 'rayStart' | 'sectorStart') => carrierNamed(carrier)!;
    assert.deepEqual(rotation('rayStart').families, rotation('sectorStart').families);
    assert.equal(rotation('rayStart').maxStep, rotation('sectorStart').maxStep);
    assert.deepEqual(rotation('rayStart').kindOf({ lineStyles: [], layout: 'rays', withEmpty: false }), { type: 'cyclic', size: 8 });
    assert.deepEqual(carrierContributions('progression', { type: 'cyclic', size: 8 }, 'rayStart').map(({ name, level }) => [name, level]), carrierContributions('progression', { type: 'cyclic', size: 8 }, 'sectorStart').map(({ level }) => ['carrier', level]));
  });
});

describe('rotating rays', () => {
  const puzzles = SEEDS.map((seed) => pinned([ROTATE_RAYS], 2, seed));

  it('show the same number of rays, 1 to 7, in every field and option, from the start ray of the value', () => {
    for (const generated of puzzles) {
      const { puzzle } = generated;
      const order = puzzle.features[0]!.placement as RayFillOrder;
      const counts = new Set(picturesOf(generated).map((picture) => raysOf(picture).length));
      assert.equal(counts.size, 1);
      const [count = 0] = counts;
      assert.ok(count >= 1 && count <= 7, `${count}`);
      generated.scene.options.forEach((picture, index) => assert.ok(followsOrder(picture, order, puzzle.options[index]!.get('rayStart'))));
    }
  });

  it('share the figure with a number of rays of 1 to 7, with 8 options', () => {
    for (const seed of SEEDS) {
      const generated = pinned([COUNT_RAYS, ROTATE_RAYS], 2, seed);
      const { puzzle, blueprint } = generated;
      assert.equal(blueprint.arrangement, 'bundle');
      assert.equal(puzzle.options.length, 8);
      const order = puzzle.features[0]!.placement as RayFillOrder;
      assert.equal(puzzle.features[1]!.placement, order);
      assert.deepEqual(puzzle.features[0]!.kind, { type: 'ordinal', min: 1, max: 7 });
      generated.scene.options.forEach((picture, index) => {
        assert.equal(raysOf(picture).length, puzzle.options[index]!.get('count'));
        assert.ok(followsOrder(picture, order, puzzle.options[index]!.get('rayStart')));
      });
    }
  });

  it('are drawn without a pin, sharing a figure with a number of rays and nothing else', () => {
    const drawn = Array.from({ length: 1500 }, (_unused, seed) => drawnBlueprint(seed)).filter((blueprint): blueprint is Blueprint => blueprint?.layers.some((layer) => layer.carrier === 'rayStart') ?? false);
    assert.ok(drawn.some(({ arrangement }) => arrangement !== 'bundle'));
    assert.ok(drawn.some(({ arrangement }) => arrangement === 'bundle'));
    for (const { arrangement, layers, noise } of drawn) {
      assert.notEqual(arrangement, 'nesting');
      if (arrangement !== 'bundle') continue;
      assert.deepEqual(layers.map((layer) => `${layer.carrier}:${layer.layout}`).sort(), ['count:rays', 'rayStart:rays']);
      assert.equal(noise, null);
    }
  });
});

describe('the explanation of rays', () => {
  const explained = (layers: readonly string[]) => explanationOf(solutionBlock(pinned(layers, 2, 1)));

  it('speaks of the number of rays', () => {
    assert.match(explained([COUNT_RAYS]), /\*\*Number of rays:\*\*/);
  });

  it('says how the rays rotate, without place numbers', () => {
    const text = explained([ROTATE_RAYS]);
    assert.match(text, /\*\*Start ray:\*\* .*rays \*\*rotate \d+° (counter)?clockwise\*\*/);
    assert.match(text, /The solved matrix shows where the rays start\./);
    assert.doesNotMatch(text, /position \d|place \d/);
  });
});
