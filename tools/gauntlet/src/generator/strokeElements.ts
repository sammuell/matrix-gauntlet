/** The elements of a stroke figure: one straight line per place, and the center dot the rays start from. */

import type { Layout, Segment, StrokeLayoutName } from '../layouts.ts';
import { CENTER_DOT_RADIUS, DOT, DOT_FILL, DOT_GRADE, NO_FILL, STROKE, STROKE_BOX_SIDE, STROKE_FIGURE_WIDTH } from '../legibility.ts';
import type { Element, Picture, Point, Region } from '../scene.ts';
import { BASE_GRADE, boxAround, boxPoint, px, USABLE, type Box } from './fieldGeometry.ts';

/** The strokes of a layout across a box, in px, in the order of its places. */
export function strokeEnds(box: Box, layout: Layout): readonly Segment[] {
  const inBox = (point: Point): Point => {
    const [x, y] = boxPoint(box, point);
    return [px(x), px(y)];
  };
  return (layout.segments ?? []).map(([from, to]) => [inBox(from), inBox(to)]);
}

const UNTURNED = { lineStyle: 'solid', rotation: 0 } as const;

function strokeElement(region: Region, place: string, ends: Segment): Element {
  const [[x1, y1], [x2, y2]] = ends;
  return {
    ...UNTURNED,
    region,
    place,
    center: [px((x1 + x2) / 2), px((y1 + y2) / 2)],
    radius: px(Math.hypot(x2 - x1, y2 - y1) / 2),
    type: STROKE,
    size: BASE_GRADE,
    fill: NO_FILL,
    strokeWidth: STROKE_FIGURE_WIDTH,
    ends,
  };
}

/** Without it an empty field of rays would not tell where the rays start. */
function centerDot(region: Region, center: Point): Element {
  return { ...UNTURNED, region, place: null, center, radius: CENTER_DOT_RADIUS, type: DOT, size: DOT_GRADE, fill: DOT_FILL, strokeWidth: STROKE_FIGURE_WIDTH };
}

/** Where a figure is drawn. */
export interface Spot {
  readonly region: Region;
  readonly box: Box;
}

/** The side of a layout's square in a box: its side in the whole field, less by as much as the region is smaller. */
export function strokeSide(box: Box, name: StrokeLayoutName): number {
  return (STROKE_BOX_SIDE[name] * Math.min(box.width, box.height)) / USABLE;
}

/** The strokes at `indexes` of a stroke layout, in the middle of the region's box. */
export function strokeElements({ region, box }: Spot, layout: Layout, indexes: readonly number[]): Picture {
  const name = layout.name as StrokeLayoutName;
  const middle: Point = [px(box.x + box.width / 2), px(box.y + box.height / 2)];
  const ends = strokeEnds(boxAround(middle, strokeSide(box, name)), layout);
  const strokes = indexes.flatMap((index) => {
    const stroke = ends[index];
    return stroke === undefined ? [] : [strokeElement(region, `${name}:${index}`, stroke)];
  });
  return name === 'rays' ? [...strokes, centerDot(region, middle)] : strokes;
}
