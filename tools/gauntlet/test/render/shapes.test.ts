import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { circumcenter, outlineOf, type Point, type Shape } from '../../src/render/shapes.ts';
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
 * Golden outlines. C-01 proved them equal to the skill's shapes.js; C-08 then wrote plain outlines as arcs (within
 * 0.12 px of the points shapes.js drew), dropped the default miter attributes and added color fallbacks.
 */
describe('outlines match the golden hashes', () => {
  it('draws the same outline and circumcenter for every shape, line style and stroke width', () => {
    const golden = JSON.parse(readFileSync(new URL('../golden/outlines.json', import.meta.url), 'utf8')) as Record<string, string>;
    assert.deepEqual(outlineHashes(), golden);
  });
});

describe('outline', () => {
  it('writes a plain polygon as its corners and a circle as two arcs, to keep the SVG small', () => {
    for (const type of [3, 4, 8] as const) {
      const d = attribute(outlineOf({ type, center: [0, 0], radius: 30 }), 'd');
      assert.equal(d.match(/[ML]/g)?.length, type, d);
    }
    assert.match(attribute(outlineOf({ type: 0, center: [0, 0], radius: 30 }), 'd'), /^M0,-30A30,30 0 0 1 0,30A30,30 0 0 1 0,-30Z$/);
  });

  it('puts every corner of a plain polygon on its circumcircle', () => {
    const shape: Shape = { type: 5, center: [0, 0], radius: 30 };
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
      assert.throws(() => outlineOf({ type: 3, center: [0, 0], radius: 20, strokeWidth } as unknown as Shape), /stroke width/);
    }
  });

  it('is centered by its extent; the circumcenter lies below the center only with an odd number of corners', () => {
    const tolerance = 0.2;
    for (const type of SHAPE_TYPES) {
      const shape: Shape = { type, center: [0, 0], radius: 40 };
      const d = attribute(outlineOf(shape), 'd');
      assert.ok(Math.hypot(...middleOf(pathPoints(d))) <= tolerance, `shape ${type} off center`);
      const [, circumY] = circumcenter(shape);
      if (type % 2 === 1) assert.ok(circumY > tolerance, `shape ${type} circumcenter ${circumY}`);
      else assert.ok(Math.abs(circumY) <= tolerance, `shape ${type} circumcenter ${circumY}`);
    }
  });
});
