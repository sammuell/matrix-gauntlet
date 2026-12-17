import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderPuzzle } from '../../src/render/renderPuzzle.ts';
import type { PuzzleDefinition } from '../../src/definition.ts';
import { spiralOf } from '../../src/render/shapes.ts';
import { serialize } from '../../src/render/svg.ts';
import { generate } from '../../src/generator/generate.ts';
import type { Element, Picture } from '../../src/scene.ts';

/** A guard against runaway output: the LLM copies every byte of matrix and options into the chat (decision H1). */
const SIZE_BUDGET = 64 * 1024;
/** Two seeds per level that generate well within the time limit; on level 10 seeds 4 and 6 find no puzzle in time. */
const SAMPLES = [
  [1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [3, 2], [4, 1], [4, 2], [5, 1], [5, 2],
  [6, 1], [6, 2], [7, 1], [7, 2], [8, 1], [8, 2], [9, 1], [9, 2], [10, 7], [10, 8],
] as const;

const CIRCLE: Element = {
  region: 'whole', place: null, center: [50, 50], radius: 30, type: 'circle', size: 3,
  fill: 'white', lineStyle: 'solid', strokeWidth: 'thin', rotation: 0,
};
const SECTORS: Element = { ...CIRCLE, fill: 'gray', sectors: 3, sectorStart: 1 };
const field: Picture = [CIRCLE, SECTORS];
const DEFINITION: PuzzleDefinition = {
  scene: {
    fields: [[field, field, field], [field, null, field], [field, field, null]],
    options: [[CIRCLE], [SECTORS], [{ ...CIRCLE, fill: 'black' }]],
    separations: [{ kind: 'faintDots', region: 'whole', layout: 'corners4', centers: [[27.5, 27.5]] }],
  },
  question: { row: 2, column: 2 },
};

const generated = SAMPLES.map(([level, seed]) => {
  const { scene, puzzle } = generate({ level, seed, history: null, avoid: {} });
  return { name: `level ${level}, seed ${seed}`, definition: { scene, question: puzzle.question } };
});
const svgsOf = (definition: PuzzleDefinition): string[] => {
  const rendered = renderPuzzle(definition);
  return [rendered.matrix, ...rendered.options.map((option) => option.svg)];
};

describe('renderPuzzle', () => {
  it('draws one SVG of 100 × 100 px per option, in scene order, lettered from A', () => {
    const { options } = renderPuzzle(DEFINITION);
    assert.deepEqual(options.map((option) => option.letter), ['A', 'B', 'C']);
    for (const option of options) assert.match(option.svg, /^<svg height="100" viewBox="0 0 100 100" width="100" /);
    assert.match(options[2]?.svg ?? '', /fill="var\(--text-primary/);
    assert.doesNotMatch(options[0]?.svg ?? '', /clip-path/);
    assert.match(options[1]?.svg ?? '', /clip-path/);
  });

  it('draws the separations in the options too, since an option is drawn like a field', () => {
    for (const option of renderPuzzle(DEFINITION).options) assert.match(option.svg, /<circle cx="27.5" cy="27.5"/);
  });

  it('gives every puzzle its own ids, so puzzles in one document never share one', () => {
    const idsOf = (definition: PuzzleDefinition): string[] => svgsOf(definition).flatMap((svg) => [...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1] ?? ''));
    const other: PuzzleDefinition = { ...DEFINITION, question: { row: 1, column: 1 } };
    const ids = idsOf(DEFINITION);
    assert.ok(ids.length > 0);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(idsOf(DEFINITION), ids);
    const shared = idsOf(other).filter((id) => ids.includes(id));
    assert.deepEqual(shared, []);
  });

  it('defines the halo in every SVG that halos an element, and only there', () => {
    const haloed: PuzzleDefinition = { ...DEFINITION, scene: { ...DEFINITION.scene, options: [[CIRCLE], [SECTORS, { ...CIRCLE, radius: 5, fill: 'black', halo: true }]] } };
    const rendered = renderPuzzle(haloed);
    for (const svg of [rendered.matrix, ...rendered.options.map((option) => option.svg)]) {
      const filters = [...svg.matchAll(/<filter [^>]*id="([^"]+)"/g)].map((match) => match[1]);
      const used = [...new Set([...svg.matchAll(/ filter="url\(#([^)]+)\)"/g)].map((match) => match[1]))];
      assert.deepEqual(filters, used);
    }
    assert.match(rendered.options[1]?.svg ?? '', /<filter /);
    assert.doesNotMatch(rendered.options[0]?.svg ?? '', /<filter /);
  });

  it('depends on scene and question only, never on the answer or the solution', () => {
    const withAnswer = { ...DEFINITION, answer: 2, solution: { options: [] } } as PuzzleDefinition;
    assert.deepEqual(renderPuzzle(withAnswer), renderPuzzle({ ...DEFINITION, answer: 0 } as PuzzleDefinition));
  });

  it('gives every id a prefix of its SVG, so the SVGs can share a page', () => {
    const ids = svgsOf(DEFINITION).flatMap((svg) => [...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]));
    assert.ok(ids.length > 0);
    assert.equal(new Set(ids).size, ids.length);
    for (const svg of svgsOf(DEFINITION)) {
      for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.match(svg, new RegExp(` id="${id}"`));
    }
  });

  it('writes every color as a CSS variable with a fallback, so a file shows on its own and the widget follows dark mode', () => {
    for (const svg of svgsOf(DEFINITION)) {
      for (const [variable] of svg.matchAll(/var\([^)]*\)/g)) assert.match(variable, /^var\(--[a-z0-9-]+, #[0-9a-f]{3,6}\)$/);
    }
  });

  it('draws every spiral with the gap of the whole puzzle, wide as soon as one spiral is wavy', () => {
    const spiral: Element = { ...CIRCLE, type: 'square', radius: 45, strokes: 6 };
    const definition: PuzzleDefinition = {
      ...DEFINITION,
      scene: { ...DEFINITION.scene, fields: [[[spiral], [spiral], [spiral]], [[spiral], null, [spiral]], [[spiral], [spiral], null]], options: [[{ ...spiral, lineStyle: 'wavy' }]], separations: [] },
    };
    const wide = spiralOf({ corners: 4, center: [50, 50], radius: 45, strokes: 6, gap: 8, strokeWidth: 'thin' });
    const points = /points="([^"]+)"/.exec(serialize(wide))?.[1] ?? '';
    assert.ok(points.length > 0);
    assert.ok(renderPuzzle(definition).matrix.includes(points));
  });

  it('draws every generated puzzle statically and within the size budget', () => {
    for (const { name, definition } of generated) {
      const svgs = svgsOf(definition);
      const size = svgs.reduce((sum, svg) => sum + svg.length, 0);
      assert.ok(size <= SIZE_BUDGET, `${name}: ${size} bytes`);
      for (const svg of svgs) assert.doesNotMatch(svg, /<script|<style|<text|href=|NaN|undefined/, name);
    }
  });
});
