// Sector fill: the shape divided from its circumcenter into pieces of equal angle, some filled black,
// clipped by the outline, with thin dividing lines that show on filled pieces too, and the outline drawn on top
// (docs/drawing.md).
import { LINE_COLOR, WHITE } from './colors.ts';
import { STROKE_WIDTH, circumcenter, outlineOf, type Point, type Shape } from './shapes.ts';
import { element, formatNumber, type SvgElement } from './svg.ts';

export interface SectorFill {
  /** Pieces filled black, 0 to PIECES: at 0 the figure shows only its dividing lines. */
  sectors: number;
  /** First filled piece, counted clockwise from the top, 0 to PIECES − 1. */
  sectorStart: number;
}

/** The scene counts sectors in eighths of a cycle. */
const PIECES = 8;
const PIECE_ANGLE = (2 * Math.PI) / PIECES;
const TOP = -Math.PI / 2;
/**
 * How far a piece reaches, in radii: past the outline even when it is wavy or a rotated triangle
 * reaches 1.15 radii, so the clip and not the piece gives the edge.
 */
const PIECE_REACH = 2;

const pointData = ([x, y]: Point): string => `${formatNumber(x)},${formatNumber(y)}`;

/** Checks the fill; throws, since definitions are read from JSON. */
function checkFill({ sectors, sectorStart }: SectorFill): void {
  if (!(Number.isInteger(sectors) && sectors >= 0 && sectors <= PIECES)) {
    throw new Error(`A sector fill fills 0 to ${PIECES} pieces, not ${String(sectors)}`);
  }
  if (!(Number.isInteger(sectorStart) && sectorStart >= 0 && sectorStart < PIECES)) {
    throw new Error(`Sector start is a piece from 0 to ${PIECES - 1}, not ${String(sectorStart)}`);
  }
}

/** Whether a piece lies within `sectors` pieces from `sectorStart`, wrapping around past the last one. */
function isFilled(piece: number, { sectors, sectorStart }: SectorFill): boolean {
  return (piece - sectorStart + PIECES) % PIECES < sectors;
}

/**
 * The shape with its sector fill, as one group: the clip path (a copy of the outline), the clipped
 * pieces and dividing lines, then the outline unfilled on top. `clipId` must be unique in the SVG.
 */
export function sectorFillOf(shape: Shape, fill: SectorFill, clipId: string): SvgElement {
  checkFill(fill);
  const center = circumcenter(shape);
  const reach = shape.radius * PIECE_REACH;
  const boundary = (index: number): Point => [
    center[0] + reach * Math.cos(TOP + index * PIECE_ANGLE),
    center[1] + reach * Math.sin(TOP + index * PIECE_ANGLE),
  ];
  const indexes = Array.from({ length: PIECES }, (_, index) => index);

  const pieces = indexes.map((index) => element('path', {
    d: `M${pointData(center)}L${pointData(boundary(index))}L${pointData(boundary(index + 1))}Z`,
    fill: isFilled(index, fill) ? LINE_COLOR : WHITE,
  }));
  // A line between two filled pieces would vanish in the text color, so it takes the surface color there.
  const betweenFilled = (index: number): boolean => isFilled(index, fill) && isFilled((index + PIECES - 1) % PIECES, fill);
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
