import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../../src/generator/generate.ts';
import { renderPuzzle } from '../../src/render/renderPuzzle.ts';
import { renderSolvedMatrix } from '../../src/render/solvedMatrix.ts';
import { SOLUTION_COLOR } from '../../src/render/colors.ts';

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

  it('draws the hidden field and the solution', () => {
    const shown = renderPuzzle(definition).matrix;
    assert.ok(svg.length > shown.length);
  });

  it('uses ids of its own, so it can share a page with the puzzle', () => {
    const shared = [...idsOf(svg)].filter((id) => idsOf(renderPuzzle(definition).matrix).has(id));
    assert.deepEqual(shared, []);
  });

  it('gives the same text for the same input', () => {
    assert.equal(renderSolvedMatrix(definition, solvedFields), svg);
  });
});
