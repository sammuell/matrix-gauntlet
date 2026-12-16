// Every shape × line style × stroke width, and every allowed spiral, as cases with a stable key.
// test/fixtures/shapeOutlines.json holds a hash of each case's output from the skill's shapes.js
// before the merge into tools/gauntlet (C-01); shapes.test.ts checks the merged module against it.
import { createHash } from 'node:crypto';

export const SHAPE_TYPES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;
export const LINE_STYLES = ['solid', 'longDash', 'shortDash', 'dashDot', 'dotted', 'wavy', 'zigzag'] as const;
export const STROKE_WIDTHS = ['thin', 'medium', 'thick'] as const;
export const SPIRAL_CORNERS = [3, 4, 5, 6] as const;
export const SPIRAL_STYLES = ['solid', 'longDash', 'dashDot', 'dotted', 'wavy', 'zigzag'] as const;
export const SPIRAL_STROKES = { 3: 7, 4: 10, 5: 12, 6: 15 } as const;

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

const isWavy = (style: string): boolean => style === 'wavy' || style === 'zigzag';

export function spiralCases(): Array<[key: string, spiral: ShapeCase]> {
  const cases: Array<[string, ShapeCase]> = [];
  for (const corners of SPIRAL_CORNERS) {
    const strokes = SPIRAL_STROKES[corners];
    for (const lineStyle of SPIRAL_STYLES) {
      if (lineStyle === 'dotted' && corners > 4) continue;
      for (const strokeWidth of STROKE_WIDTHS) {
        if (strokeWidth === 'thick' && isWavy(lineStyle)) continue;
        for (const gap of isWavy(lineStyle) ? [8] : [6, 8]) {
          for (const [from, to] of [[1, strokes], [3, 6], [strokes, strokes]]) {
            cases.push([
              `spiral ${corners} ${lineStyle} ${strokeWidth} gap ${gap} ${from}-${to}`,
              { corners, center: [50, 50], from, to, lineStyle, strokeWidth, gap },
            ]);
          }
        }
      }
    }
    cases.push([`spiral ${corners} first stroke 20`, { corners, center: [40, 60], from: 1, to: strokes, firstStroke: 20 }]);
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
