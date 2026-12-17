import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readDefinition, type PuzzleDefinition } from '../../src/definition.ts';
import { renderPuzzle } from '../../src/render/renderPuzzle.ts';
import { GOLDEN_PUZZLES, goldenSvgFiles } from './goldenPuzzles.ts';

const GOLDEN = new URL('../golden/', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, GOLDEN), 'utf8');

describe('golden SVGs', () => {
  it('keeps one stored puzzle per level', () => {
    assert.deepEqual(GOLDEN_PUZZLES.map((puzzle) => puzzle.level), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.deepEqual(readdirSync(new URL('puzzles/', GOLDEN)).sort(), GOLDEN_PUZZLES.map((puzzle) => `${puzzle.name}.json`));
  });

  it('draws every stored puzzle exactly as its golden SVGs; scripts/writeGolden.ts rewrites them after a wanted change', () => {
    for (const puzzle of GOLDEN_PUZZLES) {
      const definition = readDefinition(read(`puzzles/${puzzle.name}.json`)) as PuzzleDefinition;
      for (const [path, svg] of goldenSvgFiles(puzzle.name, renderPuzzle(definition))) assert.equal(svg, read(path), path);
    }
  });
});
