/** The pictures of every field, the "?" field and the hidden field included, for the solved matrix. */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/generator/generate.ts';
import { samePosition, ALL_POSITIONS, valueAt } from '../src/matrix.ts';

// Level VI, seed 0 draws a hidden field (the pool export of slice 1).
const generated = generate({ level: 6, seed: 0 });
const { scene, solvedFields, puzzle } = generated;

describe('solved fields', () => {
  it('belongs to a puzzle with a hidden field', () => {
    assert.equal(puzzle.hidden.length, 1);
  });

  it('draws the "?" field as the solution option shows it', () => {
    assert.deepEqual(valueAt(solvedFields, puzzle.question), scene.options[puzzle.answer]);
  });

  it('draws the hidden field', () => {
    const hidden = puzzle.hidden[0];
    assert.ok(hidden !== undefined);
    assert.ok(valueAt(solvedFields, hidden).length > 0);
  });

  it('draws every shown field as the scene does', () => {
    for (const position of ALL_POSITIONS) {
      const shown = scene.fields[position.row]?.[position.column];
      if (shown !== null) assert.deepEqual(valueAt(solvedFields, position), shown);
      else assert.ok(samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position)));
    }
  });

  it('leaves the "?" field and the hidden field blank in the scene', () => {
    const blank = ALL_POSITIONS.filter((position) => scene.fields[position.row]?.[position.column] === null);
    assert.deepEqual(blank, ALL_POSITIONS.filter((position) => [puzzle.question, ...puzzle.hidden].some((other) => samePosition(other, position))));
    assert.equal(blank.length, 2);
  });
});

describe('figures of the layers', () => {
  it('gives one figure per layer, on the region the layer is drawn in', () => {
    assert.equal(generated.figures.length, generated.blueprint.layers.length);
    const regions = new Set(scene.options.flat().map((element) => element.region));
    for (const figure of generated.figures) assert.ok(regions.has(figure.region), figure.region);
  });
});
