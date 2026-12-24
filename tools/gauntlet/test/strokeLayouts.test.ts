import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STROKE_BOX_SIDE } from '../src/legibility.ts';
import { isStrokeLayout, LAYOUT_NAMES, layoutOf, PLACE_LAYOUT_NAMES, STROKE_LAYOUT_NAMES, type LayoutName, type Segment } from '../src/layouts.ts';

const segmentsOf = (name: LayoutName): readonly Segment[] => layoutOf(name).segments ?? [];
const symmetriesOf = (name: LayoutName): readonly string[] => layoutOf(name).symmetries.map((symmetry) => symmetry.name);

/** A third of the way along a segment: an interior point no crossing of these layouts falls on. */
const between = ([[x1, y1], [x2, y2]]: Segment, share: number): readonly [number, number] => [x1 + (x2 - x1) * share, y1 + (y2 - y1) * share];

function liesOn([x, y]: readonly [number, number], [[x1, y1], [x2, y2]]: Segment): boolean {
  const cross = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
  const inside = Math.min(x1, x2) - 1e-9 <= x && x <= Math.max(x1, x2) + 1e-9 && Math.min(y1, y2) - 1e-9 <= y && y <= Math.max(y1, y2) + 1e-9;
  return Math.abs(cross) < 1e-9 && inside;
}

describe('stroke layouts', () => {
  it('has rays, square block and diagonal box, apart from the place layouts', () => {
    assert.deepEqual(STROKE_LAYOUT_NAMES, ['rays', 'squareBlock', 'diagonalBox']);
    for (const name of STROKE_LAYOUT_NAMES) {
      assert.equal(isStrokeLayout(name), true);
      assert.equal(PLACE_LAYOUT_NAMES.includes(name), false);
    }
  });

  it('has one segment per place: 8, 12 and 8', () => {
    assert.deepEqual(STROKE_LAYOUT_NAMES.map((name) => [layoutOf(name).size, segmentsOf(name).length]), [[8, 8], [12, 12], [8, 8]]);
  });

  it('runs the rays from the center, clockwise from the top in steps of 45°', () => {
    const angles = segmentsOf('rays').map(([from, [x, y]]) => {
      assert.deepEqual(from, [0, 0]);
      assert.ok(Math.abs(Math.hypot(x, y) - 1) < 1e-9);
      return Math.round((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
    });
    assert.deepEqual(angles, [0, 45, 90, 135, 180, 225, 270, 315]);
  });

  it('orders the square block: horizontal edges by row, then vertical edges by row', () => {
    const edges = segmentsOf('squareBlock');
    assert.deepEqual(edges.slice(0, 2), [[[-1, -1], [0, -1]], [[0, -1], [1, -1]]]);
    assert.deepEqual(edges.slice(6, 9), [[[-1, -1], [-1, 0]], [[0, -1], [0, 0]], [[1, -1], [1, 0]]]);
    assert.ok(edges.slice(0, 6).every(([[, y1], [, y2]]) => y1 === y2));
    assert.ok(edges.slice(6).every(([[x1], [x2]]) => x1 === x2));
  });

  it('draws the diagonal box twice as wide as high: four sides, then the V and the mirrored V', () => {
    const lines = segmentsOf('diagonalBox');
    assert.deepEqual(lines.slice(0, 4), [[[-1, -0.5], [1, -0.5]], [[1, -0.5], [1, 0.5]], [[-1, 0.5], [1, 0.5]], [[-1, -0.5], [-1, 0.5]]]);
    assert.deepEqual(lines.slice(4), [[[-1, -0.5], [0, 0.5]], [[0, 0.5], [1, -0.5]], [[-1, 0.5], [0, -0.5]], [[0, -0.5], [1, 0.5]]]);
  });

  it('derives the symmetries from the segments', () => {
    const all = ['rotate90', 'rotate180', 'rotate270', 'mirrorLeftRight', 'mirrorTopBottom', 'mirrorDiagonal', 'mirrorAntiDiagonal'];
    assert.deepEqual(symmetriesOf('rays'), all);
    assert.deepEqual(symmetriesOf('squareBlock'), all);
    assert.deepEqual(symmetriesOf('diagonalBox'), ['rotate180', 'mirrorLeftRight', 'mirrorTopBottom']);
    // Mirroring left to right swaps the two strokes of the V.
    const mirror = layoutOf('diagonalBox').symmetries.find((symmetry) => symmetry.name === 'mirrorLeftRight');
    assert.deepEqual(mirror?.permutation.slice(4, 6), [5, 4]);
  });

  it('has no two strokes along the same stretch, so no two sets of strokes look the same', () => {
    for (const name of STROKE_LAYOUT_NAMES) {
      const segments = segmentsOf(name);
      for (const [index, segment] of segments.entries()) {
        for (const [other, on] of segments.entries()) {
          if (index !== other) assert.equal(liesOn(between(segment, 1 / 3), on) && liesOn(between(segment, 2 / 3), on), false, `${name} ${index} on ${other}`);
        }
      }
    }
  });

  it('puts the points on the segment middles, spread over the box, without divider', () => {
    for (const name of STROKE_LAYOUT_NAMES) {
      const { points, spread, divider } = layoutOf(name);
      assert.deepEqual(points, segmentsOf(name).map(([[x1, y1], [x2, y2]]) => [(x1 + x2) / 2, (y1 + y2) / 2]));
      assert.equal(spread, 'box');
      assert.equal(divider, null);
    }
  });

  it('names the groups of strokes a player may count', () => {
    assert.deepEqual(layoutOf('rays').regions, {});
    assert.deepEqual(layoutOf('squareBlock').regions, { horizontal: [0, 1, 2, 3, 4, 5], vertical: [6, 7, 8, 9, 10, 11] });
    assert.deepEqual(layoutOf('diagonalBox').regions, { sides: [0, 1, 2, 3], diagonals: [4, 5, 6, 7] });
  });

  it('gives no other layout segments', () => {
    for (const name of LAYOUT_NAMES) if (!isStrokeLayout(name)) assert.equal(layoutOf(name).segments, null, name);
  });
});

describe('the margin of a stroke figure', () => {
  it('keeps every layout clear of the frame: 8 px or more, 10 px for the diagonal box with its long sides', () => {
    const margin = (name: (typeof STROKE_LAYOUT_NAMES)[number]) => (100 - STROKE_BOX_SIDE[name]) / 2;
    for (const name of STROKE_LAYOUT_NAMES) assert.ok(margin(name) >= 8, name);
    assert.equal(margin('diagonalBox'), 10);
  });
});
