/** Explanations of generated puzzles hold no internal name, value code or unfilled placeholder. */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isLevel } from '../../src/level.ts';
import { assertReadableSeed } from './readable.ts';

const SEEDS_PER_LEVEL = 6;

describe('explanations of generated puzzles', () => {
  for (let level = 1; level <= 10; level++) {
    it(`reads well on level ${level}`, () => {
      assert.ok(isLevel(level));
      for (let seed = 0; seed < SEEDS_PER_LEVEL; seed++) assertReadableSeed(level, seed);
    });
  }
});
