/**
 * Every drawing limit, in one place (docs/drawing.md, "Dimensions", keeps the reasons at length). The generator, the
 * verifier's `legibility` check and the renderer read their numbers from here. Each limit says what would become
 * unreadable without it: these rules keep growing, and the reason is what keeps one from being removed as arbitrary.
 */

import type { Segment, StrokeLayoutName } from './layouts.ts';

/** The shape of a drawn element, as far as legibility depends on it. */
export interface Shape {
  readonly type: string;
  readonly lineStyle: string;
  readonly strokeWidth: string;
  /** Filled sectors, when the shape is divided into sectors. */
  readonly sectors?: number;
  /** Unknown means any fill: the limits that guard a fill then apply. */
  readonly fill?: string;
}

export interface SizedShape extends Shape {
  /** Radius of the circumcircle in px. */
  readonly radius: number;
}

/**
 * Below 7 px a shape is a speck: a triangle at 7 px is about 11 px wide, the least whose shape still shows. 7, not 8
 * (lowered 2026-12-17), so that side as sign still fits the band of a separate layer.
 */
export const MIN_RADIUS = 7;
/** A thick outline fills a small shape until it reads as a blot. */
const MIN_THICK_RADIUS = 16;
/** Dashes and dots need room for a few of them per side, or the outline reads as a few loose marks. */
const MIN_DASHED_RADIUS = 16;
/** Thick dashes are long dashes: they need twice the room. */
const MIN_THICK_DASHED_RADIUS = 26;
/** Waves and zigzags need several periods per side, or the corners of the shape vanish among them. */
const MIN_WAVY_RADIUS = 26;
/** Heptagon and octagon below 20 px are indistinguishable from the hexagon and the circle. */
const MIN_MANY_CORNERS_RADIUS = 20;
/** Below 12 px the arrow's shaft, 0.6 of the radius wide, leaves too little inside a medium outline for its fill to read. */
export const MIN_ARROW_RADIUS = 12;
/** Below 14 px a medium outline fills the dart between tip and notch, so a white dart reads as black. */
export const MIN_DART_RADIUS = 14;
const SHAPE_RADIUS: Readonly<Record<string, number>> = { arrow: MIN_ARROW_RADIUS, dart: MIN_DART_RADIUS };
/**
 * Arrow and dart limits guard the fill inside them, not the outline: solid black has no inside left to read, so it
 * keeps the 7 px of every shape, where head, shaft and notch still show in all 8 directions (by eye at 6–12 px;
 * at 6 px a medium outline merges the arrow's head and shaft).
 */
export const SMALL_SHAPE_FILL = 'black';
/** Sectors below 20 px are too thin to count; 8 pieces are the narrowest a shape is divided into, so this covers every k. */
const MIN_SECTORS_RADIUS = 20;
/** A shape is divided into 2 to 8 pieces: fewer is no division, more pieces are too narrow to count at 20 px. */
export const SECTOR_PIECES = { min: 2, max: 8 } as const;
/** Halves, quarters and eighths: read by symmetry on any shape, so they never weigh as an uneven division. */
export const EVEN_SECTOR_PIECES: readonly number[] = [2, 4, 8];
/**
 * Lens and teardrop are thin: at 7 or 8 pieces the pieces across a lens's narrow side become slivers that cannot be
 * counted; up to 6 they stay readable at 20 px (amended after the preview).
 */
const THIN_SHAPES: readonly string[] = ['lens', 'teardrop'];
export const MAX_THIN_SECTOR_PIECES = 6;
/** Arrow and dart are never divided: their pieces would be slivers along the shaft and across the notch. */
const UNDIVIDED_SHAPES: readonly string[] = ['arrow', 'dart'];

/** The most pieces a shape may be divided into, 0 for one never divided; null for a shape that may change within the layer, which may be thin. */
export function maxSectorPieces(type: string | null): number {
  if (type !== null && UNDIVIDED_SHAPES.includes(type)) return 0;
  return type === null || THIN_SHAPES.includes(type) ? MAX_THIN_SECTOR_PIECES : SECTOR_PIECES.max;
}
/**
 * A dot is counted, never recognized, so the 7 px minimum does not apply; below 3 px it vanishes beside the frame
 * and the stroke widths.
 */
export const MIN_DOT_RADIUS = 3;
/**
 * An element on a filled area of an earlier layer is drawn with a halo of this width in the surface color: without
 * it, same-colored elements merge, e.g. black count dots on a black sector fill (IX/15). 1 px parts them; at
 * 2 px the halos of neighboring spiral turns merged into one white area at a gap of 6.
 */
export const HALO_WIDTH = 1;
export const DOT = 'dot';
/** A dot is filled in the text color: an outline at that size would read as a speck of the same color anyway. */
export const DOT_FILL = 'black';
/** A dot takes the largest grade of its place, so it is as easy to count as the place allows. */
export const DOT_GRADE = 4;

const THICK = 'thick';
const SOLID = 'solid';
const DASHED_STYLES: readonly string[] = ['longDash', 'shortDash', 'dashDot', 'dotted'];
const WAVY_STYLES: readonly string[] = ['wavy', 'zigzag'];
const MANY_CORNERS: readonly string[] = ['heptagon', 'octagon'];

/** The least radius at which the shape stays readable: the largest limit that applies to it. */
export function minimumRadius(shape: Shape): number {
  if (shape.type === DOT) return MIN_DOT_RADIUS;
  const thick = shape.strokeWidth === THICK;
  const limits = [MIN_RADIUS];
  if (thick) limits.push(MIN_THICK_RADIUS);
  if (DASHED_STYLES.includes(shape.lineStyle)) limits.push(thick ? MIN_THICK_DASHED_RADIUS : MIN_DASHED_RADIUS);
  if (WAVY_STYLES.includes(shape.lineStyle)) limits.push(MIN_WAVY_RADIUS);
  if (MANY_CORNERS.includes(shape.type)) limits.push(MIN_MANY_CORNERS_RADIUS);
  if (shape.fill !== SMALL_SHAPE_FILL) limits.push(SHAPE_RADIUS[shape.type] ?? MIN_RADIUS);
  if ((shape.sectors ?? 0) > 0) limits.push(MIN_SECTORS_RADIUS);
  return Math.max(...limits);
}

/** A stroke of a stroke figure is all ink: its width, not its radius, decides whether it reads. */
export function isLegibleSize(shape: SizedShape): boolean {
  if (shape.type === STROKE) return shape.strokeWidth === STROKE_FIGURE_WIDTH;
  return shape.radius >= minimumRadius(shape);
}

/**
 * The styles of a pool that every element can show: a style whose minimum radius the smallest element of the puzzle
 * does not reach would turn that element into loose marks. Solid always fits, so the result is never empty.
 */
export function lineStylesThatFit(pool: readonly string[], smallestRadius: number, widestStroke: string): readonly string[] {
  return pool.filter((lineStyle) => lineStyle === SOLID || minimumRadius({ type: 'circle', lineStyle, strokeWidth: widestStroke }) <= smallestRadius);
}

/**
 * A count element is counted, not recognized: where its shape would fall below the 7 px minimum it is drawn as a dot,
 * so count keeps its layouts and grades even in small regions.
 */
export function countAsDots(smallestRadius: number): boolean {
  return smallestRadius < MIN_RADIUS;
}

/**
 * Counted lines stay solid: dashed and dotted lines fake gaps and ends, wavy and zigzag fake corners and
 * intersections, so the count would be wrong.
 */
export const COUNTED_LINE_STYLE = SOLID;

// Spiral (docs/drawing.md, "Spiral")

/** Most strokes per spiral shape: 2.5 turns; more turns crowd the hole shut and cannot be counted. */
export const SPIRAL_STROKE_CAPS: Readonly<Record<string, number>> = { triangle: 7, square: 10, pentagon: 12, hexagon: 15 };
/** A two-ended spiral of a single stroke is one line: neither end of it can be told. */
export const SPIRAL_MIN_STROKES_BETWEEN_ENDS = 2;

/** Whether the strokes from the outer end to the inner end, both counted, are too few to read. */
export function tooFewStrokes(inner: number, outer: number): boolean {
  return inner - outer + 1 < SPIRAL_MIN_STROKES_BETWEEN_ENDS;
}

/** The gap between neighboring turns: 6 px leaves white between them even at thick width. */
const SPIRAL_GAP = 6;
/** Waves of neighboring turns come within gap − 2 × amplitude; at 6 px they touch, 8 px leaves white between them. */
const SPIRAL_WAVE_GAP = 8;
/** The only gaps a spiral is drawn with; any other would change its shape between puzzles for no rule. */
export const SPIRAL_GAPS: readonly number[] = [SPIRAL_GAP, SPIRAL_WAVE_GAP];
/** The complete spiral fits the usable area of the field, so every field shows it at the same size. */
export const SPIRAL_MAX_EXTENT = 90;
/** A spiral that fills the whole field: the hexagon reaches the extent with this radius. */
export const SPIRAL_FULL_RADIUS = SPIRAL_MAX_EXTENT / 2;
/** An inner figure closer than 4 px to the innermost turn merges with it. */
const SPIRAL_INNER_CLEARANCE = 4;
/** Short dashes vanish on short strokes, so the strokes could not be counted. */
const SPIRAL_FORBIDDEN_STYLES: readonly string[] = ['shortDash'];
/** Dots blur the corners of a spiral with many short strokes; on 3 and 4 corners the strokes stay long enough. */
const SPIRAL_DOTTED_SHAPES: readonly string[] = ['triangle', 'square'];
/** Thick waves leave no white between neighboring turns even at the 8 px gap. */
const SPIRAL_WAVY_STROKE_WIDTHS: readonly string[] = ['thin', 'medium'];
const THICKEST_STROKE = 'thick';
/** The triangle's hole is too small for an inner figure: at most 14 px, less the clearance, leaves no readable shape. */
const SPIRAL_HOLELESS_SHAPES: readonly string[] = ['triangle'];

/**
 * The styles of a pool a line style rule may draw on a spiral: those every spiral shape shows, at every stroke width
 * the figure takes.
 */
export function spiralRuleStyles(pool: readonly string[], widthVaries: boolean): readonly string[] {
  return pool.filter((lineStyle) =>
    Object.keys(SPIRAL_STROKE_CAPS).every((type) => spiralLineStyleAllowed(type, lineStyle)) &&
    (!widthVaries || spiralStrokeWidthAllowed(lineStyle, THICKEST_STROKE)));
}

/** One gap for every spiral of a puzzle, so the spiral keeps its shape when the line style changes. */
export function spiralGap(lineStyles: Iterable<string>): number {
  return [...lineStyles].some((style) => WAVY_STYLES.includes(style)) ? SPIRAL_WAVE_GAP : SPIRAL_GAP;
}

export function spiralLineStyleAllowed(type: string, lineStyle: string): boolean {
  if (SPIRAL_FORBIDDEN_STYLES.includes(lineStyle)) return false;
  return lineStyle !== 'dotted' || SPIRAL_DOTTED_SHAPES.includes(type);
}

export function spiralStrokeWidthAllowed(lineStyle: string, strokeWidth: string): boolean {
  return !WAVY_STYLES.includes(lineStyle) || SPIRAL_WAVY_STROKE_WIDTHS.includes(strokeWidth);
}

export function spiralHoldsInnerFigure(type: string): boolean {
  return !SPIRAL_HOLELESS_SHAPES.includes(type);
}

/** The largest radius an inner figure may take in a hole of `holeRadius`. */
export function spiralInnerRoom(holeRadius: number): number {
  return holeRadius - SPIRAL_INNER_CLEARANCE;
}

export function innerFitsSpiralHole(innerRadius: number, holeRadius: number): boolean {
  return innerRadius <= spiralInnerRoom(holeRadius);
}

/**
 * The hole a spiral of `strokes` leaves, counted from the outer end: the outermost turn has the inradius of its
 * polygon, and each full turn (one stroke per corner) moves the line one gap inward. More strokes, smaller hole.
 */
export function spiralHoleRadius(type: string, outerRadius: number, strokes: number, gap: number): number {
  const corners = CORNERS[type] ?? 0;
  return outerRadius * Math.cos(Math.PI / corners) - (gap * strokes) / corners;
}

/**
 * The most strokes a spiral of `radius` can show: a hole of at least one gap keeps the innermost turn apart from
 * the turn across it, so the strokes stay countable; never more than the cap of its shape. The triangle's hole is too
 * small to rely on, so a triangle spiral is wound only at full size, where its cap holds. Fewer strokes than one
 * turn, one per corner, do not read as a spiral, so a shape with room for less holds none.
 */
export function spiralMaxStrokes(type: string, radius: number, gap: number): number {
  const cap = SPIRAL_STROKE_CAPS[type] ?? 0;
  if (SPIRAL_HOLELESS_SHAPES.includes(type)) return radius >= SPIRAL_FULL_RADIUS ? cap : 0;
  const corners = CORNERS[type] ?? 0;
  const roomy = Math.floor(((radius * Math.cos(Math.PI / corners) - gap) * corners) / gap);
  return roomy < corners ? 0 : Math.min(cap, roomy);
}

// Nesting (docs/drawing.md, "Dimensions")

/** These leave at least 0.7 r free around the center; triangle, lens and teardrop are too narrow for an inner figure. */
export const OUTER_SHAPES: readonly string[] = ['circle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon'];
/**
 * Overlaid layers draw bare outlines: a filled shape, or a white one drawn later, would hide what another
 * layer draws on the same place.
 */
export const NO_FILL = 'none';
/** White, so an inner figure of any fill shows on it; black on black was invisible. */
export const OUTER_FILL = 'white';
/** The largest grade, so the inner figure gets the most room. */
export const OUTER_GRADE = 4;
/** The inner box is 0.6 of the outer radius: room for a 2×2 grid, and about 4 px clear of the outline. */
export const INNER_SHARE = 0.6;

export function outerShapeAllowed(type: string): boolean {
  return OUTER_SHAPES.includes(type);
}

// Confusion (docs/drawing.md, "Dimensions")

/** Below 26 px, or with any line style but solid, many corners are hard to tell apart from each other and from a circle. */
const CONFUSION_RADIUS = 26;
const CONFUSION_CORNERS = 6;
const CORNERS: Readonly<Record<string, number>> = { circle: 0, triangle: 3, square: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 };

/**
 * Whether two shapes may be mistaken for each other: a circle and a polygon of 6 corners or more, or two such polygons
 * with neighboring corner counts. Options that differ only in such shapes would make the solution a guess.
 */
export function isConfusable(a: string, b: string, look: { readonly lineStyle: string; readonly radius: number }): boolean {
  if (look.lineStyle === SOLID && look.radius >= CONFUSION_RADIUS) return false;
  const [first, second] = [CORNERS[a], CORNERS[b]];
  if (first === undefined || second === undefined || first === second) return false;
  const [fewer, more] = first < second ? [first, second] : [second, first];
  if (more < CONFUSION_CORNERS) return false;
  return fewer === 0 || (fewer >= CONFUSION_CORNERS && more - fewer === 1);
}

// Stroke figures (docs/drawing.md, "Dimensions")

export const STROKE = 'stroke';
/** Thin strokes are as faint as the frame; thick ones merge where eight of them meet in the center. */
export const STROKE_FIGURE_WIDTH = 'medium';
/** Parallel strokes or loose ends closer than this read as one thick stroke, or as meeting. */
export const MIN_STROKE_SPACING = 12;
/** Counted rays stand 45° apart, so their ends are this far apart at least (chord of 45°). */
export const MIN_RAY_LENGTH = Math.ceil(MIN_STROKE_SPACING / (2 * Math.sin(Math.PI / 8)));
/** The rays start at this dot, larger than the knot of their ends alone. */
export const CENTER_DOT_RADIUS = 4;
/**
 * The side of the square each layout is drawn in: the rays stay clear of the frame with their round caps, the block of
 * squares reads as squares rather than as frames of the field, and the box, half as high, is wider than both but keeps
 * its long sides off the frame.
 */
export const STROKE_BOX_SIDE: Readonly<Record<StrokeLayoutName, number>> = { rays: 84, squareBlock: 70, diagonalBox: 80 };

/** Ends and offsets are rounded to 0.1 px: closer than this is the same point or the same line. */
const SAME_PX = 0.5;

function tooClose(distance: number): boolean {
  return distance > SAME_PX && distance < MIN_STROKE_SPACING;
}

/** Whether two strokes can be told apart: their ends meet or stand apart, and so do the lines of parallel ones. */
export function strokesTellApart([a, b]: Segment, [c, d]: Segment): boolean {
  if ([a, b].some((end) => [c, d].some((other) => tooClose(Math.hypot(end[0] - other[0], end[1] - other[1]))))) return false;
  const [along, other] = [[b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]]] as const;
  const length = Math.hypot(along[0], along[1]);
  const isParallel = Math.abs(along[0] * other[1] - along[1] * other[0]) < SAME_PX * length;
  return !isParallel || !tooClose(Math.abs(along[0] * (c[1] - a[1]) - along[1] * (c[0] - a[0])) / length);
}
