import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { circumcenter, outlineOf, type Point, type Shape } from '../../src/render/shapes.ts';
import type { SvgElement } from '../../src/render/svg.ts';
import {
  LINE_STYLES, SHAPE_TYPES, STROKE_WIDTHS, hashOf, hashOfPoints, shapeCases,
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

describe('outlines equal those of the skill shapes.js (C-01)', () => {
  const before = JSON.parse(readFileSync(new URL('../fixtures/shapeOutlines.json', import.meta.url), 'utf8')) as Record<string, string>;

  it('draws the same path for every shape, line style and stroke width', () => {
    for (const [key, shape] of shapeCases()) {
      assert.equal(hashOf([outlineOf(shape as unknown as Shape)]), before[key], key);
      assert.equal(hashOfPoints([circumcenter(shape as unknown as Shape)]), before[`${key} circumcenter`], key);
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
