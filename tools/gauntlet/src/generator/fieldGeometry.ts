/**
 * Field geometry: the boxes, places and radii inside one field of 100 px. The scene draws with it, and the room of a
 * layer (room.ts) is measured with it.
 */

import { layoutOf, type Layout, type LayoutName } from '../layouts.ts';
import { INNER_SHARE, spiralHoleRadius, spiralInnerRoom } from '../legibility.ts';
import type { Element, Point, Region, RegionDirection, RegionPosition } from '../scene.ts';
import { SIZE_GRADES } from './pools.ts';
import type { Arrangement } from './structures.ts';

/** The field is 100 px with a 5 px margin, so 90 px are usable (docs/drawing.md, "Dimensions"). */
export const MARGIN = 5;
export const USABLE = 90;

/** Size grades run from 0.4 to 0.9 of the place size (RAVEN), each a fixed ratio larger, since sizes are seen as areas. */
const SMALLEST_GRADE_SHARE = 0.4;
const LARGEST_GRADE_SHARE = 0.9;

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const DEFAULT_DIRECTION: RegionDirection = 'topToBottom';

const WHOLE: Box = { x: MARGIN, y: MARGIN, width: USABLE, height: USABLE };

/** The box of a region: a band across the field, turned when the regions run left to right. */
export function boxOf(region: Region, regions: number, direction: RegionDirection): Box {
  if (!isBand(region)) return WHOLE;
  const index = { start: 0, middle: 1, end: regions - 1 }[region];
  const depth = USABLE / regions;
  const offset = MARGIN + index * depth;
  return direction === 'topToBottom' ? { x: MARGIN, y: offset, width: USABLE, height: depth } : { x: offset, y: MARGIN, width: depth, height: USABLE };
}

/** Pixels to a tenth: finer is invisible, and the scene stays short. */
export function px(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Centers and place size of a layout across the whole field, or of its middle alone: for hand-made scenes (preview). */
export function placesInField(layout: LayoutName | null): { readonly centers: readonly Point[]; readonly size: number } {
  return placesIn(WHOLE, layout === null ? MIDDLE : layoutOf(layout));
}

/** A figure of `grade` on a place of size `place`. */
export function radiusOf(grade: number, place: number): number {
  const share = SMALLEST_GRADE_SHARE * (LARGEST_GRADE_SHARE / SMALLEST_GRADE_SHARE) ** ((grade - 1) / (SIZE_GRADES - 1));
  return px((share * place) / 2);
}

/** What fixes where places sit in a box: a layout, or the middle alone. */
export type PlaceSet = Pick<Layout, 'points' | 'spread' | 'divider'>;

export const MIDDLE: PlaceSet = { points: [[0, 0]], spread: 'cells', divider: null };

/** A point in box units, ±1 the edges of the box, unrounded. */
export function boxPoint(box: Box, [x, y]: readonly [number, number]): Point {
  return [box.x + ((1 + x) * box.width) / 2, box.y + ((1 + y) * box.height) / 2];
}

/** A point of a layout in a box, unrounded. */
function pointIn(box: Box, set: PlaceSet, [x, y]: readonly [number, number]): Point {
  if (set.spread === 'box') return boxPoint(box, [x, y]);
  // Each axis has as many cells as the layout has distinct values on it, so a band's long side holds more places.
  const cells = (axis: 0 | 1): number => new Set(set.points.map((point) => point[axis])).size;
  const share = (axis: 0 | 1): number => 1 - 1 / cells(axis);
  return boxPoint(box, [x * share(0), y * share(1)]);
}

/** How far a point is from the infinite line through two points. */
function distanceToLine([x, y]: Point, [[x1, y1], [x2, y2]]: readonly [Point, Point]): number {
  return Math.abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Centers and place size of a layout in a box. A place is as large as its room: twice the distance to the nearest
 * neighboring place's boundary, to the edge of the box and to the dividing line, so no figure crosses any of them.
 */
export function placesIn(box: Box, set: PlaceSet): { readonly centers: readonly Point[]; readonly size: number } {
  const exact = set.points.map((point) => pointIn(box, set, point));
  const divider = set.divider === null ? null : ([boxPoint(box, set.divider[0]), boxPoint(box, set.divider[1])] as const);
  const rooms = exact.map((center, index) => {
    const toNeighbor = exact.filter((_other, other) => other !== index).map((other) => Math.hypot(other[0] - center[0], other[1] - center[1]) / 2);
    const toEdge = [center[0] - box.x, box.x + box.width - center[0], center[1] - box.y, box.y + box.height - center[1]];
    const toLine = divider === null ? [] : [distanceToLine(center, divider)];
    return Math.min(...toNeighbor, ...toEdge, ...toLine);
  });
  return { centers: exact.map(([x, y]) => [px(x), px(y)] as const), size: px(2 * Math.min(...rooms)) };
}

/** The size of a figure without a size rule: grade 3, about 0.7 of the place. */
export const BASE_GRADE = 3;

/** The lowest grade of the size scale, which a size rule or size noise may reach. */
export const SMALLEST_GRADE = 1;

export function regionsOf(arrangement: Arrangement, count: number): readonly Region[] {
  if (arrangement === 'nesting') return ['outer', 'inner'];
  if (arrangement !== 'separate') return Array.from({ length: count }, () => 'whole' as const);
  return count === 2 ? ['start', 'end'] : ['start', 'middle', 'end'];
}

/** The figure a layer writes into: layers share one in a bundle, and have their own otherwise. */
export function figureIndex(arrangement: Arrangement, layer: number): number {
  return arrangement === 'bundle' || arrangement === 'single' ? 0 : layer;
}

/** The inner figure sits in the middle of the outer one, inside its free area: for a spiral, the smallest hole. */
export function innerBox(outer: readonly Pick<Element, 'center' | 'radius' | 'type' | 'strokes'>[], mostStrokes: number, gap: number): Box {
  const shape = outer[0];
  if (shape === undefined) return WHOLE;
  const hole = shape.strokes === undefined ? null : spiralHoleRadius(shape.type, shape.radius, mostStrokes, gap);
  return boxAround(shape.center, hole === null ? 2 * shape.radius * INNER_SHARE : 2 * spiralInnerRoom(hole));
}

export function boxAround(center: Point, side: number): Box {
  return { x: center[0] - side / 2, y: center[1] - side / 2, width: side, height: side };
}

export function gradesFrom(grade: number): readonly number[] {
  return Array.from({ length: SIZE_GRADES - grade + 1 }, (_unused, index) => grade + index);
}

export function isBand(region: Region): region is RegionPosition {
  return region === 'start' || region === 'middle' || region === 'end';
}
