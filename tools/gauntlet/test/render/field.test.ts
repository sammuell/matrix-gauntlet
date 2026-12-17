import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawField } from '../../src/render/field.ts';
import { GRAY, LINE_COLOR } from '../../src/render/colors.ts';
import { outlineOf, spiralOf, type Shape } from '../../src/render/shapes.ts';
import { sectorFillOf } from '../../src/render/sectors.ts';
import { separationOf } from '../../src/render/separations.ts';
import type { Element, Separation } from '../../src/scene.ts';

const SHAPE: Element = {
  region: 'whole', place: null, center: [50, 50], radius: 20, type: 'pentagon', size: 3,
  fill: 'gray', lineStyle: 'dashDot', strokeWidth: 'medium', rotation: 45,
};
const LINE: Separation = { kind: 'line', region: 'whole', from: [5, 50], to: [95, 50] };
const CONTEXT = { idPrefix: 'm-4-', spiralGap: 6 };

describe('field', () => {
  it('draws one node per element, offset by the field corner', () => {
    const field = drawField([SHAPE, { ...SHAPE, center: [20, 20] }], [], [100, 200], CONTEXT);
    assert.equal(field.attributes['transform'], 'translate(100 200)');
    assert.equal(field.children.length, 2);
  });

  it('draws the separations first, under the elements', () => {
    const field = drawField([SHAPE], [LINE], [0, 0], CONTEXT);
    assert.deepEqual(field.children[0], separationOf(LINE));
    assert.equal(field.children.length, 2);
  });

  it('draws a shape by its corners, with its fill, line style, stroke width and rotation', () => {
    const [drawn] = drawField([SHAPE], [], [0, 0], CONTEXT).children;
    assert.deepEqual(drawn, outlineOf({ type: 5, center: [50, 50], radius: 20, fill: GRAY, lineStyle: 'dashDot', strokeWidth: 'medium', rotation: 45 }));
  });

  it('draws a dot as a filled circle without outline', () => {
    const dot: Element = { ...SHAPE, type: 'dot', radius: 4.5, fill: 'black', lineStyle: 'solid', strokeWidth: 'thin', rotation: 0 };
    const [drawn] = drawField([dot], [], [0, 0], CONTEXT).children;
    assert.deepEqual(drawn, { tag: 'circle', attributes: { cx: 50, cy: 50, r: 4.5, fill: LINE_COLOR }, children: [] });
  });

  it('draws a spiral with the gap of the puzzle', () => {
    const spiral: Element = { ...SHAPE, type: 'square', radius: 45, strokes: 6, lineStyle: 'solid', rotation: 0 };
    const [drawn] = drawField([spiral], [], [0, 0], { ...CONTEXT, spiralGap: 8 }).children;
    assert.deepEqual(drawn, spiralOf({ corners: 4, center: [50, 50], radius: 45, strokes: 6, gap: 8, lineStyle: 'solid', strokeWidth: 'medium', rotation: 0 }));
  });

  it('draws a sector fill clipped by an id unique to the field and element', () => {
    const sectored: Element = { ...SHAPE, radius: 30, lineStyle: 'solid', sectors: 3, sectorStart: 2 };
    const [, drawn] = drawField([SHAPE, sectored], [], [0, 0], CONTEXT).children;
    const shape: Shape = { type: 5, center: [50, 50], radius: 30, fill: GRAY, lineStyle: 'solid', strokeWidth: 'medium', rotation: 45 };
    assert.deepEqual(drawn, sectorFillOf(shape, { sectors: 3, sectorStart: 2 }, 'm-4-1'));
  });

  it('counts sector pieces from the top of the field, whatever the rotation of the shape', () => {
    const sectored: Element = { ...SHAPE, type: 'circle', radius: 30, lineStyle: 'solid', sectors: 1, sectorStart: 0 };
    const [turned] = drawField([sectored], [], [0, 0], CONTEXT).children;
    const [upright] = drawField([{ ...sectored, rotation: 0 }], [], [0, 0], CONTEXT).children;
    const pieces = (node: typeof turned) => node?.children[1]?.children[0];
    assert.deepEqual(pieces(turned), pieces(upright));
  });

  it('refuses an unknown shape or fill, since definitions are read from JSON', () => {
    assert.throws(() => drawField([{ ...SHAPE, type: 'star' }], [], [0, 0], CONTEXT), /star/);
    assert.throws(() => drawField([{ ...SHAPE, fill: 'red' }], [], [0, 0], CONTEXT), /red/);
  });
});
