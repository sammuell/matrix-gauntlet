import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../../src/generator/generate.ts';
import { renderPuzzle } from '../../src/render/renderPuzzle.ts';
import { renderSolvedMatrix } from '../../src/render/solvedMatrix.ts';
import { SOLUTION_COLOR } from '../../src/render/colors.ts';
import { ALL_POSITIONS, samePosition, type Position } from '../../src/matrix.ts';
import type { Element } from '../../src/scene.ts';

// Level VI, seed 0 draws a hidden field (the pool export of slice 1).
const { scene, puzzle, solvedFields } = generate({ level: 6, seed: 0 });
const definition = { scene, question: puzzle.question };
const svg = renderSolvedMatrix(definition, solvedFields);

const idsOf = (text: string): Set<string> => new Set([...text.matchAll(/\bid="([^"]*)"/g)].map(([, id]) => id ?? ''));

describe('solved matrix', () => {
  it('draws no "?"', () => {
    assert.doesNotMatch(svg, /data-question/);
  });

  it('frames the "?" field in the solution color', () => {
    assert.ok(svg.includes(`stroke="${SOLUTION_COLOR}"`));
  });

  it('marks the hidden field by a hatching band along its frame, not over its content', () => {
    assert.match(svg, /<rect[^>]*fill="none"[^>]*stroke="url\(#[^)]*hatching\)"/);
    assert.doesNotMatch(svg, /fill="url\(#[^)]*hatching\)"/);
  });

  it('draws the hidden field and the solution from the solved fields', () => {
    const hidden = ALL_POSITIONS.find((position) => scene.fields[position.row]?.[position.column] === null && !samePosition(position, puzzle.question));
    assert.ok(hidden !== undefined);
    // A circle no generated scene has, one per blank field, so each can be found in the drawing.
    const marker = (x: number): Element => ({ region: 'whole', type: 'circle', size: 1, rotation: 0, center: [x, 17], radius: 5, fill: 'white', lineStyle: 'solid', strokeWidth: 'thin', place: null });
    const marked = solvedFields.map((row, rowIndex) => row.map((picture, column) => {
      if (rowIndex === hidden.row && column === hidden.column) return [marker(13)];
      return samePosition({ row: rowIndex, column } as Position, puzzle.question) ? [marker(19)] : picture;
    })) as unknown as typeof solvedFields;
    const drawn = renderSolvedMatrix(definition, marked);
    for (const x of [13, 19]) assert.match(drawn, new RegExp(`transform="translate\\(${x} 17\\)"`));
  });

  it('uses ids of its own, so it can share a page with the puzzle', () => {
    const shared = [...idsOf(svg)].filter((id) => idsOf(renderPuzzle(definition).matrix).has(id));
    assert.deepEqual(shared, []);
  });

  it('gives the same text for the same input', () => {
    assert.equal(renderSolvedMatrix(definition, solvedFields), svg);
  });
});
