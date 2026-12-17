import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawMatrix } from '../../src/render/matrix.ts';
import { drawField } from '../../src/render/field.ts';
import { serialize, type SvgElement } from '../../src/render/svg.ts';
import type { Element, Picture, Scene } from '../../src/scene.ts';

const CIRCLE: Element = {
  region: 'whole', place: null, center: [50, 50], radius: 20, type: 'circle', size: 3,
  fill: 'white', lineStyle: 'solid', strokeWidth: 'thin', rotation: 0,
};
const field: Picture = [CIRCLE];
const SCENE: Scene = {
  fields: [[field, field, null], [field, null, field], [field, field, field]],
  options: [field],
  separations: [{ kind: 'line', region: 'whole', from: [5, 50], to: [95, 50] }],
};
const QUESTION = { row: 0, column: 2 };
const CONTEXT = { idPrefix: 'm-', spiralGap: 6 };

const fieldsOf = (matrix: SvgElement): SvgElement[] => matrix.children.filter((child) => child.tag === 'g');
const withQuestion = (node: SvgElement): boolean => node.children.some((child) => child.attributes['data-question'] !== undefined);
const withHatching = (node: SvgElement): boolean => node.children.some((child) => String(child.attributes['fill']).startsWith('url(#m-hatching'));

describe('matrix', () => {
  const matrix = drawMatrix(SCENE, QUESTION, CONTEXT);

  it('is an SVG of 300 × 300 px', () => {
    assert.equal(matrix.tag, 'svg');
    assert.equal(matrix.attributes['width'], 300);
    assert.equal(matrix.attributes['height'], 300);
    assert.equal(matrix.attributes['xmlns'], 'http://www.w3.org/2000/svg');
  });

  it('draws 9 fields, row by row, each with a frame', () => {
    const fields = fieldsOf(matrix);
    assert.equal(fields.length, 9);
    assert.deepEqual(fields.map((node) => node.attributes['transform']), [
      'translate(0 0)', 'translate(100 0)', 'translate(200 0)',
      'translate(0 100)', 'translate(100 100)', 'translate(200 100)',
      'translate(0 200)', 'translate(100 200)', 'translate(200 200)',
    ]);
    for (const node of fields) assert.equal(node.children.at(-1)?.tag, 'rect');
  });

  it('draws the scene of every shown field as drawField does, with ids per field', () => {
    const [first] = fieldsOf(matrix);
    const expected = drawField(field, SCENE.separations, [0, 0], { ...CONTEXT, idPrefix: 'm-0-', haloId: 'm-halo' });
    assert.deepEqual(first?.children.slice(0, -1), expected.children);
  });

  it('puts the "?" only on the question field, and hatches only the hidden field', () => {
    const fields = fieldsOf(matrix);
    assert.deepEqual(fields.map(withQuestion), [false, false, true, false, false, false, false, false, false]);
    assert.deepEqual(fields.map(withHatching), [false, false, false, false, true, false, false, false, false]);
  });

  it('draws the "?" as a fixed path, so it looks the same in every viewer', () => {
    const question = fieldsOf(matrix)[2]?.children.find((child) => child.attributes['data-question'] !== undefined);
    assert.doesNotMatch(serialize(question ?? matrix), /<text/);
  });

  it('defines the hatching once, with an id of the matrix, and only when a field is hidden', () => {
    assert.equal((serialize(matrix).match(/<pattern /g) ?? []).length, 1);
    const shown: Scene = { ...SCENE, fields: [[field, field, null], [field, field, field], [field, field, field]] };
    assert.doesNotMatch(serialize(drawMatrix(shown, QUESTION, CONTEXT)), /<pattern /);
  });

  it('defines the halo once, with an id of the matrix, and only when an element carries it', () => {
    assert.doesNotMatch(serialize(matrix), /<filter /);
    const haloed: Picture = [{ ...CIRCLE, halo: true }];
    const withHalo: Scene = { ...SCENE, fields: [[field, haloed, null], [field, null, haloed], [field, field, field]] };
    assert.equal((serialize(drawMatrix(withHalo, QUESTION, CONTEXT)).match(/<filter [^>]*id="m-halo"/g) ?? []).length, 1);
  });
});
