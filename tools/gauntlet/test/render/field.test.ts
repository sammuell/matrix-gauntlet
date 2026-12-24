import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawField } from '../../src/render/field.ts';
import { GRAY, LINE_COLOR } from '../../src/render/colors.ts';
import { outlineOf, spiralOf, type Shape } from '../../src/render/shapes.ts';
import { sectorFillOf } from '../../src/render/sectors.ts';
import { separationOf } from '../../src/render/separations.ts';
import type { Element, Separation } from '../../src/scene.ts';
import type { SvgElement } from '../../src/render/svg.ts';

const SHAPE: Element = {
  region: 'whole', place: null, center: [50, 50], radius: 20, type: 'pentagon', size: 3,
  fill: 'gray', lineStyle: 'dashDot', strokeWidth: 'medium', rotation: 45,
};
const LINE: Separation = { kind: 'line', region: 'whole', from: [5, 50], to: [95, 50] };
const CONTEXT = { idPrefix: 'm-4-', spiralGap: 6, haloId: 'm-halo' };

/** The drawn elements as drawn without halo, each with the attributes its group shares with it written back. */
const elementsOf = (field: SvgElement): SvgElement[] => {
  const group = field.children.at(-1);
  return (group?.children ?? []).map((child) => {
    const { filter: _halo, ...attributes } = { ...group?.attributes, ...child.attributes };
    return { ...child, attributes };
  });
};

describe('field', () => {
  it('draws one node per element, offset by the field corner', () => {
    const field = drawField([SHAPE, { ...SHAPE, center: [20, 20] }], [], [100, 200], CONTEXT);
    assert.equal(field.attributes['transform'], 'translate(100 200)');
    assert.equal(elementsOf(field).length, 2);
  });

  it('draws the separations first, under the elements', () => {
    const field = drawField([SHAPE], [LINE], [0, 0], CONTEXT);
    assert.deepEqual(field.children[0], separationOf(LINE));
    assert.equal(field.children.length, 2);
    assert.equal(elementsOf(field).length, 1);
  });

  it('draws a shape by its corners, with its fill, line style, stroke width and rotation', () => {
    const [drawn] = elementsOf(drawField([SHAPE], [], [0, 0], CONTEXT));
    assert.deepEqual(drawn, outlineOf({ type: 'pentagon', center: [50, 50], radius: 20, fill: GRAY, lineStyle: 'dashDot', strokeWidth: 'medium', rotation: 45 }));
  });

  it('draws a dot as a filled circle without outline', () => {
    const dot: Element = { ...SHAPE, type: 'dot', radius: 4.5, fill: 'black', lineStyle: 'solid', strokeWidth: 'thin', rotation: 0 };
    const [drawn] = elementsOf(drawField([dot], [], [0, 0], CONTEXT));
    assert.deepEqual(drawn, { tag: 'circle', attributes: { cx: 50, cy: 50, r: 4.5, fill: LINE_COLOR }, children: [] });
  });

  describe('a spiral shown from a later stroke', () => {
    const square = (lineStyle: string, strokes: number, outerStroke?: number): Element =>
      ({ ...SHAPE, type: 'square', radius: 45, strokes, lineStyle, rotation: 0, ...(outerStroke === undefined ? {} : { outerStroke }) });
    const piece = (element: Element): readonly SvgElement[] => elementsOf(drawField([element], [], [0, 0], CONTEXT))[0]?.children ?? [];
    const points = (element: Element): readonly string[] => String(piece(element)[0]?.attributes['points']).split(' ');
    const wide = (element: Element): readonly string[] => String(elementsOf(drawField([element], [], [0, 0], { ...CONTEXT, spiralGap: 8 }))[0]?.children[0]?.attributes['points']).split(' ');

    it('draws strokes 3 to 6 where the full spiral has them', () => {
      assert.deepEqual(points(square('solid', 4, 3)), points(square('solid', 6)).slice(2));
    });

    it('draws the same waves as the full spiral on those strokes', () => {
      const [all, shown] = [wide(square('wavy', 6)), wide(square('wavy', 4, 3))];
      assert.deepEqual(shown, all.slice(all.length - shown.length));
    });

    it('draws the same dashed lines as the full spiral', () => {
      assert.deepEqual(piece(square('longDash', 4, 3)), piece(square('longDash', 6)).slice(2));
    });

    it('starts at stroke 1 without an outer stroke', () => {
      assert.deepEqual(points(square('solid', 6, 1)), points(square('solid', 6)));
    });

    it('rejects an outer stroke below 1 and strokes past the hole', () => {
      assert.throws(() => piece(square('solid', 4, 0)), /outer stroke/);
      assert.throws(() => piece(square('solid', 6, 20)), /strokes/);
    });
  });

  it('draws a spiral with the gap of the puzzle', () => {
    const spiral: Element = { ...SHAPE, type: 'square', radius: 45, strokes: 6, lineStyle: 'solid', rotation: 0 };
    const [drawn] = elementsOf(drawField([spiral], [], [0, 0], { ...CONTEXT, spiralGap: 8 }));
    assert.deepEqual(drawn, spiralOf({ corners: 4, center: [50, 50], radius: 45, strokes: 6, gap: 8, lineStyle: 'solid', strokeWidth: 'medium', rotation: 0 }));
  });

  it('draws a sector fill clipped by an id unique to the field and element', () => {
    const sectored: Element = { ...SHAPE, radius: 30, lineStyle: 'solid', sectors: 3, sectorStart: 2 };
    const [, drawn] = elementsOf(drawField([SHAPE, sectored], [], [0, 0], CONTEXT));
    const shape: Shape = { type: 'pentagon', center: [50, 50], radius: 30, fill: GRAY, lineStyle: 'solid', strokeWidth: 'medium', rotation: 45 };
    assert.deepEqual(drawn, sectorFillOf(shape, { sectors: 3, sectorStart: 2, pieces: 8, direction: 'clockwise' }, 'm-4-1'));
  });

  it('divides into the k pieces of the element, eighths when a stored definition names none', () => {
    const sectored: Element = { ...SHAPE, type: 'circle', radius: 30, lineStyle: 'solid', sectors: 1, sectorStart: 0 };
    const pieceCount = (element: Element): number => elementsOf(drawField([element], [], [0, 0], CONTEXT))[0]?.children[1]?.children[0]?.children.length ?? 0;
    assert.equal(pieceCount({ ...sectored, sectorPieces: 5 }), 5);
    assert.equal(pieceCount(sectored), 8);
  });

  it('fills in the direction of the element, clockwise when a stored definition names none', () => {
    const sectored: Element = { ...SHAPE, radius: 30, lineStyle: 'solid', sectors: 3, sectorStart: 2 };
    const shape: Shape = { type: 'pentagon', center: [50, 50], radius: 30, fill: GRAY, lineStyle: 'solid', strokeWidth: 'medium', rotation: 45 };
    const [, drawn] = elementsOf(drawField([SHAPE, { ...sectored, sectorDirection: 'counterclockwise' }], [], [0, 0], CONTEXT));
    assert.deepEqual(drawn, sectorFillOf(shape, { sectors: 3, sectorStart: 2, pieces: 8, direction: 'counterclockwise' }, 'm-4-1'));
  });

  it('draws the halo on every element that carries it, and on nothing else', () => {
    const dot: Element = { ...SHAPE, type: 'dot', radius: 4.5, fill: 'black', halo: true };
    const field = drawField([{ ...SHAPE, sectors: 3, sectorStart: 0, radius: 30 }, { ...SHAPE, halo: true }, dot], [LINE], [0, 0], CONTEXT);
    const group = field.children.at(-1);
    assert.deepEqual(group?.children.map((child) => child.attributes['filter']), [undefined, 'url(#m-halo)', 'url(#m-halo)']);
    assert.equal(group?.attributes['filter'], undefined);
    assert.equal(field.children[0]?.attributes['filter'], undefined);
  });

  it('draws an element without fill as a bare outline', () => {
    const [drawn] = elementsOf(drawField([{ ...SHAPE, fill: 'none' }], [], [0, 0], CONTEXT));
    assert.deepEqual(drawn, outlineOf({ type: 'pentagon', center: [50, 50], radius: 20, fill: 'none', lineStyle: 'dashDot', strokeWidth: 'medium', rotation: 45 }));
  });

  it('refuses an unknown shape or fill, since definitions are read from JSON', () => {
    assert.throws(() => drawField([{ ...SHAPE, type: 'star' }], [], [0, 0], CONTEXT), /star/);
    assert.throws(() => drawField([{ ...SHAPE, fill: 'red' }], [], [0, 0], CONTEXT), /red/);
  });
});

describe('a stroke in a field', () => {
  it('draws a stroke element as one black line between its ends', () => {
    const stroke: Element = { ...SHAPE, type: 'stroke', fill: 'none', lineStyle: 'solid', strokeWidth: 'medium', rotation: 0, center: [50, 27.5], radius: 45, ends: [[5, 27.5], [95, 27.5]] };
    const [drawn] = elementsOf(drawField([stroke], [], [0, 0], CONTEXT));
    assert.deepEqual(drawn, { tag: 'line', attributes: { x1: 5, y1: 27.5, x2: 95, y2: 27.5, stroke: LINE_COLOR, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, children: [] });
  });
});
