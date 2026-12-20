// Every shape × line style × stroke width as cases with a stable key, and the hashes of their outlines.
// test/golden/outlines.json holds those hashes (scripts/writeGolden.ts); shapes.test.ts checks against it.
import { createHash } from 'node:crypto';
import { ARROW_SHAPES, CORNER_SHAPES } from '../../src/generator/pools.ts';
import { circumcenter, outlineOf, type Shape } from '../../src/render/shapes.ts';

export const SHAPE_TYPES = [...CORNER_SHAPES, ...ARROW_SHAPES] as const;
export const LINE_STYLES = ['solid', 'longDash', 'shortDash', 'dashDot', 'dotted', 'wavy', 'zigzag'] as const;
export const STROKE_WIDTHS = ['thin', 'medium', 'thick'] as const;

type ShapeCase = Record<string, unknown>;

export function shapeCases(): Array<[key: string, shape: ShapeCase]> {
  const cases: Array<[string, ShapeCase]> = [];
  for (const type of SHAPE_TYPES) {
    for (const lineStyle of LINE_STYLES) {
      for (const strokeWidth of STROKE_WIDTHS) {
        cases.push([`shape ${type} ${lineStyle} ${strokeWidth}`, { type, center: [50, 50], radius: 26, lineStyle, strokeWidth }]);
      }
    }
    cases.push([`shape ${type} rotated`, { type, center: [12.5, 80], radius: 40, rotation: 30, fill: 'gray' }]);
  }
  return cases;
}

interface Node {
  tag: string;
  attributes: Record<string, unknown>;
}

/** Hash of the tags and attributes, attribute order ignored. */
export function hashOf(nodes: Node[]): string {
  const canonical = nodes.map(({ tag, attributes }) => [
    tag,
    Object.keys(attributes).sort().map((name) => [name, String(attributes[name])]),
  ]);
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex').slice(0, 16);
}

/** Points rounded to 1e-6 px, so a hash does not depend on the last bit of a float. */
export function hashOfPoints(points: Array<readonly number[]>): string {
  return createHash('sha256')
    .update(JSON.stringify(points.map((point) => point.map((value) => value.toFixed(6)))))
    .digest('hex')
    .slice(0, 16);
}

/** The hash of every case's outline and circumcenter, by key. */
export function outlineHashes(): Record<string, string> {
  return Object.fromEntries(shapeCases().flatMap(([key, shape]) => [
    [key, hashOf([outlineOf(shape as unknown as Shape)])],
    [`${key} circumcenter`, hashOfPoints([circumcenter(shape as unknown as Shape)])],
  ]));
}
