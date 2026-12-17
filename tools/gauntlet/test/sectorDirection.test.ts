/** The fill direction of a sectors layer (D-04, SF6, SF10). */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { drawFeatures, withSolutionOnly } from '../src/generator/draft.ts';
import { parsePins, type RawPins } from '../src/generator/pins.ts';
import { randomFrom } from '../src/generator/random.ts';
import { drawScene } from '../src/generator/scene.ts';
import { generate } from '../src/generator/generate.ts';
import { COUNTERCLOCKWISE_FILL_DIFFICULTY, puzzleDifficulty } from '../src/difficulty.ts';
import type { Level } from '../src/level.ts';
import type { Puzzle, SectorSetup } from '../src/model.ts';

const COUNT = 'progression(start=free,step=1)/row@sectors';
const SEEDS = Array.from({ length: 40 }, (_unused, seed) => seed);

function drawn(level: Level, seed: number, raw: Partial<RawPins> = {}) {
  const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers: [COUNT], ...raw }) }, randomFrom(seed));
  const features = drawFeatures(randomFrom(seed), blueprint) ?? [];
  const scene = features.length === 0 ? null : drawScene(randomFrom(seed), blueprint, withSolutionOnly(blueprint, features, null));
  return { blueprint, features, elements: (scene?.fields.flat() ?? []).flatMap((picture) => picture ?? []) };
}

describe('fill direction (D-04)', () => {
  it('fills clockwise only on levels I–III (SF10)', () => {
    for (const level of [1, 2, 3] as const) {
      for (const seed of SEEDS) assert.equal(drawn(level, seed).blueprint.layers[0]?.sectorFill?.direction, 'clockwise', `level ${level} seed ${seed}`);
    }
  });

  it('fills either way from level IV, the same way in every field of the layer (SF6)', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const { blueprint, features, elements } = drawn(4, seed);
      const direction = blueprint.layers[0]?.sectorFill?.direction ?? '';
      seen.add(direction);
      assert.equal(features[0]?.sectorFill?.direction ?? direction, direction);
      // Each layer has its own direction: one per region.
      const byRegion = new Map<string, Set<string | undefined>>();
      for (const element of elements.filter((each) => each.sectors !== undefined)) byRegion.set(element.region, (byRegion.get(element.region) ?? new Set()).add(element.sectorDirection));
      const directions = new Set<string | undefined>(blueprint.layers.map((layer) => layer.sectorFill?.direction));
      for (const [region, seenThere] of byRegion) {
        assert.equal(seenThere.size, 1, `seed ${seed}, region ${region}`);
        assert.ok(directions.has([...seenThere][0] ?? 'clockwise'), `seed ${seed}`);
      }
    }
    assert.deepEqual([...seen].sort(), ['clockwise', 'counterclockwise']);
  });

  it('takes the direction from --sector-direction', () => {
    for (const seed of SEEDS.slice(0, 10)) assert.equal(drawn(2, seed, { sectorDirection: 'counterclockwise' }).blueprint.layers[0]?.sectorFill?.direction, 'counterclockwise');
    assert.throws(() => parsePins({ layers: [COUNT], sectorDirection: 'up' }), /--sector-direction "up"/);
  });
});

describe('difficulty of the fill direction (SF10)', () => {
  const puzzleWith = (sectorFill: SectorSetup): Puzzle => {
    const { puzzle } = generate({ level: 4, seed: 1, history: null, avoid: {} });
    const [first, ...rest] = puzzle.features.map(({ sectorFill: _drawn, ...feature }) => feature);
    assert.ok(first);
    return { ...puzzle, features: [{ ...first, sectorFill }, ...rest] };
  };
  const part = (puzzle: Puzzle) => puzzleDifficulty(puzzle).parts.find((entry) => entry.name === 'sector direction')?.value;

  it('weighs 0.5 for counterclockwise, only on a count layer, where the direction shows', () => {
    assert.equal(COUNTERCLOCKWISE_FILL_DIFFICULTY, 0.5);
    assert.equal(part(puzzleWith({ pieces: 8, throughCorners: false, direction: 'counterclockwise' })), 0.5);
    assert.equal(part(puzzleWith({ pieces: 8, throughCorners: false, direction: 'clockwise' })), 0);
    assert.equal(part(puzzleWith({ pieces: 8, throughCorners: false, direction: 'counterclockwise', filled: 3 })), 0);
  });
});
