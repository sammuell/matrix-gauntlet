import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countAsDots, innerFitsSpiralHole, spiralHoleRadius, isConfusable, isLegibleSize, maxSectorPieces, MIN_ARROW_RADIUS, MIN_DART_RADIUS, lineStylesThatFit, MIN_DOT_RADIUS, MIN_RADIUS, minimumRadius, outerShapeAllowed, SPIRAL_MAX_EXTENT, SPIRAL_FULL_RADIUS, SPIRAL_STROKE_CAPS, spiralMaxStrokes, spiralGap, spiralHoldsInnerFigure, spiralLineStyleAllowed, spiralStrokeWidthAllowed, MIN_STROKE_SPACING, STROKE_BOX_SIDE, STROKE_FIGURE_WIDTH, strokesTellApart, MIN_RAY_LENGTH } from '../src/legibility.ts';
import { layoutOf, STROKE_LAYOUT_NAMES } from '../src/layouts.ts';
import { boxAround } from '../src/generator/fieldGeometry.ts';
import { strokeEnds } from '../src/generator/strokeElements.ts';
import { cornersOf, spiralOf, type ShapeType, type SpiralCorners } from '../src/render/shapes.ts';

/** The finest step a scene draws: radii are rounded to a tenth of a pixel. */
const PX = 0.1;

function shape(overrides: Partial<Parameters<typeof minimumRadius>[0]> = {}): Parameters<typeof minimumRadius>[0] {
  return { type: 'circle', lineStyle: 'solid', strokeWidth: 'thin', ...overrides };
}

/** The smallest radius that passes is the limit; a tenth of a pixel less fails. */
function assertLimit(limit: number, element: Parameters<typeof minimumRadius>[0]): void {
  assert.equal(minimumRadius(element), limit);
  assert.equal(isLegibleSize({ ...element, radius: limit }), true, 'smallest case passes');
  assert.equal(isLegibleSize({ ...element, radius: limit - PX }), false, 'largest failing case fails');
}

describe('legibility limits', () => {
  it('gives every shape at least 7 px', () => {
    assertLimit(7, shape());
    assertLimit(7, shape({ type: 'triangle', strokeWidth: 'medium' }));
  });

  it('gives a thick solid shape 16 px', () => {
    assertLimit(16, shape({ strokeWidth: 'thick' }));
  });

  it('gives dashed and dotted shapes 16 px, thick ones 26 px', () => {
    for (const lineStyle of ['longDash', 'shortDash', 'dashDot', 'dotted']) {
      assertLimit(16, shape({ lineStyle }));
      assertLimit(26, shape({ lineStyle, strokeWidth: 'thick' }));
    }
  });

  it('gives wavy and zigzag shapes 26 px at every width', () => {
    for (const lineStyle of ['wavy', 'zigzag']) for (const strokeWidth of ['thin', 'thick']) assertLimit(26, shape({ lineStyle, strokeWidth }));
  });

  it('gives heptagon, octagon and a sector fill 20 px', () => {
    assertLimit(20, shape({ type: 'heptagon' }));
    assertLimit(20, shape({ type: 'octagon' }));
    assertLimit(20, shape({ sectors: 3 }));
  });

  it('takes the largest limit that applies', () => {
    assertLimit(26, shape({ type: 'octagon', lineStyle: 'wavy' }));
  });

  it('lets a counted dot go down to 3 px', () => {
    assertLimit(MIN_DOT_RADIUS, shape({ type: 'dot' }));
    assert.equal(MIN_DOT_RADIUS, 3);
  });

  it('draws a count element as a dot when it would be below 7 px', () => {
    assert.equal(countAsDots(7), false);
    assert.equal(countAsDots(7 - PX), true);
  });
});

describe('arrow and dart limits', () => {
  const plain = { lineStyle: 'solid', strokeWidth: 'medium' };

  it('draws an arrow no smaller than its shaft can be read', () => {
    assert.equal(minimumRadius({ type: 'arrow', ...plain }), MIN_ARROW_RADIUS);
  });

  it('draws a dart no smaller than its notch shows', () => {
    assert.equal(minimumRadius({ type: 'dart', ...plain }), MIN_DART_RADIUS);
  });

  it('draws a black arrow or dart down to the 7 px of every shape: no fill inside has to read', () => {
    for (const type of ['arrow', 'dart']) assert.equal(minimumRadius({ type, ...plain, fill: 'black' }), MIN_RADIUS);
  });

  it('keeps the fill limits for white and gray', () => {
    assert.equal(minimumRadius({ type: 'arrow', ...plain, fill: 'white' }), MIN_ARROW_RADIUS);
    assert.equal(minimumRadius({ type: 'dart', ...plain, fill: 'gray' }), MIN_DART_RADIUS);
  });

  it('keeps the thick and dashed limits for a black arrow or dart', () => {
    for (const type of ['arrow', 'dart']) {
      assert.equal(minimumRadius({ type, lineStyle: 'solid', strokeWidth: 'thick', fill: 'black' }), minimumRadius({ type: 'circle', lineStyle: 'solid', strokeWidth: 'thick' }));
      assert.equal(minimumRadius({ type, lineStyle: 'dotted', strokeWidth: 'medium', fill: 'black' }), minimumRadius({ type: 'circle', lineStyle: 'dotted', strokeWidth: 'medium' }));
    }
  });

  it('keeps the larger limits of line styles and stroke widths for both', () => {
    for (const type of ['arrow', 'dart']) assert.equal(minimumRadius({ type, lineStyle: 'wavy', strokeWidth: 'medium' }), minimumRadius({ type: 'circle', lineStyle: 'wavy', strokeWidth: 'medium' }));
  });

  it('never divides an arrow or a dart into sectors', () => {
    for (const type of ['arrow', 'dart']) assert.equal(maxSectorPieces(type), 0);
  });

  it('never makes an arrow or a dart the outer figure of a nesting', () => {
    for (const type of ['arrow', 'dart']) assert.equal(outerShapeAllowed(type), false);
  });
});

describe('line styles by room', () => {
  const POOL = ['solid', 'longDash', 'dotted', 'wavy'];

  it('keeps the styles whose minimum radius the smallest element reaches', () => {
    assert.deepEqual(lineStylesThatFit(POOL, 26, 'medium'), POOL);
    assert.deepEqual(lineStylesThatFit(POOL, 26 - PX, 'medium'), ['solid', 'longDash', 'dotted']);
    assert.deepEqual(lineStylesThatFit(POOL, 16 - PX, 'medium'), ['solid']);
  });

  it('asks more room of thick strokes', () => {
    assert.deepEqual(lineStylesThatFit(POOL, 16, 'thick'), ['solid']);
  });
});

describe('spiral limits', () => {
  it('caps the strokes per shape at 2.5 turns', () => {
    assert.deepEqual(SPIRAL_STROKE_CAPS, { triangle: 7, square: 10, pentagon: 12, hexagon: 15 });
  });

  it('fits the most strokes that leave a hole of one gap, at most the cap', () => {
    assert.deepEqual(['square', 'pentagon', 'hexagon'].map((type) => spiralMaxStrokes(type, SPIRAL_FULL_RADIUS, 6)), [10, 12, 15]);
    assert.equal(spiralMaxStrokes('pentagon', 15, 6), 5);
    for (const type of ['square', 'pentagon', 'hexagon']) {
      for (const radius of [12, 15, 20, 30, SPIRAL_FULL_RADIUS]) {
        for (const gap of [6, 8]) {
          const most = spiralMaxStrokes(type, radius, gap);
          if (most > 0) assert.ok(spiralHoleRadius(type, radius, most, gap) >= gap, `${type} ${radius} ${gap}`);
          if (most > 0 && most < (SPIRAL_STROKE_CAPS[type] ?? 0)) assert.ok(spiralHoleRadius(type, radius, most + 1, gap) < gap, `${type} ${radius} ${gap}`);
        }
      }
    }
  });

  it('winds no spiral that cannot make one turn', () => {
    assert.equal(spiralMaxStrokes('square', 15, 6), 0);
    assert.equal(spiralMaxStrokes('pentagon', 15, 6), 5);
    assert.equal(spiralMaxStrokes('hexagon', 15, 6), 6);
  });

  it('winds a triangle spiral only at full size, where it needs no hole', () => {
    assert.equal(spiralMaxStrokes('triangle', SPIRAL_FULL_RADIUS, 8), 7);
    assert.equal(spiralMaxStrokes('triangle', SPIRAL_FULL_RADIUS - PX, 6), 0);
  });

  it('keeps the gap at 6 px, 8 px as soon as one spiral is wavy or zigzag', () => {
    assert.equal(spiralGap(['solid', 'dotted', 'longDash']), 6);
    assert.equal(spiralGap(['solid', 'zigzag']), 8);
    assert.equal(spiralGap(['wavy']), 8);
  });

  it('allows no short dash, and dotted only on triangle and square', () => {
    assert.equal(spiralLineStyleAllowed('hexagon', 'shortDash'), false);
    assert.equal(spiralLineStyleAllowed('square', 'dotted'), true);
    assert.equal(spiralLineStyleAllowed('pentagon', 'dotted'), false);
    for (const lineStyle of ['solid', 'longDash', 'dashDot', 'wavy', 'zigzag']) assert.equal(spiralLineStyleAllowed('pentagon', lineStyle), true);
  });

  it('draws wavy and zigzag spirals thin or medium only', () => {
    assert.equal(spiralStrokeWidthAllowed('wavy', 'medium'), true);
    assert.equal(spiralStrokeWidthAllowed('zigzag', 'thick'), false);
    assert.equal(spiralStrokeWidthAllowed('solid', 'thick'), true);
  });

  it('fits the complete spiral of every shape into the 90 px usable area', () => {
    for (const [type, strokes] of Object.entries(SPIRAL_STROKE_CAPS)) {
      const drawn = spiralOf({ center: [50, 50], corners: cornersOf(type as ShapeType) as SpiralCorners, radius: SPIRAL_FULL_RADIUS, strokes, gap: spiralGap(['solid']) });
      const points = String(drawn.children[0]?.attributes['points']).split(' ').map((point) => point.split(',').map(Number));
      assert.equal(points.length, strokes + 1, type);
      for (const axis of [0, 1]) {
        const values = points.map((point) => point[axis] ?? Number.NaN);
        assert.ok(Math.max(...values) - Math.min(...values) <= 90, type);
      }
    }
  });

  it('keeps an inner figure 4 px inside the hole', () => {
    assert.equal(innerFitsSpiralHole(6, 10), true);
    assert.equal(innerFitsSpiralHole(6 + PX, 10), false);
  });

  it('counts the strokes of a spiral from the outer end: each full turn moves the hole one gap inward', () => {
    const outer = SPIRAL_MAX_EXTENT / 2;
    assert.equal(spiralHoleRadius('square', outer, 0, 6), outer * Math.cos(Math.PI / 4));
    assert.equal(spiralHoleRadius('square', outer, 4, 6), outer * Math.cos(Math.PI / 4) - 6);
    assert.ok(spiralHoleRadius('hexagon', outer, 15, 6) < spiralHoleRadius('hexagon', outer, 3, 6), 'more strokes, smaller hole');
  });

  it('has no room for an inner figure in a triangle spiral', () => {
    assert.equal(spiralHoldsInnerFigure('triangle'), false);
    for (const type of ['square', 'pentagon', 'hexagon']) assert.equal(spiralHoldsInnerFigure(type), true);
  });
});

describe('nesting limits', () => {
  it('allows as outer figure only shapes that leave room in the middle', () => {
    for (const type of ['circle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon']) assert.equal(outerShapeAllowed(type), true, type);
    for (const type of ['teardrop', 'lens', 'triangle']) assert.equal(outerShapeAllowed(type), false, type);
  });
});

describe('counted carriers and confusion', () => {
  it('confuses circle with polygons of 6 corners or more, when not solid or below 26 px', () => {
    assert.equal(isConfusable('circle', 'hexagon', { lineStyle: 'dotted', radius: 40 }), true);
    assert.equal(isConfusable('circle', 'pentagon', { lineStyle: 'dotted', radius: 10 }), false);
    assert.equal(isConfusable('circle', 'octagon', { lineStyle: 'solid', radius: 26 - PX }), true);
    assert.equal(isConfusable('circle', 'octagon', { lineStyle: 'solid', radius: 26 }), false);
  });

  it('confuses polygons of 6 corners or more with neighboring corner counts', () => {
    assert.equal(isConfusable('hexagon', 'heptagon', { lineStyle: 'wavy', radius: 30 }), true);
    assert.equal(isConfusable('hexagon', 'octagon', { lineStyle: 'wavy', radius: 30 }), false);
    assert.equal(isConfusable('pentagon', 'hexagon', { lineStyle: 'wavy', radius: 30 }), false);
  });
});

describe('stroke limits', () => {
  const horizontal = (y: number): readonly [readonly [number, number], readonly [number, number]] => [[10, y], [60, y]];

  it('draws a stroke of a figure at medium width and no other', () => {
    const stroke = { type: 'stroke', lineStyle: 'solid', strokeWidth: STROKE_FIGURE_WIDTH, radius: 20 };
    assert.equal(isLegibleSize(stroke), true);
    assert.equal(isLegibleSize({ ...stroke, strokeWidth: 'thin' }), false);
  });

  it('keeps parallel strokes 12 px apart, so two never read as one thick stroke', () => {
    assert.equal(strokesTellApart(horizontal(20), horizontal(20 + MIN_STROKE_SPACING)), true);
    assert.equal(strokesTellApart(horizontal(20), horizontal(20 + MIN_STROKE_SPACING - PX)), false);
  });

  it('lets two stroke ends meet, or keeps them 12 px apart', () => {
    const first = [[10, 10], [40, 10]] as const;
    assert.equal(strokesTellApart(first, [[40, 10], [40, 40]]), true);
    assert.equal(strokesTellApart(first, [[40 + MIN_STROKE_SPACING, 10], [80, 40]]), true);
    assert.equal(strokesTellApart(first, [[40 + MIN_STROKE_SPACING - PX, 10], [80, 40]]), false);
  });

  it('draws each stroke layout in a box in which every pair of its strokes tells apart', () => {
    assert.deepEqual(STROKE_BOX_SIDE, { rays: 84, squareBlock: 70, diagonalBox: 80 });
    for (const name of STROKE_LAYOUT_NAMES) {
      const ends = strokeEnds(boxAround([50, 50], STROKE_BOX_SIDE[name]), layoutOf(name));
      for (const [index, a] of ends.entries()) {
        for (const b of ends.slice(index + 1)) assert.equal(strokesTellApart(a, b), true, name);
      }
    }
  });
});

describe('the length of counted rays', () => {
  it('keeps the ends of neighboring rays apart', () => {
    assert.equal(MIN_RAY_LENGTH, 16);
    const end = (step: number) => [MIN_RAY_LENGTH * Math.sin((step * Math.PI) / 4), -MIN_RAY_LENGTH * Math.cos((step * Math.PI) / 4)] as const;
    assert.ok(strokesTellApart([[0, 0], end(0)], [[0, 0], end(1)]));
  });
});
