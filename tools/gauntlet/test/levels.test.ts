import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { levelDraw } from '../src/generator/levels.ts';
import type { Level } from '../src/level.ts';

const LEVELS: readonly Level[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('level gating', () => {
  it('keeps the layers in the same direction on level III only', () => {
    for (const level of LEVELS) assert.equal(levelDraw(level).sameDirection, level === 3, `level ${level}`);
  });
});
