/** The start piece as a carrier (D-03, SF7–SF9). */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { drawBlueprint } from '../src/generator/blueprint.ts';
import { drawFeatures, withSolutionOnly } from '../src/generator/draft.ts';
import { parsePins, type RawPins } from '../src/generator/pins.ts';
import { randomFrom } from '../src/generator/random.ts';
import { drawScene } from '../src/generator/scene.ts';
import { NOISE_KINDS } from '../src/generator/pools.ts';
import { findRule } from '../src/rules/index.ts';
import type { Level } from '../src/level.ts';
import { valueAt, ALL_POSITIONS } from '../src/matrix.ts';
import type { Element } from '../src/scene.ts';

const TURNING = 'progression(start=free,step=1)/row@sectorStart';
const SEEDS = Array.from({ length: 30 }, (_unused, seed) => seed);
const BLUEPRINT_SEEDS = Array.from({ length: 150 }, (_unused, seed) => seed);

function drawn(level: Level, seed: number, raw: Partial<RawPins> = {}) {
  const blueprint = drawBlueprint({ level, seed, pins: parsePins({ layers: [TURNING], ...raw }) }, randomFrom(seed));
  const features = drawFeatures(randomFrom(seed), blueprint) ?? [];
  const puzzle = features.length === 0 ? null : withSolutionOnly(blueprint, features, null);
  const scene = puzzle === null ? null : drawScene(randomFrom(seed), blueprint, puzzle);
  return { blueprint, features, scene };
}

describe('start piece as a carrier (D-03)', () => {
  it('turns the fill: the start piece follows the rule on a cycle of k pieces, the count stays the same (SF7, SF8)', () => {
    let seen = 0;
    for (const seed of SEEDS) {
      const { blueprint, features, scene } = drawn(5, seed);
      if (scene === null) continue;
      seen++;
      const setup = blueprint.layers[0]?.sectorFill;
      assert.ok(setup?.filled !== undefined && setup.filled !== null);
      assert.ok(setup.filled >= 1 && setup.filled <= setup.pieces - 1, `${setup.filled} of ${setup.pieces}`);
      const [feature] = features;
      assert.deepEqual(feature?.kind, { type: 'cyclic', size: setup.pieces });
      for (const position of ALL_POSITIONS) {
        const element: Element | undefined = scene.fields[position.row]?.[position.column]?.[0];
        if (element === undefined) continue;
        assert.equal(element.sectorStart, valueAt(feature?.values ?? [], position));
        assert.equal(element.sectors, setup.filled);
        assert.equal(element.sectorPieces, setup.pieces);
      }
    }
    assert.ok(seen > 0);
  });

  it('steps at most half the pieces: at k/2 both ways round are the same picture (SF7)', () => {
    for (const seed of SEEDS) {
      const pieces = drawn(5, seed, { layers: ['progression(start=free,step=3)/row@sectorStart'] }).blueprint.layers[0]?.sectorFill?.pieces ?? 0;
      assert.ok(pieces >= 6, `seed ${seed}: ${pieces}`);
      const across = drawn(5, seed, { layers: ['progression(across=3,down=1)/matrix@sectorStart'] }).blueprint.layers[0]?.sectorFill?.pieces ?? 0;
      assert.ok(across >= 6, `seed ${seed}: ${across}`);
    }
  });

  it('carries the unordered families too', () => {
    for (const layer of ['constant/row@sectorStart', 'latin(orientation=rising)/matrix@sectorStart', 'distributeThree/row@sectorStart']) {
      assert.doesNotThrow(() => parsePins({ layers: [layer] }), layer);
    }
  });

  it('turns on level II, as a rotation with difficulty 1 (SF9)', () => {
    const rule = findRule({ type: 'cyclic', size: 8 }, 'progression(across=1,down=1)/matrix', 'sectorStart');
    assert.equal(rule?.level, 2);
    assert.equal(rule?.type, 'rotation');
    const plain = findRule({ type: 'cyclic', size: 8 }, 'progression(across=1,down=1)/matrix', null);
    assert.equal((rule?.difficulty ?? 0) - (plain?.difficulty ?? 0), 1);
  });

  it('never shares a figure with a count of sectors, and no start or rotation noise moves it (SF5, SF8)', () => {
    let seen = 0;
    const rotating = NOISE_KINDS.filter((kind) => kind.rotation).map((kind) => kind.name);
    for (const level of [5, 7, 9] as const) {
      for (const seed of BLUEPRINT_SEEDS) {
        const blueprint = drawBlueprint({ level, seed }, randomFrom(seed));
        const carriers = blueprint.layers.map((layer) => layer.carrier);
        if (!carriers.includes('sectorStart')) continue;
        seen++;
        if (blueprint.arrangement === 'bundle') assert.ok(!carriers.includes('sectors') && !carriers.includes('rotation'), `level ${level} seed ${seed}`);
        assert.ok(blueprint.noise !== 'sectorPosition' && !rotating.includes(blueprint.noise ?? ''), `level ${level} seed ${seed}: ${blueprint.noise}`);
      }
    }
    assert.ok(seen > 0);
  });
});
