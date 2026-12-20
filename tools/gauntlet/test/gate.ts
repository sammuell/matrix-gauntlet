/**
 * The gate of the generator: seeds per level that must come out as a verified puzzle. Attempts and the work budget
 * decide each seed, never the clock, so the counts are the same on every run and every machine. Levels I–VI must
 * succeed on every seed. From level VII the solver is the limit: layers with many values on a line with two unknown
 * fields, and options that cannot block every shortcut, use up the work budget on some seeds, so the bar is what the
 * generator reaches today. Raising it is the work left in the plan, not a reason to lower it.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import type { Level } from '../src/level.ts';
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
  8: 19,
  9: 19,
  10: 10,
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
