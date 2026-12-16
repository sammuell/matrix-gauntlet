import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { circumcenter, outlineOf, spiralHole, spiralHoleRadius, spiralOf, type Point, type Shape, type Spiral } from '../../src/render/shapes.ts';
import type { SvgElement } from '../../src/render/svg.ts';
import {
  LINE_STYLES, SHAPE_TYPES, SPIRAL_CORNERS, SPIRAL_STROKES, STROKE_WIDTHS,
  hashOf, hashOfPoints, shapeCases, spiralCases,
} from './shapeCases.ts';

const INVALID_NUMBER = /NaN|undefined|Infinity/;

const valuesOf = (nodes: SvgElement[]): string => nodes.flatMap((node) => Object.values(node.attributes)).join(' ');
const attribute = (node: SvgElement | undefined, name: string): string => String(node?.attributes[name]);
const parsePoints = (text: string, pointSeparator: string): Point[] =>
  text.split(pointSeparator).map((point) => point.split(',').map(Number) as Point);
const middleOf = (points: Point[]): Point => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};
const extentOf = (points: Point[]): number => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
};
const spiralPoints = (spiral: Spiral): Point[] => parsePoints(attribute(spiralOf(spiral).children[0], 'points'), ' ');
const isWavy = (style: string): boolean => style === 'wavy' || style === 'zigzag';

describe('outlines and spirals equal those of the skill shapes.js (C-01)', () => {
  const before = JSON.parse(readFileSync(new URL('../fixtures/shapeOutlines.json', import.meta.url), 'utf8')) as Record<string, string>;

  it('draws the same path for every shape, line style and stroke width', () => {
    for (const [key, shape] of shapeCases()) {
      assert.equal(hashOf([outlineOf(shape as unknown as Shape)]), before[key], key);
      assert.equal(hashOfPoints([circumcenter(shape as unknown as Shape)]), before[`${key} circumcenter`], key);
    }
  });

  it('draws the same strokes for every spiral', () => {
    for (const [key, spiral] of spiralCases()) {
      const typed = spiral as unknown as Spiral;
      assert.equal(hashOf(spiralOf(typed).children), before[key], key);
      assert.equal(hashOfPoints([spiralHole(typed), [spiralHoleRadius(typed)]]), before[`${key} hole`], key);
    }
  });
});

describe('outline', () => {
  it('has a valid value in every attribute for every shape, line style and stroke width', () => {
    for (const type of SHAPE_TYPES) {
      for (const lineStyle of LINE_STYLES) {
        for (const strokeWidth of STROKE_WIDTHS) {
          const path = outlineOf({ type, center: [50, 50], radius: 26, lineStyle, strokeWidth });
          assert.equal(path.tag, 'path');
          assert.doesNotMatch(valuesOf([path]), INVALID_NUMBER, `${type} ${lineStyle} ${strokeWidth}`);
        }
      }
    }
  });

  it('refuses anything other than a stroke width grade, since definitions are read from JSON', () => {
    for (const strokeWidth of [1, 2.5, 'thik', 'toString']) {
      assert.throws(() => outlineOf({ type: 3, center: [0, 0], radius: 20, strokeWidth } as unknown as Shape), /stroke width/);
    }
  });

  it('is centered by its extent; the circumcenter lies below the center only with an odd number of corners', () => {
    const tolerance = 0.2;
    for (const type of SHAPE_TYPES) {
      const shape: Shape = { type, center: [0, 0], radius: 40 };
      const d = attribute(outlineOf(shape), 'd');
      assert.ok(Math.hypot(...middleOf(parsePoints(d.slice(1, -1), 'L'))) <= tolerance, `shape ${type} off center`);
      const [, circumY] = circumcenter(shape);
      if (type % 2 === 1) assert.ok(circumY > tolerance, `shape ${type} circumcenter ${circumY}`);
      else assert.ok(Math.abs(circumY) <= tolerance, `shape ${type} circumcenter ${circumY}`);
    }
  });
});

describe('spiral', () => {
  const center: Point = [50, 50];
  const ranges = (corners: keyof typeof SPIRAL_STROKES): Array<[number, number]> => {
    const strokes = SPIRAL_STROKES[corners];
    return [[1, strokes], [3, 6], [strokes, strokes]];
  };

  it('has valid values and one element for a solid, wavy or zigzag spiral, one per stroke for dashed ones', () => {
    for (const corners of SPIRAL_CORNERS) {
      for (const lineStyle of ['solid', 'longDash', 'dashDot', 'dotted', 'wavy', 'zigzag'] as const) {
        if (lineStyle === 'dotted' && corners > 4) continue;
        for (const strokeWidth of STROKE_WIDTHS) {
          if (strokeWidth === 'thick' && isWavy(lineStyle)) continue;
          for (const [from, to] of ranges(corners)) {
            const gap = isWavy(lineStyle) ? 8 : 6;
            const group = spiralOf({ corners, center, from, to, lineStyle, strokeWidth, gap });
            const name = `${corners} ${lineStyle} ${strokeWidth} ${from}-${to}`;
            assert.equal(group.tag, 'g');
            assert.doesNotMatch(valuesOf(group.children), INVALID_NUMBER, name);
            const expected = lineStyle === 'solid' || isWavy(lineStyle) ? 1 : to - from + 1;
            assert.equal(group.children.length, expected, name);
          }
        }
      }
    }
  });

  it('keeps the gap between neighboring turns, is centered, fits the field and starts with a 15 px stroke', () => {
    const tolerance = 0.3;
    for (const corners of SPIRAL_CORNERS) {
      for (const gap of [6, 8] as const) {
        const points = spiralPoints({ corners, center, from: 1, to: SPIRAL_STROKES[corners], gap });
        const [middleX, middleY] = middleOf(points);
        assert.ok(Math.hypot(middleX - center[0], middleY - center[1]) <= tolerance, `spiral ${corners} not centered`);
        assert.ok(extentOf(points) <= 90, `spiral ${corners} wider than 90 px`);
        for (let i = 0; i + corners < points.length - 1; i++) {
          const [a, b, c] = [points[i], points[i + 1], points[i + corners]] as [Point, Point, Point];
          const distance = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
          assert.ok(Math.abs(distance - gap) <= tolerance, `spiral ${corners}: gap ${distance.toFixed(2)} at stroke ${i + 1}`);
          if (i === 0) assert.ok(Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - 15) <= 0.2, `spiral ${corners}: first stroke`);
        }
        assert.ok(spiralHoleRadius({ corners, center, from: 1, to: 2, gap }) > 3, `spiral ${corners}, gap ${gap}: hole`);
      }
    }
  });

  it('puts every corner of a wavy or zigzag spiral on the line, since each stroke carries whole waves', () => {
    for (const lineStyle of ['wavy', 'zigzag'] as const) {
      for (const corners of SPIRAL_CORNERS) {
        const spiral: Spiral = { corners, center, from: 1, to: SPIRAL_STROKES[corners], gap: 8 };
        const waved = spiralPoints({ ...spiral, lineStyle });
        for (const [x, y] of spiralPoints(spiral)) {
          assert.ok(waved.some(([wx, wy]) => Math.hypot(wx - x, wy - y) < 0.15), `${lineStyle} ${corners}: corner ${x},${y}`);
        }
      }
    }
  });

  it('starts and ends every dashed stroke with a dash', () => {
    for (const lineStyle of ['longDash', 'dashDot', 'dotted'] as const) {
      for (const strokeWidth of STROKE_WIDTHS) {
        for (const line of spiralOf({ corners: 4, center, from: 1, to: 10, lineStyle, strokeWidth }).children) {
          const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((name) => Number(attribute(line, name))) as [number, number, number, number];
          const parts = attribute(line, 'stroke-dasharray').split(' ').map(Number);
          const covered = parts.slice(0, -1).reduce((sum, value) => sum + value, 0);
          assert.ok(Math.abs(covered - Math.hypot(x2 - x1, y2 - y1)) <= 0.2, `${lineStyle} ${strokeWidth}: covered ${covered}`);
          assert.equal(parts.length % 2, 0);
        }
      }
    }
  });

  it('refuses settings the skill forbids, since definitions are read from JSON', () => {
    const refused: Array<[string, Record<string, unknown>]> = [
      ['7 corners', { corners: 7 }],
      ['a triangle with 8 strokes', { corners: 3, to: 8 }],
      ['stroke 0', { corners: 6, from: 0 }],
      ['to before from', { corners: 6, from: 4, to: 3 }],
      ['a first stroke of 14 px', { firstStroke: 14 }],
      ['a spiral wider than the field', { firstStroke: 80 }],
      ['short dash', { lineStyle: 'shortDash' }],
      ['an unknown line style', { lineStyle: 'dashed' }],
      ['dotted with 5 corners', { corners: 5, lineStyle: 'dotted' }],
      ['dotted with 6 corners', { corners: 6, lineStyle: 'dotted' }],
      ['stroke width thik', { strokeWidth: 'thik' }],
      ['wavy thick', { lineStyle: 'wavy', strokeWidth: 'thick', gap: 8 }],
      ['zigzag thick', { lineStyle: 'zigzag', strokeWidth: 'thick', gap: 8 }],
      ['wavy at gap 6', { lineStyle: 'wavy' }],
      ['zigzag medium at gap 6', { lineStyle: 'zigzag', strokeWidth: 'medium' }],
      ['gap 7', { gap: 7 }],
    ];
    for (const [why, settings] of refused) {
      const spiral = { corners: 4, center, from: 1, to: 3, ...settings } as unknown as Spiral;
      assert.throws(() => spiralOf(spiral), Error, why);
    }
  });
});
