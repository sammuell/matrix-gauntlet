import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { outlineOf, spiralGapOf, spiralOf, spiralPointsAlong, type Point, type Spiral, type SpiralCorners } from '../../src/render/shapes.ts';
import type { SvgElement } from '../../src/render/svg.ts';
import { SPIRAL_STROKE_CAPS, spiralGap } from '../../src/legibility.ts';
import { CORNER_SHAPES } from '../../src/generator/pools.ts';

const CORNERS: readonly SpiralCorners[] = [3, 4, 5, 6];
const STROKE_WIDTHS = ['thin', 'medium', 'thick'] as const;
const NARROW_GAP = spiralGap([]);
const WAVE_GAP = spiralGap(['wavy']);
/** Half the 90 px usable area: the largest spiral a field holds. */
const FULL_RADIUS = 45;
const TOLERANCE = 0.3;

const maxStrokes = (corners: SpiralCorners): number => SPIRAL_STROKE_CAPS[CORNER_SHAPES[corners]] ?? 0;
const attribute = (node: SvgElement | undefined, name: string): string => String(node?.attributes[name]);
const isWavy = (style: string): boolean => style === 'wavy' || style === 'zigzag';
const pointsOf = (spiral: Spiral): Point[] =>
  attribute(spiralOf(spiral).children[0], 'points').split(' ').map((point) => point.split(',').map(Number) as Point);
const outlinePoints = (corners: SpiralCorners, radius: number): Point[] =>
  String(outlineOf({ type: CORNER_SHAPES[corners], center: [0, 0], radius }).attributes['d']).slice(1, -1).split('L').map((point) => point.split(',').map(Number) as Point);
const distanceToLine = (point: Point, [a, b]: [Point, Point]): number =>
  Math.abs((b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
const full = (corners: SpiralCorners, gap = NARROW_GAP): Spiral => ({ corners, center: [50, 50], radius: FULL_RADIUS, strokes: maxStrokes(corners), gap });

describe('spiral from the outer end', () => {
  it('has valid values: one element for solid, wavy or zigzag, one per stroke for the dashed styles', () => {
    for (const corners of CORNERS) {
      for (const lineStyle of ['solid', 'longDash', 'dashDot', 'dotted', 'wavy', 'zigzag'] as const) {
        if (lineStyle === 'dotted' && corners > 4) continue;
        for (const strokeWidth of STROKE_WIDTHS) {
          if (strokeWidth === 'thick' && isWavy(lineStyle)) continue;
          for (const strokes of [1, 3, maxStrokes(corners)]) {
            const group = spiralOf({ ...full(corners, isWavy(lineStyle) ? WAVE_GAP : NARROW_GAP), strokes, lineStyle, strokeWidth });
            const name = `${corners} ${lineStyle} ${strokeWidth} ${strokes}`;
            assert.equal(group.tag, 'g');
            assert.doesNotMatch(group.children.flatMap((node) => Object.values(node.attributes)).join(' '), /NaN|undefined|Infinity/, name);
            assert.equal(group.children.length, lineStyle === 'solid' || isWavy(lineStyle) ? 1 : strokes, name);
          }
        }
      }
    }
  });

  it('is placed and turned like an outline, around its center', () => {
    const group = spiralOf({ ...full(4), center: [30, 70], rotation: 45 });
    assert.equal(group.attributes['transform'], 'translate(30 70) rotate(45)');
  });

  it('lays stroke 1 on the outline of the same polygon, so the spiral has its full size with any number of strokes', () => {
    for (const corners of CORNERS) {
      const outline = outlinePoints(corners, FULL_RADIUS);
      for (const strokes of [1, maxStrokes(corners)]) {
        const [start, end] = pointsOf({ ...full(corners), strokes }) as [Point, Point];
        for (const [x, y] of [start, end]) {
          assert.ok(outline.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < TOLERANCE), `${corners}: ${x},${y} off the outline`);
        }
      }
    }
  });

  it('keeps the gap between neighboring turns, inward from the outer end', () => {
    for (const corners of CORNERS) {
      for (const gap of [NARROW_GAP, WAVE_GAP]) {
        const points = pointsOf(full(corners, gap));
        for (let stroke = 0; stroke + corners + 1 < points.length; stroke++) {
          const outer: [Point, Point] = [points[stroke] as Point, points[stroke + 1] as Point];
          const inner = points[stroke + corners + 1] as Point;
          const distance = distanceToLine(inner, outer);
          assert.ok(Math.abs(distance - gap) <= TOLERANCE, `${corners}, gap ${gap}: ${distance.toFixed(2)} after stroke ${stroke + 1}`);
        }
      }
    }
  });

  it('shows strokes 1 to `strokes`, so a field with more strokes shows the same spiral wound further in', () => {
    const fewer = pointsOf({ ...full(5), strokes: 4 });
    const more = pointsOf({ ...full(5), strokes: 9 });
    assert.equal(fewer.length, 5);
    assert.deepEqual(more.slice(0, fewer.length), fewer);
  });

  it('puts every corner of a wavy or zigzag spiral on the line, since each stroke carries whole waves', () => {
    for (const lineStyle of ['wavy', 'zigzag'] as const) {
      for (const corners of CORNERS) {
        const waved = pointsOf({ ...full(corners, WAVE_GAP), lineStyle });
        for (const [x, y] of pointsOf(full(corners, WAVE_GAP))) {
          assert.ok(waved.some(([wx, wy]) => Math.hypot(wx - x, wy - y) < 0.15), `${lineStyle} ${corners}: corner ${x},${y}`);
        }
      }
    }
  });

  it('starts and ends every dashed stroke with a dash', () => {
    for (const lineStyle of ['longDash', 'dashDot', 'dotted'] as const) {
      for (const strokeWidth of STROKE_WIDTHS) {
        for (const line of spiralOf({ ...full(4), lineStyle, strokeWidth }).children) {
          const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((name) => Number(attribute(line, name))) as [number, number, number, number];
          const parts = attribute(line, 'stroke-dasharray').split(' ').map(Number);
          const covered = parts.slice(0, -1).reduce((sum, value) => sum + value, 0);
          assert.ok(Math.abs(covered - Math.hypot(x2 - x1, y2 - y1)) <= 0.2, `${lineStyle} ${strokeWidth}: covered ${covered}`);
          assert.equal(parts.length % 2, 0);
        }
      }
    }
  });

  it('refuses spirals the limits forbid, since definitions are read from JSON', () => {
    const refused: Array<[string, Record<string, unknown>]> = [
      ['7 corners', { corners: 7 }],
      ['a triangle with 8 strokes', { corners: 3, strokes: 8 }],
      ['no stroke', { strokes: 0 }],
      ['half a stroke', { strokes: 1.5 }],
      ['a spiral wider than the field', { corners: 6, radius: FULL_RADIUS + 1 }],
      ['strokes that wind past the middle', { radius: 15, strokes: 10 }],
      ['more strokes than the radius leaves a hole for', { corners: 5, radius: 15, strokes: 6 }],
      ['a triangle below full size', { corners: 3, radius: FULL_RADIUS - 1, strokes: 1 }],
      ['short dash', { lineStyle: 'shortDash' }],
      ['an unknown line style', { lineStyle: 'dashed' }],
      ['dotted with 5 corners', { corners: 5, lineStyle: 'dotted' }],
      ['stroke width thik', { strokeWidth: 'thik' }],
      ['wavy thick', { lineStyle: 'wavy', strokeWidth: 'thick', gap: WAVE_GAP }],
      ['wavy at the narrow gap', { lineStyle: 'wavy' }],
      ['gap 7', { gap: 7 }],
    ];
    for (const [why, settings] of refused) {
      const spiral = { ...full(4), strokes: 3, ...settings } as unknown as Spiral;
      assert.throws(() => spiralOf(spiral), Error, why);
    }
  });
});

describe('spiral along the sides of any polygon', () => {
  /** Clockwise from the top: a triangle with a tip of 50°. */
  const corners: Point[] = [0, 130, 230].map((degrees) => [FULL_RADIUS * Math.sin((degrees * Math.PI) / 180), -FULL_RADIUS * Math.cos((degrees * Math.PI) / 180)]);
  const side = (index: number): [Point, Point] => [corners[index % 3] as Point, corners[(index + 1) % 3] as Point];
  const points = spiralPointsAlong(corners, 7, NARROW_GAP);

  it('lays strokes 1 and 2 on the outline', () => {
    for (const stroke of [0, 1]) {
      assert.ok(distanceToLine(points[stroke] as Point, side(stroke)) < TOLERANCE, `start of stroke ${stroke + 1}`);
    }
    assert.ok(distanceToLine(points[1] as Point, side(0)) < TOLERANCE);
  });

  it('keeps the gap between neighboring turns on all sides, although they differ in length', () => {
    assert.equal(points.length, 8);
    for (let stroke = 0; stroke + 4 < points.length; stroke++) {
      const distance = distanceToLine(points[stroke + 4] as Point, [points[stroke] as Point, points[stroke + 1] as Point]);
      assert.ok(Math.abs(distance - NARROW_GAP) <= TOLERANCE, `${distance.toFixed(2)} after stroke ${stroke + 1}`);
    }
  });
});

describe('spiral gap of a puzzle', () => {
  const spiral = { strokes: 3, lineStyle: 'solid' };

  it('is the narrow gap without a wavy or zigzag spiral', () => {
    assert.equal(spiralGapOf([spiral, { ...spiral, lineStyle: 'dotted' }, { lineStyle: 'wavy' }]), NARROW_GAP);
  });

  it('is the wave gap as soon as one spiral in any field or option is wavy or zigzag', () => {
    assert.equal(spiralGapOf([spiral, { ...spiral, lineStyle: 'zigzag' }]), WAVE_GAP);
  });
});
