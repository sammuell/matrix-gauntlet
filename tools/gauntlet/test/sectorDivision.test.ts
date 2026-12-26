/** The division k of a sectors layer. */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { drawFeatures, withSolutionOnly } from '../src/generator/draft.ts';
import { parsePins, type RawPins } from '../src/generator/pins.ts';
import { randomFrom } from '../src/generator/random.ts';
import { drawScene } from '../src/generator/scene.ts';
import { DrawError } from '../src/generator/drawError.ts';
import { generate } from '../src/generator/generate.ts';
import { puzzleDifficulty, UNEVEN_DIVISION_DIFFICULTY } from '../src/difficulty.ts';
import { NOISE_KINDS } from '../src/generator/pools.ts';
import type { Level } from '../src/level.ts';
import type { Feature, Puzzle } from '../src/model.ts';

const SECTORS = 'progression(start=free,step=1)/row@sectors';
const SEEDS = 40;
const BLUEPRINT_SEEDS = 150;
const POLYGON_CORNERS: Readonly<Record<string, number>> = { triangle: 3, square: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 };

/** A blueprint with a pinned sectors layer, its values and its scene; seeds without values are left out, as the generator draws again. */
function drawn(level: Level, seed: number, raw: Partial<RawPins> = {}) {
  const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers: [SECTORS], ...raw }) }, randomFrom(seed));
  const features = drawFeatures(randomFrom(seed), blueprint) ?? [];
  const scene = features.length === 0 ? null : drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
  return { blueprint, features, scene, elements: [...(scene?.fields.flat() ?? []).flatMap((picture) => picture ?? []), ...(scene?.options.flat() ?? [])] };
}

const seeds = Array.from({ length: SEEDS }, (_unused, seed) => seed);

describe('division k of a sectors layer', () => {
  it('divides into the corners of a polygon on levels I–III, else into halves, quarters or eighths', () => {
    const seen = new Set<number>();
    for (const seed of seeds) {
      const { blueprint, elements } = drawn(2, seed);
      const pieces = blueprint.layers[0]?.sectorFill?.pieces;
      assert.ok(pieces !== undefined);
      seen.add(pieces);
      for (const element of elements) {
        assert.equal(element.sectorPieces, pieces, `seed ${seed}`);
        const corners = POLYGON_CORNERS[element.type];
        assert.equal(pieces, corners ?? pieces, `a ${element.type} is divided through its corners, seed ${seed}`);
        if (corners === undefined) assert.ok([2, 4, 8].includes(pieces), `seed ${seed}: ${pieces}`);
      }
    }
    assert.ok(seen.size > 1, [...seen].join(','));
  });

  it('never halves the figure of a single layer: its 3 values leave 2 wrong ones, and a single layer gives 3 (docs/options.md)', () => {
    for (const seed of seeds) assert.notEqual(drawn(2, seed).blueprint.layers[0]?.sectorFill?.pieces, 2, `seed ${seed}`);
  });

  it('divides a lens or teardrop into at most 6 pieces, on every level, and into 2 or 4 below level IV', () => {
    const seen = new Set<number>();
    for (const level of [2, 5, 8] as const) {
      for (const seed of seeds) {
        for (const element of drawn(level, seed).elements) {
          if (element.type !== 'lens' && element.type !== 'teardrop') continue;
          const pieces = element.sectorPieces ?? 0;
          assert.ok(pieces <= (level < 4 ? 4 : 6), `level ${level} seed ${seed}: ${element.type} in ${pieces}`);
          if (level >= 4) seen.add(pieces);
        }
      }
    }
    assert.ok([5, 6].some((pieces) => seen.has(pieces)), [...seen].join(','));
  });

  it('divides into any 2–8 pieces from level IV', () => {
    const seen = new Set(seeds.map((seed) => drawn(5, seed).blueprint.layers[0]?.sectorFill?.pieces));
    for (const pieces of seen) assert.ok(pieces !== null && pieces !== undefined && pieces >= 2 && pieces <= 8);
    assert.ok([...seen].some((pieces) => pieces === 5 || pieces === 6 || pieces === 7), [...seen].join(','));
  });

  it('fills 0 to k pieces: the sectors of every field and option stay within the division', () => {
    for (const seed of seeds) {
      const { blueprint, features, elements } = drawn(5, seed);
      if (features.length === 0) continue;
      const pieces = blueprint.layers[0]?.sectorFill?.pieces ?? 0;
      assert.deepEqual(features[0]?.kind, { type: 'ordinal', min: 0, max: pieces });
      // A second layer may divide its own figure.
      for (const element of elements) assert.ok((element.sectors ?? 0) <= (element.sectorPieces ?? pieces));
    }
  });

  it('takes the division from --sector-pieces', () => {
    for (const seed of seeds.slice(0, 10)) assert.equal(drawn(6, seed, { sectorPieces: '7' }).blueprint.layers[0]?.sectorFill?.pieces, 7);
    for (const seed of seeds.slice(0, 10)) {
      const { elements } = drawn(2, seed, { sectorPieces: '3' });
      for (const element of elements) assert.equal(element.type, 'triangle');
    }
    assert.throws(() => drawn(2, 0, { sectorPieces: '5' }), DrawError);
    assert.throws(() => parsePins({ layers: [SECTORS], sectorPieces: '9' }), /--sector-pieces "9"/);
  });

  it('marks on the feature whether the dividing lines run through the corners', () => {
    for (const seed of seeds) {
      const { features, elements: [element] } = drawn(2, seed);
      if (element === undefined) continue;
      assert.deepEqual(features[0]?.sectorFill?.throughCorners, element.type === 'triangle', `seed ${seed}`);
    }
  });

  it('never turns a sectors figure: no rotation noise, no rotation rule in its figure', () => {
    let seen = 0;
    for (const level of [6, 8, 10] as const) {
      for (const seed of Array.from({ length: BLUEPRINT_SEEDS }, (_unused, index) => index)) {
        const blueprint = drawBlueprint({ level, seed }, randomFrom(seed));
        if (!blueprint.layers.some((layer) => layer.carrier === 'sectors')) continue;
        seen++;
        const rotating = NOISE_KINDS.filter((kind) => kind.rotation).map((kind) => kind.name);
        assert.ok(blueprint.noise === null || !rotating.includes(blueprint.noise), `level ${level} seed ${seed}: ${blueprint.noise}`);
        if (blueprint.arrangement === 'bundle') assert.ok(!blueprint.layers.some((layer) => layer.carrier === 'rotation'), `level ${level} seed ${seed}`);
      }
    }
    assert.ok(seen > 0);
  });

  it('draws the start of sector position noise within the division', () => {
    let seen = 0;
    for (const seed of seeds) {
      const { blueprint } = drawn(6, seed);
      const pieces = blueprint.layers[0]?.sectorFill?.pieces ?? 0;
      // Noise that happens to form a pattern is dropped, as the generator does.
      const noise = drawFeatures(randomFrom(seed), { ...blueprint, noise: 'sectorPosition' })?.find((feature) => feature.role === 'noise');
      if (noise === undefined) continue;
      seen++;
      assert.deepEqual(noise.kind, { type: 'cyclic', size: pieces });
    }
    assert.ok(seen > 0);
  });
});

describe('difficulty of the division', () => {
  const puzzleWith = (sectorFill: Feature['sectorFill']): Puzzle => {
    const { puzzle } = generate({ level: 4, seed: 1, history: null, avoid: {} });
    const plain = puzzle.features.map(({ sectorFill: _drawn, ...feature }) => feature);
    const [first, ...rest] = plain;
    assert.ok(first);
    return { ...puzzle, features: [{ ...first, ...(sectorFill === undefined ? {} : { sectorFill }) }, ...rest] };
  };
  const division = (puzzle: Puzzle) => puzzleDifficulty(puzzle).parts.find((part) => part.name === 'sectorDivision')?.value;

  it('weighs 0.5 for a division neither even nor through the corners', () => {
    assert.equal(UNEVEN_DIVISION_DIFFICULTY, 0.5);
    assert.equal(division(puzzleWith({ pieces: 5, throughCorners: false, direction: 'clockwise' })), 0.5);
    assert.equal(division(puzzleWith({ pieces: 5, throughCorners: true, direction: 'clockwise' })), 0);
    assert.equal(division(puzzleWith({ pieces: 4, throughCorners: false, direction: 'clockwise' })), 0);
    assert.equal(division(puzzleWith(undefined)), 0);
  });
});

describe('shapes that are never divided', () => {
  it('never puts a sector fill on an arrow or a dart, whether the shape is constant, a type layer or type noise', () => {
    const cases: readonly { readonly level: Level; readonly raw: Partial<RawPins>; readonly noise?: string }[] = [
      { level: 2, raw: {} },
      { level: 5, raw: { layers: [SECTORS, 'distributeThree/row@type'] } },
      { level: 6, raw: {}, noise: 'type' },
    ];
    let divided = 0;
    for (const { level, raw, noise } of cases) {
      for (const seed of seeds) {
        const pins = parsePins({ layers: [SECTORS], ...raw });
        const drawnBlueprint = drawBlueprint({ level, seed, pins }, randomFrom(seed));
        const blueprint = noise === undefined ? drawnBlueprint : { ...drawnBlueprint, noise };
        const features = drawFeatures(randomFrom(seed), blueprint);
        if (features === undefined) continue;
        const scene = drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
        for (const element of [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()]) {
          if (element.sectors === undefined) continue;
          divided += 1;
          assert.ok(!['arrow', 'dart'].includes(element.type), `level ${level} seed ${seed}: ${element.type} divided`);
        }
      }
    }
    assert.ok(divided > 0);
  });
});
