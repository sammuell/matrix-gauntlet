/**
 * The gate of the generator: seeds per level that must come out as a verified puzzle. Attempts and the work budget
 * decide each seed, never the clock, so the counts are the same on every run and every machine. Every level must
 * succeed on every seed: the work budget, calibrated on the faster solver of specs/004-generator-performance, reaches
 * all of them. A bar never drops to let a change pass.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import { parsePins } from '../src/generator/pins.ts';
import { isLevel, type Level } from '../src/level.ts';
import { assertReadable } from './explanation/readable.ts';
import { OUTER_END_VARIANTS, TWO_END_VARIANTS } from '../scripts/spiralVariants.ts';
import { GATE_SEEDS } from './gateSeeds.ts';

/** Seeds that must succeed per level, of the gate's seeds. */
const REQUIRED: Readonly<Record<Level, number>> = {
  1: GATE_SEEDS[1],
  2: GATE_SEEDS[2],
  3: GATE_SEEDS[3],
  4: GATE_SEEDS[4],
  5: GATE_SEEDS[5],
  6: GATE_SEEDS[6],
  7: 20,
  8: 20,
  9: 20,
  10: 20,
};

function succeeded(level: Level): number {
  let count = 0;
  for (let seed = 1; seed <= GATE_SEEDS[level]; seed++) {
    try {
      generate({ level, seed });
      count++;
    } catch (error) {
      if (!(error instanceof GenerateFailure)) throw error;
    }
  }
  return count;
}

describe('generator gate', () => {
  for (const [key, required] of Object.entries(REQUIRED)) {
    const level = Number(key) as Level;
    it(`level ${level}: at least ${required} of ${GATE_SEEDS[level]} seeds give a verified puzzle`, () => {
      const count = succeeded(level);
      assert.ok(count >= required, `only ${count} of ${GATE_SEEDS[level]} seeds succeeded`);
    });
  }
});

/** SC-002 of specs/010-templated-explanations: every verified puzzle has an explanation that reads well. */
const EXPLAINED_SEEDS = 100;

describe('explanation gate', () => {
  for (let level = 1; level <= 10; level++) {
    it(`level ${level}: the explanations of ${EXPLAINED_SEEDS} seeds read well`, () => {
      assert.ok(isLevel(level));
      for (let seed = 1; seed <= EXPLAINED_SEEDS; seed++) {
        try {
          assertReadable(generate({ level, seed }));
        } catch (error) {
          if (!(error instanceof GenerateFailure)) throw error;
        }
      }
    });
  }
});

/** A line style rule on a spiral is drawn in about 1 of 18,000 blueprints, too rare for the seeds above to reach. */
const LINE_STYLE_SPIRAL_SEEDS: readonly (readonly [Level, number])[] = [[5, 234], [5, 285], [5, 2974], [5, 3065], [6, 11860]];

describe('spiral line style gate', () => {
  for (const [level, seed] of LINE_STYLE_SPIRAL_SEEDS) {
    it(`level ${level} seed ${seed}: a verified puzzle`, () => {
      assert.doesNotThrow(() => generate({ level, seed }));
    });
  }
});

describe('spiral end gate', () => {
  for (const { name, level, layers } of [...OUTER_END_VARIANTS, ...TWO_END_VARIANTS]) {
    it(`level ${level}, ${name}: every gate seed gives a verified puzzle with a readable explanation`, () => {
      for (let seed = 1; seed <= GATE_SEEDS[level]; seed++) assertReadable(generate({ level, seed, pins: parsePins({ layers }) }));
    });
  }
});
