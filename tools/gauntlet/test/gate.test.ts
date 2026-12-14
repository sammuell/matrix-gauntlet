/**
 * The gate of the generator: seeds per level that must come out as a verified puzzle within the time limit.
 * Levels I–VI must succeed on every seed. From level VII the solver is the limit: layers with many values
 * on a line with two unknown fields, and options that cannot block every shortcut, fail some seeds, so the
 * bar is what the generator reaches today. Raising it is the work left in the plan, not a reason to lower it.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import type { Level } from '../src/levels.ts';

const TIME_LIMIT_MS = 5000;
const SEEDS_ALWAYS = 50;
const SEEDS_HARD = 20;

/** Seeds that must succeed, of the seeds tried, per level. */
const REQUIRED: Readonly<Record<Level, { readonly of: number; readonly succeed: number }>> = {
  1: { of: SEEDS_ALWAYS, succeed: SEEDS_ALWAYS },
  2: { of: SEEDS_ALWAYS, succeed: SEEDS_ALWAYS },
  3: { of: SEEDS_ALWAYS, succeed: SEEDS_ALWAYS },
  4: { of: SEEDS_ALWAYS, succeed: SEEDS_ALWAYS },
  5: { of: SEEDS_ALWAYS, succeed: SEEDS_ALWAYS },
  6: { of: SEEDS_ALWAYS, succeed: SEEDS_ALWAYS },
  7: { of: SEEDS_HARD, succeed: 17 },
  8: { of: SEEDS_HARD, succeed: 17 },
  9: { of: SEEDS_HARD, succeed: 13 },
  10: { of: SEEDS_HARD, succeed: 7 },
};

function succeeded(level: Level, seeds: number): number {
  let count = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    try {
      generate({ level, seed, timeLimitMs: TIME_LIMIT_MS });
      count++;
    } catch (error) {
      if (!(error instanceof GenerateFailure)) throw error;
    }
  }
  return count;
}

describe('generator gate', () => {
  for (const [level, bar] of Object.entries(REQUIRED)) {
    it(`level ${level}: at least ${bar.succeed} of ${bar.of} seeds give a verified puzzle within ${TIME_LIMIT_MS} ms`, () => {
      const count = succeeded(Number(level) as Level, bar.of);
      assert.ok(count >= bar.succeed, `only ${count} of ${bar.of} seeds succeeded`);
    });
  }
});
