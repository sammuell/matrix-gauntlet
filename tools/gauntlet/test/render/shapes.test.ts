import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARROW_SHAPES } from '../../src/generator/pools.ts';
import { circumcenter, cornersOf, outlineOf, type Point, type Shape } from '../../src/render/shapes.ts';
import type { SvgElement } from '../../src/render/svg.ts';
import { pathPoints } from './pathPoints.ts';
import {
  LINE_STYLES, SHAPE_TYPES, STROKE_WIDTHS, outlineHashes,
} from './shapeCases.ts';

const INVALID_NUMBER = /NaN|undefined|Infinity/;

const valuesOf = (nodes: SvgElement[]): string => nodes.flatMap((node) => Object.values(node.attributes)).join(' ');
const attribute = (node: SvgElement | undefined, name: string): string => String(node?.attributes[name]);
const middleOf = (points: Point[]): Point => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};

/**
 * Golden outlines. They were proved equal to the skill's former shapes.js; then plain outlines were written as arcs
 * (within 0.12 px of the points shapes.js drew), the default miter attributes dropped and color fallbacks added.
 */
describe('outlines match the golden hashes', () => {
  it('draws the same outline and circumcenter for every shape, line style and stroke width', () => {
    const golden = JSON.parse(readFileSync(new URL('../golden/outlines.json', import.meta.url), 'utf8')) as Record<string, string>;
    assert.deepEqual(outlineHashes(), golden);
  });
});

describe('outline of arrow and dart', () => {
  const RADIUS = 40;
  const pointsOf = (type: Shape['type']): Point[] => pathPoints(attribute(outlineOf({ type, center: [0, 0], radius: RADIUS }), 'd'));
  const CORNERS = { arrow: 7, dart: 4 } as const;

  it('draws a closed outline of straight lines through its corners', () => {
    for (const type of ARROW_SHAPES) {
      const d = attribute(outlineOf({ type, center: [0, 0], radius: RADIUS }), 'd');
      assert.match(d, /Z$/, type);
      assert.doesNotMatch(d, /A/, type);
      assert.equal(d.match(/[ML]/g)?.length, CORNERS[type], d);
    }
  });

  it('points up at rotation 0: a single topmost point on the vertical axis', () => {
    for (const type of ARROW_SHAPES) {
      const points = pointsOf(type);
      const top = Math.min(...points.map(([, y]) => y));
      const tips = points.filter(([, y]) => Math.abs(y - top) < 0.01);
      assert.ok(tips.every(([x]) => Math.abs(x) < 0.01), `${type} tip ${JSON.stringify(tips)}`);
    }
  });

  it('keeps every point within its radius of the circumcenter, as every shape does', () => {
    for (const type of ARROW_SHAPES) {
      const [cx, cy] = circumcenter({ type, center: [0, 0], radius: RADIUS });
      for (const [x, y] of pointsOf(type)) assert.ok(Math.hypot(x - cx, y - cy) <= RADIUS + 0.01, `${type} ${x},${y}`);
    }
  });

  it('looks different in each of the 8 rotations of 45°', () => {
    for (const type of ARROW_SHAPES) {
      const points = pointsOf(type);
      const turned = Array.from({ length: 8 }, (_unused, step) => {
        const angle = (step * Math.PI) / 4;
        return JSON.stringify(points.map(([x, y]) => [Math.round(x * Math.cos(angle) - y * Math.sin(angle)), Math.round(x * Math.sin(angle) + y * Math.cos(angle))]).map(String).sort());
      });
      assert.equal(new Set(turned).size, 8, type);
    }
  });
});

describe('outline', () => {
  it('writes a plain polygon as its corners and a circle as two arcs, to keep the SVG small', () => {
    for (const type of ['triangle', 'square', 'octagon'] as const) {
      const d = attribute(outlineOf({ type, center: [0, 0], radius: 30 }), 'd');
      assert.equal(d.match(/[ML]/g)?.length, cornersOf(type), d);
    }
    assert.match(attribute(outlineOf({ type: 'circle', center: [0, 0], radius: 30 }), 'd'), /^M0,-30A30,30 0 0 1 0,30A30,30 0 0 1 0,-30Z$/);
  });

  it('puts every corner of a plain polygon on its circumcircle', () => {
    const shape: Shape = { type: 'pentagon', center: [0, 0], radius: 30 };
    const [cx, cy] = circumcenter(shape);
    for (const [x, y] of pathPoints(attribute(outlineOf(shape), 'd'))) assert.ok(Math.abs(Math.hypot(x - cx, y - cy) - 30) < 0.1);
  });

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
      assert.throws(() => outlineOf({ type: 'triangle', center: [0, 0], radius: 20, strokeWidth } as unknown as Shape), /stroke width/);
    }
  });

  it('is centered by its extent; the circumcenter lies below the center only with an odd number of corners', () => {
    const tolerance = 0.2;
    for (const type of SHAPE_TYPES) {
      const shape: Shape = { type, center: [0, 0], radius: 40 };
      const d = attribute(outlineOf(shape), 'd');
      assert.ok(Math.hypot(...middleOf(pathPoints(d))) <= tolerance, `shape ${type} off center`);
      const [, circumY] = circumcenter(shape);
      if (cornersOf(type) < 0) continue;
      if (cornersOf(type) % 2 === 1) assert.ok(circumY > tolerance, `shape ${type} circumcenter ${circumY}`);
      else assert.ok(Math.abs(circumY) <= tolerance, `shape ${type} circumcenter ${circumY}`);
    }
  });
});
