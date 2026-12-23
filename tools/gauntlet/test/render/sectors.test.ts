import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sectorFillOf, type SectorDirection } from '../../src/render/sectors.ts';
import { LINE_COLOR, WHITE } from '../../src/render/colors.ts';
import { outlineOf, type Point, type Shape } from '../../src/render/shapes.ts';
import type { SvgElement } from '../../src/render/svg.ts';

const SQUARE: Shape = { type: 'square', center: [50, 50], radius: 30 };
const CLIP_ID = 'm-clip-1';

const childrenOf = (node: SvgElement | undefined): SvgElement[] => node?.children ?? [];
const EIGHTHS = 8;
const partsOf = (shape: Shape, sectors: number, sectorStart: number, division = EIGHTHS, direction: SectorDirection = 'clockwise') => {
  const [clip, clipped, outline] = sectorFillOf(shape, { sectors, sectorStart, pieces: division, direction }, CLIP_ID).children;
  const [pieces, dividingLines] = childrenOf(clipped);
  return { clip, clipped, pieces: childrenOf(pieces), dividingLines, outline };
};
const filledPieces = (sectors: number, sectorStart: number): number[] =>
  partsOf(SQUARE, sectors, sectorStart).pieces.flatMap((piece, index) => (piece.attributes['fill'] === LINE_COLOR ? [index] : []));
/** Corner points of a piece, from its path "Mx,yLx,yLx,yLx,yZ". */
const cornersOf = (piece: SvgElement | undefined): Point[] =>
  String(piece?.attributes['d']).slice(1, -1).split('L').map((point) => point.split(',').map(Number) as Point);

/** How far an outline reaches from its center, in radii. */
const OUTLINE_REACH = 1;
/** Whether a point lies inside a polygon: a ray to the right crosses its edges an odd number of times. */
function contains(polygon: readonly Point[], [x, y]: Point): boolean {
  let inside = false;
  polygon.forEach(([ax, ay], index) => {
    const [bx, by] = polygon[(index + 1) % polygon.length] as Point;
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside;
  });
  return inside;
}

/** The angle of a point seen from the center, in whole degrees clockwise from the top. */
const degreesFrom = ([cx, cy]: Point, [x, y]: Point): number => Math.round(((Math.atan2(x - cx, cy - y) * 180) / Math.PI + 360) % 360);

describe('sector fill of the triangle', () => {
  const TRIANGLE: Shape = { type: 'triangle', center: [50, 50], radius: 30 };
  const startsOf = (pieces: number, rotation = 0): number[] =>
    partsOf({ ...TRIANGLE, rotation }, 1, 0, pieces).pieces.map((piece) => degreesFrom(TRIANGLE.center, cornersOf(piece)[1] as Point));

  it('divides into 3 pieces through its corners', () => {
    assert.deepEqual(startsOf(3), [0, 130, 230]);
  });

  it('divides into 6 pieces through its corners and the middles of its sides', () => {
    assert.deepEqual(startsOf(6), [0, 65, 130, 180, 230, 295]);
  });

  it('divides into pieces of equal angle for every other division', () => {
    for (const pieces of [2, 4, 5, 8]) {
      assert.deepEqual(startsOf(pieces), Array.from({ length: pieces }, (_unused, index) => Math.round((360 * index) / pieces)), `${pieces}`);
    }
  });

  it('turns the boundaries with the shape and ends each piece where the next begins', () => {
    assert.deepEqual(startsOf(3, 90), [90, 220, 320]);
    const { pieces } = partsOf(TRIANGLE, 1, 0, 6);
    pieces.forEach((piece, index) => assert.deepEqual(cornersOf(piece)[3], cornersOf(pieces[(index + 1) % 6])[1], `piece ${index}`));
  });

  it('draws its dividing lines to the same boundaries', () => {
    const lines = childrenOf(partsOf(TRIANGLE, 0, 0, 6).dividingLines)[0];
    const ends = String(lines?.attributes['d']).split('M').filter(Boolean).map((line) => line.split('L')[1]?.split(',').map(Number) as Point);
    assert.deepEqual(ends.map((end) => degreesFrom(TRIANGLE.center, end)), [0, 65, 130, 180, 230, 295]);
  });
});

describe('sector fill', () => {
  it('divides the shape into 8 pieces', () => {
    assert.equal(partsOf(SQUARE, 3, 0).pieces.length, 8);
  });

  it('fills `sectors` pieces, starting at piece `sectorStart`, the rest white', () => {
    assert.deepEqual(filledPieces(3, 2), [2, 3, 4]);
    const { pieces } = partsOf(SQUARE, 3, 2);
    assert.equal(pieces[0]?.attributes['fill'], WHITE);
  });

  it('fills counterclockwise from the start piece when the layer runs that way', () => {
    const filled = (sectors: number, sectorStart: number): number[] =>
      partsOf(SQUARE, sectors, sectorStart, EIGHTHS, 'counterclockwise').pieces.flatMap((piece, index) => (piece.attributes['fill'] === LINE_COLOR ? [index] : []));
    assert.deepEqual(filled(3, 2), [0, 1, 2]);
    assert.deepEqual(filled(3, 0), [0, 6, 7]);
    assert.throws(() => sectorFillOf(SQUARE, { sectors: 1, sectorStart: 0, pieces: 8, direction: 'up' as SectorDirection }, CLIP_ID), /runs clockwise or counterclockwise/);
  });

  it('wraps around past the last piece', () => {
    assert.deepEqual(filledPieces(4, 6), [0, 1, 6, 7]);
  });

  it('fills all 8 pieces and a single one', () => {
    assert.deepEqual(filledPieces(8, 5), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(filledPieces(1, 7), [7]);
  });

  it('counts pieces clockwise from the top', () => {
    const [center, top, , next] = cornersOf(partsOf(SQUARE, 1, 0).pieces[0]) as [Point, Point, Point, Point];
    assert.ok(Math.abs(top[0] - center[0]) < 0.1 && top[1] < center[1], 'piece 0 starts straight up');
    assert.ok(next[0] > center[0] && next[1] < center[1], 'piece 0 ends up and to the right');
  });

  it('starts every piece at the center of the shape, the center of its circumcircle', () => {
    const triangle: Shape = { type: 'triangle', center: [50, 50], radius: 30 };
    const [x, y] = triangle.center;
    for (const piece of partsOf(triangle, 2, 0).pieces) {
      const [corner] = cornersOf(piece) as [Point];
      assert.ok(Math.hypot(corner[0] - x, corner[1] - y) < 0.1);
    }
  });

  it('reaches past the outline, so the clip and not the piece gives the edge', () => {
    const wavy: Shape = { ...SQUARE, lineStyle: 'wavy' };
    const [x, y] = wavy.center;
    for (const piece of partsOf(wavy, 8, 0).pieces) {
      for (const [px, py] of cornersOf(piece).slice(1)) assert.ok(Math.hypot(px - x, py - y) > wavy.radius * 1.5);
    }
  });

  it('covers its whole share of the shape with every piece, halves and thirds included', () => {
    const shape: Shape = { type: 'triangle', center: [50, 50], radius: 30, rotation: 45, lineStyle: 'wavy' };
    const [x, y] = shape.center;
    for (let division = 2; division <= EIGHTHS; division += 1) {
      for (const piece of partsOf(shape, 1, 0, division).pieces) {
        const corners = cornersOf(piece);
        const start = corners[1] as Point;
        const middle = Math.atan2(start[1] - y, start[0] - x) + Math.PI / division;
        const reach = shape.radius * OUTLINE_REACH;
        const point: Point = [x + reach * Math.cos(middle), y + reach * Math.sin(middle)];
        assert.ok(contains(corners, point), `${division} pieces`);
      }
    }
  });

  it('clips pieces and dividing lines by a copy of the outline', () => {
    const shape: Shape = { type: 'pentagon', center: [30, 70], radius: 25, rotation: 45, lineStyle: 'zigzag' };
    const { clip, clipped } = partsOf(shape, 2, 1);
    const outline = outlineOf(shape);
    assert.equal(clip?.tag, 'clipPath');
    assert.equal(clip?.attributes['id'], CLIP_ID);
    assert.deepEqual(clip?.children[0]?.attributes, { d: outline.attributes['d'], transform: outline.attributes['transform'] });
    assert.equal(clipped?.attributes['clip-path'], `url(#${CLIP_ID})`);
  });

/** The directions of the dividing lines in one color, as line indexes clockwise from the top: line k precedes piece k. */
const linesIn = (color: string, sectors: number, sectorStart: number): number[] => {
  const path = childrenOf(partsOf(SQUARE, sectors, sectorStart).dividingLines).find((line) => line.attributes['stroke'] === color);
  const segments = path === undefined ? [] : String(path.attributes['d']).split('M').filter(Boolean);
  return segments.map((segment) => {
    const [[cx, cy], [x, y]] = segment.split('L').map((point) => point.split(',').map(Number)) as [Point, Point];
    return Math.round(((Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90 + 360) % 360 / 45) % 8;
  }).sort((a, b) => a - b);
};

  it('draws thin dividing lines from the center in all 8 directions', () => {
    const { dividingLines } = partsOf(SQUARE, 3, 0);
    assert.equal(dividingLines?.attributes['stroke-width'], 1);
    assert.deepEqual([...linesIn(LINE_COLOR, 3, 0), ...linesIn(WHITE, 3, 0)].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('draws a line between two filled pieces in the surface color, so it shows on black too', () => {
    assert.deepEqual(linesIn(WHITE, 3, 2), [3, 4]);
    assert.deepEqual(linesIn(LINE_COLOR, 3, 2), [0, 1, 2, 5, 6, 7]);
    assert.deepEqual(linesIn(WHITE, 8, 0), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(linesIn(WHITE, 0, 0), []);
  });

  it('draws the outline on top, unfilled, so the pieces show through', () => {
    const shape: Shape = { ...SQUARE, lineStyle: 'dashDot', strokeWidth: 'thick' };
    const { outline } = partsOf(shape, 3, 0);
    assert.deepEqual(outline, { ...outlineOf(shape), attributes: { ...outlineOf(shape).attributes, fill: 'none' } });
  });

  it('fills no piece at 0 sectors and still draws the dividing lines, like every divided figure (IX/15)', () => {
    const { pieces, dividingLines } = partsOf(SQUARE, 0, 0);
    assert.deepEqual(filledPieces(0, 0), []);
    assert.equal(pieces.length, 8);
    assert.deepEqual(linesIn(LINE_COLOR, 0, 0), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.equal(dividingLines?.tag, 'g');
  });

  it('refuses filled sectors outside 0–k and a start outside 0–k−1, since definitions are read from JSON', () => {
    for (const [sectors, sectorStart] of [[-1, 0], [9, 0], [2.5, 0], [3, 8], [3, -1], [3, 1.5]] as const) {
      assert.throws(() => sectorFillOf(SQUARE, { sectors, sectorStart, pieces: EIGHTHS, direction: 'clockwise' }, CLIP_ID), /sector/i, `${sectors} from ${sectorStart}`);
    }
    assert.throws(() => sectorFillOf(SQUARE, { sectors: 4, sectorStart: 0, pieces: 3, direction: 'clockwise' }, CLIP_ID), /sector/i);
    assert.throws(() => sectorFillOf(SQUARE, { sectors: 1, sectorStart: 3, pieces: 3, direction: 'clockwise' }, CLIP_ID), /sector/i);
  });

  it('divides the shape into k pieces, 2 to 8', () => {
    for (const pieces of [2, 3, 5, 7]) assert.equal(partsOf(SQUARE, 1, 0, pieces).pieces.length, pieces);
    for (const pieces of [1, 9, 2.5]) assert.throws(() => sectorFillOf(SQUARE, { sectors: 1, sectorStart: 0, pieces, direction: 'clockwise' }, CLIP_ID), /pieces/, String(pieces));
  });

  /** The direction of the first boundary of piece 0, in degrees clockwise from the top. */
  const startAngle = (shape: Shape, pieces: number): number => {
    const [center, start] = cornersOf(partsOf(shape, 1, 0, pieces).pieces[0]) as [Point, Point];
    return Math.round(((Math.atan2(start[1] - center[1], start[0] - center[0]) * 180) / Math.PI + 90 + 360) % 360);
  };

  it('turns the pieces with the shape: piece 0 starts at the top of the shape', () => {
    assert.equal(startAngle({ type: 'circle', center: [50, 50], radius: 30, rotation: 90 }, 3), 90);
    assert.equal(startAngle({ type: 'circle', center: [50, 50], radius: 30 }, 3), 0);
  });

  it('runs the dividing lines through the corners when k equals them, piece 0 from the first corner clockwise from the top', () => {
    assert.equal(startAngle(SQUARE, 4), 45);
    assert.equal(startAngle({ type: 'pentagon', center: [50, 50], radius: 30 }, 5), 0);
    assert.equal(startAngle({ type: 'square', center: [50, 50], radius: 30, rotation: 90 }, 4), 135);
    assert.equal(startAngle(SQUARE, 5), 0);
  });
});
