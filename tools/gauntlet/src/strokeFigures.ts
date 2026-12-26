/** What sets a stroke figure apart from the other figures: which rules it takes and how its options are made. */

import { fromPlaces } from './bits.ts';
import type { FeatureKind } from './features.ts';
import type { Random } from './generator/random.ts';
import { isStrokeLayout, layoutOf, type Layout, type LayoutName, type Segment, type StrokeLayoutName } from './layouts.ts';
import type { Position } from './matrix.ts';
import type { Feature } from './model.ts';
import type { RuleId } from './rules/id.ts';
import type { Rule } from './rules/types.ts';

/** The operations a player reads off strokes: the others fill empty places, which strokes do not show. */
const STROKE_OPERATIONS: readonly string[] = ['or', 'and', 'xor', 'firstErasedBySecond', 'secondErasedByFirst'];

/** A single stroke figure gets these many strokes correct or wrong, so its options are all 2³ = 8 ways (research §6). */
export const TOGGLED_STROKES = 3;
export const STROKE_FIGURE_OPTIONS = 2 ** TOGGLED_STROKES;

/** A figure of a set operation or an overlay on strokes; a ray count uses the rays but is none. */
export function isStrokeFigure(carrier: string, layout: LayoutName | null): boolean {
  return carrier === 'places' && isStrokeLayout(layout);
}

export function isStrokeFeature(kind: FeatureKind): boolean {
  return kind.type === 'placeset' && isStrokeLayout(kind.layout);
}

/** Whether a layout takes a rule: a stroke layout takes the plain set operations by row and column alone. */
export function layoutTakes(layout: LayoutName | null, rule: Rule): boolean {
  if (!isStrokeLayout(layout)) return true;
  const { family, params, scope } = rule.id;
  return (scope === 'row' || scope === 'column') && family === 'setOperation' && STROKE_OPERATIONS.includes(String(params['op'])) && params['post'] === undefined;
}

/** The most strokes of a layer's figure: with more, two layers cannot be taken apart by eye. */
const MOST_STROKES = 3;
/** The most strokes a field or an option of a single set operation shows: with more, the box or block looks full. */
export const MOST_STROKES_OF_A_FIELD: Readonly<Record<StrokeLayoutName, number>> = { rays: 6, squareBlock: 7, diagonalBox: 6 };
/** Small sets leave many results empty; more empty fields than this make a matrix that shows too little. */
export const MOST_EMPTY_FIELDS = 2;
/** A layer shows this many figures: one per field of a line. */
const FIGURES_PER_LAYER = 3;
/** Segments of a stroke layout meet exactly; anything closer than this to zero is rounding. */
const EPSILON = 1e-9;

type Point = Segment[number];

/** Positive when b lies to one side of the line from o through a, negative on the other, zero on it. */
function side([ox, oy]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const cross = (ax - ox) * (by - oy) - (ay - oy) * (bx - ox);
  return Math.abs(cross) < EPSILON ? 0 : Math.sign(cross);
}

function within([x, y]: Point, [[x1, y1], [x2, y2]]: Segment): boolean {
  return Math.min(x1, x2) - EPSILON <= x && x <= Math.max(x1, x2) + EPSILON && Math.min(y1, y2) - EPSILON <= y && y <= Math.max(y1, y2) + EPSILON;
}

/** Whether two strokes share a point: they cross, or one ends on the other. */
function meet(a: Segment, b: Segment): boolean {
  const sides = [[b, a[0]], [b, a[1]], [a, b[0]], [a, b[1]]].map(([line, point]) => {
    const [from, to] = line as Segment;
    return { at: side(from, to, point as Point), touches: within(point as Point, line as Segment) };
  });
  const [first = 0, second = 0, third = 0, fourth = 0] = sides.map(({ at }) => at);
  return (first * second < 0 && third * fourth < 0) || sides.some(({ at, touches }) => at === 0 && touches);
}

function isConnected(layout: Layout, strokes: readonly number[]): boolean {
  const segments = strokes.map((stroke) => layout.segments?.[stroke] as Segment);
  const reached = new Set([0]);
  for (const from of reached) {
    for (const [to, segment] of segments.entries()) if (meet(segments[from] as Segment, segment)) reached.add(to);
  }
  return reached.size === segments.length;
}

function isMirrored(layout: Layout, strokes: readonly number[]): boolean {
  return layout.symmetries.some(({ name, permutation }) => name.startsWith('mirror') && strokes.every((stroke) => strokes.includes(permutation[stroke] ?? -1)));
}

/** Whether a player reads the strokes as one figure. */
function readsAsOne(layout: Layout, strokes: readonly number[]): boolean {
  if (strokes.length < 2) return true;
  // All rays meet in the center, so only symmetry makes some of them belong together.
  if (layout.name === 'rays') return isMirrored(layout, strokes);
  return isConnected(layout, strokes) || (strokes.length === 2 && isMirrored(layout, strokes));
}

function subsetsOf(count: number, size: number, from = 0): readonly (readonly number[])[] {
  if (size === 0) return [[]];
  return Array.from({ length: count - from }, (_unused, index) => from + index).flatMap((first) => subsetsOf(count, size - 1, first + 1).map((rest) => [first, ...rest]));
}

const catalogs = new Map<StrokeLayoutName, readonly (readonly number[])[]>();

/** The figures a layer may take, as place sets, grouped by their size from 0 to 3 strokes. */
export function figureCatalog(name: StrokeLayoutName): readonly (readonly number[])[] {
  const known = catalogs.get(name);
  if (known !== undefined) return known;
  const layout = layoutOf(name);
  const sizes = Array.from({ length: MOST_STROKES + 1 }, (_unused, size) =>
    subsetsOf(layout.size, size).filter((strokes) => readsAsOne(layout, strokes)).map(fromPlaces));
  catalogs.set(name, sizes);
  return sizes;
}

/** Three different figures: the size first, so every size is equally likely however many figures it has. */
export function drawFigures(random: Random, name: StrokeLayoutName): readonly number[] {
  const sizes = figureCatalog(name);
  const drawn: number[] = [];
  while (drawn.length < FIGURES_PER_LAYER) {
    const figure = random.pick(random.pick(sizes));
    if (!drawn.includes(figure)) drawn.push(figure);
  }
  return drawn;
}

/** A rule a layer of a stroke overlay may have: a Latin square, or constant rows or columns. */
export function isOverlayRule({ family, scope }: RuleId): boolean {
  return family === 'latin' || (family === 'constant' && (scope === 'row' || scope === 'column'));
}

/** Latin squares of opposite diagonals, constant layers of rows and of columns, or one of each kind. */
export function combines(first: RuleId, second: RuleId): boolean {
  if (!isOverlayRule(first) || !isOverlayRule(second)) return false;
  if (first.family !== second.family) return true;
  return first.family === 'latin' ? first.params['orientation'] !== second.params['orientation'] : first.scope !== second.scope;
}

/** Which of a layer's three figures a field shows under an overlay rule. */
export function figureIndexOf({ family, params, scope }: RuleId): (position: Position) => number {
  if (family === 'constant') return scope === 'row' ? ({ row }) => row : ({ column }) => column;
  return params['orientation'] === 'rising' ? ({ row, column }) => (row + column) % 3 : ({ row, column }) => (row - column + 3) % 3;
}

/** Two layers on one stroke layout that a field shows as their sum. */
export function isStrokeOverlay(features: readonly Feature[]): boolean {
  const [first, second, ...more] = features.filter((feature) => feature.role === 'layer');
  if (first === undefined || second === undefined || more.length > 0) return false;
  const [a, b] = [first.kind, second.kind];
  if (a.type !== 'placeset' || b.type !== 'placeset' || a.layout !== b.layout || !isStrokeLayout(a.layout)) return false;
  return first.rule !== null && second.rule !== null && combines(first.rule, second.rule);
}
