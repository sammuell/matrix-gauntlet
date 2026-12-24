// One field of the matrix, or one option: the separations, then every element of the scene as it stands, in
// one group that writes their shared fill and stroke once, all offset by the field's corner. An element has a halo
// when the scene says so; separations, dividing lines and frames never have one.
import { SHAPES } from '../generator/pools.ts';
import { DOT, STROKE } from '../legibility.ts';
import type { Element, Picture, Point, Separation } from '../scene.ts';
import { FILL_COLORS, GUIDE_COLOR, LINE_COLOR } from './colors.ts';
import { withHalo } from './halo.ts';
import { sectorFillOf } from './sectors.ts';
import { separationOf } from './separations.ts';
import { cornersOf, outlineOf, spiralOf, STROKE_WIDTH, type LineStyle, type Shape, type ShapeType, type SpiralCorners, type StrokeWidth } from './shapes.ts';
import { element, groupOf, type SvgElement } from './svg.ts';

export interface FieldContext {
  /** Prefix of every id in the field, unique in its SVG, e.g. "m-4-" for field 4 of the matrix. */
  readonly idPrefix: string;
  /** The gap of every spiral of the puzzle (spiralGapOf). */
  readonly spiralGap: number;
  /** Id of the halo filter of the SVG (haloFilter), defined by the SVG when an element carries `halo`. */
  readonly haloId: string;
}

export function drawField(elements: Picture, separations: readonly Separation[], [x, y]: Point, context: FieldContext): SvgElement {
  return element('g', { transform: `translate(${x} ${y})` }, [
    ...separations.map(separationOf),
    groupOf(elements.map((drawn, index) => {
      const node = elementOf(drawn, `${context.idPrefix}${index}`, context);
      return drawn.halo === true ? withHalo(node, context.haloId) : node;
    })),
  ]);
}

/** Round caps close the corners where two strokes meet. */
function strokeOf(drawn: Element): SvgElement {
  const [[x1, y1], [x2, y2]] = drawn.ends ?? [drawn.center, drawn.center];
  const width = STROKE_WIDTH[drawn.strokeWidth as StrokeWidth];
  return element('line', { x1, y1, x2, y2, stroke: LINE_COLOR, 'stroke-width': width, 'stroke-linecap': 'round' });
}

function elementOf(drawn: Element, id: string, context: FieldContext): SvgElement {
  if (drawn.type === STROKE) return strokeOf(drawn);
  const fill = fillOf(drawn.fill);
  if (drawn.type === DOT) {
    const [cx, cy] = drawn.center;
    return element('circle', { cx, cy, r: drawn.radius, fill });
  }
  const shape: Shape = {
    type: shapeTypeOf(drawn.type),
    center: [drawn.center[0], drawn.center[1]],
    radius: drawn.radius,
    fill,
    lineStyle: drawn.lineStyle as LineStyle,
    strokeWidth: drawn.strokeWidth as StrokeWidth,
    rotation: drawn.rotation,
  };
  if (drawn.strokes !== undefined) {
    const { type, fill: _unfilled, ...spiral } = shape;
    return spiralOf({ ...spiral, corners: cornersOf(type) as SpiralCorners, strokes: drawn.strokes, outerStroke: drawn.outerStroke ?? 1, gap: context.spiralGap });
  }
  if (drawn.sectors !== undefined) {
    const fill = { sectors: drawn.sectors, sectorStart: drawn.sectorStart ?? 0, pieces: drawn.sectorPieces ?? EIGHTHS, direction: drawn.sectorDirection ?? CLOCKWISE };
    return sectorFillOf(shape, fill, id);
  }
  return outlineOf(shape);
}

/** The shape a scene names; throws on an unknown shape, since definitions are read from JSON. */
function shapeTypeOf(type: string): ShapeType {
  if (!SHAPES.includes(type)) throw new Error(`Unknown shape ${type}`);
  return type as ShapeType;
}

function fillOf(name: string): string {
  const color = FILL_COLORS[name];
  if (color === undefined) throw new Error(`Unknown fill ${name}`);
  return color;
}

/** Size of a field and of an option in px: drawn at this size and never scaled, so every limit holds. */
export const FIELD_SIZE = 100;
const FRAME_WIDTH = 2.5;
/** Definitions written before the division k divide every shape into eighths, and fill clockwise. */
const EIGHTHS = 8;
const CLOCKWISE = 'clockwise';

/** The frame of a field, drawn inside it, so an option stays exactly FIELD_SIZE wide. */
export function frame(): SvgElement {
  const inset = FRAME_WIDTH / 2;
  const side = FIELD_SIZE - FRAME_WIDTH;
  return element('rect', { x: inset, y: inset, width: side, height: side, fill: 'none', stroke: GUIDE_COLOR, 'stroke-width': FRAME_WIDTH });
}

/** Whether any element of the pictures carries a halo, so its SVG must define the filter. */
export function needsHalo(pictures: readonly (Picture | null)[]): boolean {
  return pictures.some((picture) => (picture ?? []).some((drawn) => drawn.halo === true));
}
