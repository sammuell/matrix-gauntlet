// Sector fill: the shape divided from the center of its circumcircle into pieces, some filled black,
// clipped by the outline, with thin dividing lines that show on filled pieces too, and the outline drawn on top
// (docs/drawing.md).
import { LINE_COLOR, WHITE } from './colors.ts';
import { SECTOR_PIECES } from '../legibility.ts';
import { isSectorDirection, SECTOR_DIRECTIONS, type SectorDirection } from '../scene.ts';
import { STROKE_WIDTH, TRIANGLE_CORNERS, cornerTurns, cornersOf, outlineOf, type Point, type Shape } from './shapes.ts';
import { element, formatNumber, type SvgElement } from './svg.ts';

export type { SectorDirection };

export interface SectorFill {
  /** Pieces filled black, 0 to `pieces`: at 0 the figure shows only its dividing lines. */
  sectors: number;
  /** First filled piece, counted clockwise from piece 0, 0 to `pieces` − 1. */
  sectorStart: number;
  /** The division k, 2 to 8: pieces of equal angle, but for a triangle divided through its corners. */
  pieces: number;
  /** The way the filled pieces run from the start piece. */
  direction: SectorDirection;
}

const TOP = -Math.PI / 2;
const DEGREES = 180;
/** Polygons whose corners can carry the dividing lines: triangle to octagon. */
const POLYGON_CORNERS = { min: 3, max: 8 } as const;
/**
 * How far the outer points of a piece lie, in radii. Its outer edge then stays past the outline, so the clip and not
 * the piece gives the edge: even halves stay 1.41 radii out, and no outline reaches farther than 1.
 */
const PIECE_REACH = 2;

const pointData = ([x, y]: Point): string => `${formatNumber(x)},${formatNumber(y)}`;

/** Checks the fill; throws, since definitions are read from JSON. */
function checkFill({ sectors, sectorStart, pieces, direction }: SectorFill): void {
  if (!isSectorDirection(direction)) throw new Error(`A sector fill runs ${SECTOR_DIRECTIONS.join(' or ')}, not ${String(direction)}`);
  if (!(Number.isInteger(pieces) && pieces >= SECTOR_PIECES.min && pieces <= SECTOR_PIECES.max)) {
    throw new Error(`A shape is divided into ${SECTOR_PIECES.min} to ${SECTOR_PIECES.max} pieces, not ${String(pieces)}`);
  }
  if (!(Number.isInteger(sectors) && sectors >= 0 && sectors <= pieces)) {
    throw new Error(`A sector fill fills 0 to ${pieces} pieces, not ${String(sectors)}`);
  }
  if (!(Number.isInteger(sectorStart) && sectorStart >= 0 && sectorStart < pieces)) {
    throw new Error(`Sector start is a piece from 0 to ${pieces - 1}, not ${String(sectorStart)}`);
  }
}

/** Whether a piece lies within `sectors` pieces from `sectorStart` in the fill's direction, wrapping around past the last one. */
function isFilled(piece: number, { sectors, sectorStart, pieces, direction }: SectorFill): boolean {
  const ahead = direction === 'clockwise' ? piece - sectorStart : sectorStart - piece;
  return (ahead + pieces) % pieces < sectors;
}

/**
 * The angles of the dividing lines, in radians clockwise from the top of the unturned shape, piece i running from
 * entry i to entry i + 1. They run through the corners when k equals the corners of a polygon, and on the triangle
 * with twice that also through the middles of its sides; else they cut equal angles, from the top.
 */
function boundaryTurns(type: Shape['type'], pieces: number): number[] {
  const corners = cornersOf(type);
  if (corners === TRIANGLE_CORNERS && pieces === 2 * corners) return closed(cornerTurns(corners)).flatMap(withMiddle).slice(0, pieces + 1);
  if (corners >= POLYGON_CORNERS.min && corners <= POLYGON_CORNERS.max && corners === pieces) return closed(cornerTurns(corners));
  return Array.from({ length: pieces + 1 }, (_, index) => (2 * Math.PI * index) / pieces);
}

/** The turns of one cycle, ending where it began. */
function closed(turns: readonly number[]): number[] {
  return [...turns, (turns[0] ?? 0) + 2 * Math.PI];
}

/** A turn and, unless it is the last, the one halfway to the next. */
function withMiddle(turn: number, index: number, turns: readonly number[]): number[] {
  const next = turns[index + 1];
  return next === undefined ? [turn] : [turn, (turn + next) / 2];
}

/**
 * The shape with its sector fill, as one group: the clip path (a copy of the outline), the clipped
 * pieces and dividing lines, then the outline unfilled on top. `clipId` must be unique in the SVG.
 */
export function sectorFillOf(shape: Shape, fill: SectorFill, clipId: string): SvgElement {
  checkFill(fill);
  const { pieces: count } = fill;
  const { center } = shape;
  const reach = shape.radius * PIECE_REACH;
  const turns = boundaryTurns(shape.type, count);
  const top = TOP + ((shape.rotation ?? 0) * Math.PI) / DEGREES;
  const pointAt = (turn: number): Point => [center[0] + reach * Math.cos(top + turn), center[1] + reach * Math.sin(top + turn)];
  const turnAt = (index: number): number => turns[index] ?? 0;
  const boundary = (index: number): Point => pointAt(turnAt(index));
  const indexes = Array.from({ length: count }, (_, index) => index);

  const pieces = indexes.map((index) => element('path', {
    // Through the middle of its angle too: the two ends of a half lie on one line with the center.
    d: `M${[center, boundary(index), pointAt((turnAt(index) + turnAt(index + 1)) / 2), boundary(index + 1)].map(pointData).join('L')}Z`,
    fill: isFilled(index, fill) ? LINE_COLOR : WHITE,
  }));
  // A line between two filled pieces would vanish in the text color, so it takes the surface color there.
  const betweenFilled = (index: number): boolean => isFilled(index, fill) && isFilled((index + count - 1) % count, fill);
  const linesIn = (color: string, lines: readonly number[]): SvgElement[] => (lines.length === 0 ? [] : [element('path', {
    d: lines.map((index) => `M${pointData(center)}L${pointData(boundary(index))}`).join(''),
    stroke: color,
  })]);
  const dividingLines = element('g', { fill: 'none', 'stroke-width': STROKE_WIDTH.thin }, [
    ...linesIn(LINE_COLOR, indexes.filter((index) => !betweenFilled(index))),
    ...linesIn(WHITE, indexes.filter(betweenFilled)),
  ]);

  const outline = outlineOf(shape);
  const clip = element('clipPath', { id: clipId }, [
    element('path', { d: String(outline.attributes['d']), transform: String(outline.attributes['transform']) }),
  ]);
  const clipped = element('g', { 'clip-path': `url(#${clipId})` }, [element('g', {}, pieces), dividingLines]);
  return element('g', {}, [clip, clipped, { ...outline, attributes: { ...outline.attributes, fill: 'none' } }]);
}
