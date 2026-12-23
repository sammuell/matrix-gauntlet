// Outlines (shape, line style, stroke width) and polygon spirals as SVG elements.
// Merged from tools/shapes: the same geometry, without the DOM.
import { ARROW_SHAPES, CORNER_SHAPES } from '../generator/pools.ts';
import { SPIRAL_GAPS, SPIRAL_MAX_EXTENT, SPIRAL_STROKE_CAPS, spiralGap, spiralMaxStrokes, spiralLineStyleAllowed, spiralStrokeWidthAllowed } from '../legibility.ts';
import { LINE_COLOR, WHITE } from './colors.ts';
import { element, formatNumber, type SvgElement } from './svg.ts';

export type Point = [x: number, y: number];

/** One piece of the outline between two corners; t runs from 0 to 1. */
type Segment = (t: number) => Point;

/** A piece of the outline and, for an arc of a circle, its radius: written as an SVG arc instead of points. */
interface Piece {
  at: Segment;
  arcRadius: number | null;
}

const line = (at: Segment): Piece => ({ at, arcRadius: null });
const arc = (radius: number, at: Segment): Piece => ({ at, arcRadius: radius });

/** A shape by name: the corner scale, circle to octagon, and the arrows off it. */
export type ShapeType = (typeof CORNER_SHAPES)[number] | (typeof ARROW_SHAPES)[number];

/** The number of corners of a shape on the corner scale: 0 circle, 1 teardrop, 2 lens, 3–8 polygon; −1 off the scale. */
export function cornersOf(type: ShapeType): number {
  return (CORNER_SHAPES as readonly string[]).indexOf(type);
}

type DashedStyle = 'longDash' | 'shortDash' | 'dashDot' | 'dotted';
type WavyStyle = 'wavy' | 'zigzag';
export type LineStyle = 'solid' | DashedStyle | WavyStyle;

/** Stroke width grades and their width in px. */
export const STROKE_WIDTH = { thin: 1, medium: 2.5, thick: 4.5 } as const;
export type StrokeWidth = keyof typeof STROKE_WIDTH;

export interface Shape {
  type: ShapeType;
  center: Point;
  radius: number;
  lineStyle?: LineStyle;
  strokeWidth?: StrokeWidth;
  fill?: string;
  /** Rotation in degrees around the center. */
  rotation?: number;
}

// ---------- Settings ----------

/** A dot is a dash of almost zero length; round line caps make it round. */
const DOT = 0.01;

interface DashSettings {
  /** Alternating dash and gap in px, at thin stroke width. */
  pattern: number[];
  /** Does the pattern grow with the stroke width? Otherwise dots blur into a line when the stroke is thick. */
  scalesWithStroke: boolean;
}

const DASH_SETTINGS: Record<DashedStyle, DashSettings> = {
  longDash: { pattern: [10, 4], scalesWithStroke: false },
  shortDash: { pattern: [3, 9], scalesWithStroke: false },
  dashDot: { pattern: [9, 4, DOT, 4], scalesWithStroke: true },
  dotted: { pattern: [DOT, 4.5], scalesWithStroke: true },
};

/** Styles with dots need round line caps. */
const STYLES_WITH_ROUND_CAPS: LineStyle[] = ['dashDot', 'dotted'];

/** Dots slightly thicker than the line, so they stand out clearly. */
const DOT_EXTRA_WIDTH = 0.5;

interface WaveSettings {
  /** Length of one full wave, or from one zigzag peak to the next, in px. */
  wavelength: number;
  /** Points per wave: many for a smooth wave, 4 for a sharp zigzag. */
  samplesPerWave: number;
  /** Offset across the outline at position 0…1 within one wave, between −1 and 1. */
  profile: (phase: number) => number;
}

const SINE = (phase: number): number => Math.sin(2 * Math.PI * phase);
/** Offsets at the four quarter waves of a zigzag: middle, peak, middle, trough. */
const ZIGZAG_OFFSETS = [0, 1, 0, -1] as const;
const ZIGZAG = (phase: number): number =>
  ZIGZAG_OFFSETS[Math.round(phase * ZIGZAG_OFFSETS.length) % ZIGZAG_OFFSETS.length] as number;

/** Waves and zigzags stay the same at every stroke width. */
const WAVE_SETTINGS: Record<WavyStyle, WaveSettings> = {
  wavy: { wavelength: 16, samplesPerWave: 24, profile: SINE },
  zigzag: { wavelength: 8, samplesPerWave: 4, profile: ZIGZAG },
};

const WAVE_AMPLITUDE = 2;

/** Points per segment, used to measure lengths along the outline. */
const SAMPLES_PER_SEGMENT = 200;

/** Proportions of teardrop and lens, relative to the radius. */
const TEARDROP_BODY_OFFSET = 0.25;
const TEARDROP_BODY_RADIUS = 0.7;
const LENS_HALF_HEIGHT = 0.5;

/**
 * Proportions of arrow and dart, relative to the radius; tip at (0, −r), every corner within r of (0, 0). The shaft
 * is wide enough to read at the minimum radius, the head wide enough to show its direction at 45° steps.
 */
const ARROW_HEAD_BASE = -0.1;
const ARROW_HEAD_HALF_WIDTH = 0.6;
const ARROW_SHAFT_HALF_WIDTH = 0.3;
const ARROW_TAIL = 0.95;
const DART_BACK_HALF_WIDTH = 0.63;
const DART_BACK = 0.77;
const DART_NOTCH = 0.3;


// ---------- Shape geometry ----------

const TOP = -Math.PI / 2;
const SQUARE_CORNERS = 4;
export const TRIANGLE_CORNERS = 3;
/** The angle at the tip of the triangle: by eye, narrow enough to point and wide enough not to pass for a dart. */
const TRIANGLE_TIP = (50 * Math.PI) / 180;

/** Item at an index the code knows to exist; throws instead of going on with undefined. */
function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new Error(`No item at index ${index}`);
  return item;
}

function pointOnCircle(center: Point, radius: number, angle: number): Point {
  return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
}

function straightLine(from: Point, to: Point): Segment {
  return (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
}

function circleSegments(radius: number): Piece[] {
  return [arc(radius, (t) => pointOnCircle([0, 0], radius, TOP + 2 * Math.PI * t))];
}

/** Tip at the top, an arc below; the sides meet the arc tangentially. */
function teardropSegments(radius: number): Piece[] {
  const tip: Point = [0, -radius];
  const bodyCenter: Point = [0, radius * TEARDROP_BODY_OFFSET];
  const bodyRadius = radius * TEARDROP_BODY_RADIUS;
  const tipToCenter = bodyCenter[1] - tip[1];
  const tangentAngle = Math.acos(bodyRadius / tipToCenter);
  const arcStart = TOP + tangentAngle;
  const arcEnd = TOP + 2 * Math.PI - tangentAngle;
  const onBody = (angle: number) => pointOnCircle(bodyCenter, bodyRadius, angle);
  return [
    line(straightLine(tip, onBody(arcStart))),
    arc(bodyRadius, (t) => onBody(arcStart + (arcEnd - arcStart) * t)),
    line(straightLine(onBody(arcEnd), tip)),
  ];
}

/** Two equal arcs that meet in one corner on the left and one on the right. */
function lensSegments(radius: number): Piece[] {
  const halfHeight = radius * LENS_HALF_HEIGHT;
  const arcRadius = (radius ** 2 + halfHeight ** 2) / (2 * halfHeight);
  const centerOffset = arcRadius - halfHeight;
  const cornerAngle = Math.asin(centerOffset / arcRadius);
  const span = Math.PI - 2 * cornerAngle;
  const upperArc = (angle: number): Point => pointOnCircle([0, centerOffset], arcRadius, -angle);
  const mirror = ([x, y]: Point): Point => [x, -y];
  return [
    arc(arcRadius, (t) => upperArc(Math.PI - cornerAngle - span * t)),
    arc(arcRadius, (t) => mirror(upperArc(cornerAngle + span * t))),
  ];
}

/** Straight lines through the given corners, closed back to the first. */
function closedLines(corners: readonly Point[]): Piece[] {
  return corners.map((corner, k) => line(straightLine(corner, at(corners, (k + 1) % corners.length))));
}

/** A polygon with a corner at the top; the square stands on an edge. */
function polygonSegments(corners: number, radius: number): Piece[] {
  return closedLines(polygonVertices(corners, radius));
}

/** Corners of the polygon on its circle around (0, 0), clockwise from the top. */
function polygonVertices(corners: number, radius: number): Point[] {
  return cornerTurns(corners).map((turn) => pointOnCircle([0, 0], radius, TOP + turn));
}

/**
 * Where the corners of a polygon lie on its circle, in radians clockwise from the top. All are regular except the
 * triangle: isosceles, so that its tip shows which way it points; the square is turned to stand on an edge.
 */
export function cornerTurns(corners: number): number[] {
  if (corners === TRIANGLE_CORNERS) return [0, Math.PI - TRIANGLE_TIP, Math.PI + TRIANGLE_TIP];
  const first = corners === SQUARE_CORNERS ? Math.PI / 4 : 0;
  return Array.from({ length: corners }, (_, k) => first + (2 * Math.PI * k) / corners);
}

/** A shaft with a triangular head, tip at the top; corners clockwise from the tip. */
function arrowSegments(radius: number): Piece[] {
  const [head, headWidth, shaftWidth, tail] = [ARROW_HEAD_BASE, ARROW_HEAD_HALF_WIDTH, ARROW_SHAFT_HALF_WIDTH, ARROW_TAIL].map((share) => share * radius) as [number, number, number, number];
  return closedLines([[0, -radius], [headWidth, head], [shaftWidth, head], [shaftWidth, tail], [-shaftWidth, tail], [-shaftWidth, head], [-headWidth, head]]);
}

/** A triangular head with a notch at the back, tip at the top; corners clockwise from the tip. */
function dartSegments(radius: number): Piece[] {
  const [backWidth, back, notch] = [DART_BACK_HALF_WIDTH, DART_BACK, DART_NOTCH].map((share) => share * radius) as [number, number, number];
  return closedLines([[0, -radius], [backWidth, back], [0, notch], [-backWidth, back]]);
}

function segmentsFor(type: ShapeType, radius: number): Piece[] {
  switch (type) {
    case 'circle': return circleSegments(radius);
    case 'teardrop': return teardropSegments(radius);
    case 'lens': return lensSegments(radius);
    case 'arrow': return arrowSegments(radius);
    case 'dart': return dartSegments(radius);
    default: return polygonSegments(cornersOf(type), radius);
  }
}

// ---------- Sampling the outline ----------

interface SampledSegment {
  points: Point[];
  /** Radius of the circle the segment is an arc of; null for a straight segment. */
  arcRadius: number | null;
  /** Distance along the segment from its start to each point. */
  distances: number[];
  length: number;
}

function sample({ at: segment, arcRadius }: Piece): SampledSegment {
  const points: Point[] = [];
  const distances: number[] = [];
  for (let i = 0; i <= SAMPLES_PER_SEGMENT; i++) {
    const point = segment(i / SAMPLES_PER_SEGMENT);
    const previous = points[i - 1];
    distances.push(previous ? at(distances, i - 1) + Math.hypot(point[0] - previous[0], point[1] - previous[1]) : 0);
    points.push(point);
  }
  return { points, arcRadius, distances, length: at(distances, SAMPLES_PER_SEGMENT) };
}

/** Point at the given distance from the start, plus the normal to the outline at that point. */
function pointAtDistance(segment: SampledSegment, distance: number): { point: Point; normal: Point } {
  const { points, distances } = segment;
  let i = 1;
  while (i < SAMPLES_PER_SEGMENT && at(distances, i) < distance) i++;
  const [from, to] = [at(points, i - 1), at(points, i)];
  const [fromDistance, toDistance] = [at(distances, i - 1), at(distances, i)];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const stepLength = Math.hypot(dx, dy) || 1;
  const progress = (distance - fromDistance) / (toDistance - fromDistance || 1);
  return {
    point: [from[0] + dx * progress, from[1] + dy * progress],
    normal: [-dy / stepLength, dx / stepLength],
  };
}

/**
 * Lays waves or zigzags onto a segment. Each segment gets a whole number of them, starting and
 * ending at zero offset at the corners, so corners and tips stay sharp.
 */
function wavyPoints(segment: SampledSegment, settings: WaveSettings): Point[] {
  const waveCount = Math.max(1, Math.round(segment.length / settings.wavelength));
  const stepCount = waveCount * settings.samplesPerWave;
  const points: Point[] = [];
  for (let step = 0; step < stepCount; step++) {
    const { point, normal } = pointAtDistance(segment, (step / stepCount) * segment.length);
    const phase = (step % settings.samplesPerWave) / settings.samplesPerWave;
    const offset = WAVE_AMPLITUDE * settings.profile(phase);
    points.push([point[0] + normal[0] * offset, point[1] + normal[1] * offset]);
  }
  return points;
}

function isWavy(style: LineStyle): style is WavyStyle {
  return style in WAVE_SETTINGS;
}

function isDashed(style: LineStyle): style is DashedStyle {
  return style in DASH_SETTINGS;
}

function isKnownStyle(style: string): style is LineStyle {
  return style === 'solid' || style in DASH_SETTINGS || style in WAVE_SETTINGS;
}

function toPathData(points: Point[]): string {
  return 'M' + points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
}

/**
 * Path data of the plain outline: a line to each corner and every arc as two SVG arcs of half its span (an
 * arc command cannot draw a full circle), so a circle takes a few bytes instead of hundreds of points.
 */
function plainPathData(segments: SampledSegment[]): string {
  const point = ([x, y]: Point): string => `${formatNumber(x)},${formatNumber(y)}`;
  const quarter = SAMPLES_PER_SEGMENT / 4;
  const commands = segments.map(({ points, arcRadius }, index) => {
    const end = at(points, SAMPLES_PER_SEGMENT);
    if (arcRadius === null) return index === segments.length - 1 ? '' : `L${point(end)}`;
    const radius = formatNumber(arcRadius);
    const half = (from: number): string => {
      const [a, b, c] = [at(points, from), at(points, from + quarter), at(points, from + 2 * quarter)];
      // In SVG's y-down coordinates a positive turn from a over b to c runs clockwise: sweep flag 1.
      const clockwise = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0 ? 1 : 0;
      return `A${radius},${radius} 0 0 ${clockwise} ${point(c)}`;
    };
    return half(0) + half(2 * quarter);
  });
  return `M${point(at(at(segments, 0).points, 0))}${commands.join('')}Z`;
}

// ---------- Cache ----------
// Outlines are built around (0, 0), the center of their circumcircle; center and rotation go into the transform. So the geometry
// depends only on type and radius, the path only on type, radius and whether the line is wavy.
// A puzzle draws a few dozen distinct shapes at most and the command draws one puzzle, so the maps
// need no limit.

interface Geometry {
  segments: SampledSegment[];
  length: number;
}

const geometryCache = new Map<string, Geometry>();
const outlineCache = new Map<string, { d: string; length: number }>();

/** Sampled segments and length of a shape, computed once per type and radius. */
function geometry(type: ShapeType, radius: number): Geometry {
  const key = `${type}|${radius}`;
  let entry = geometryCache.get(key);
  if (!entry) {
    const segments = segmentsFor(type, radius).map(sample);
    const length = segments.reduce((sum, segment) => sum + segment.length, 0);
    entry = { segments, length };
    geometryCache.set(key, entry);
  }
  return entry;
}

/** Path data of the whole outline, around (0, 0), and its length. Dashed styles share the solid path. */
function outline(type: ShapeType, radius: number, style: LineStyle): { d: string; length: number } {
  const wave = isWavy(style) ? style : 'plain';
  const key = `${type}|${radius}|${wave}`;
  let entry = outlineCache.get(key);
  if (!entry) {
    const { segments, length } = geometry(type, radius);
    const d = wave === 'plain'
      ? plainPathData(segments)
      : toPathData(segments.flatMap((segment) => wavyPoints(segment, WAVE_SETTINGS[wave])));
    entry = { d, length };
    outlineCache.set(key, entry);
  }
  return entry;
}

// ---------- Dash patterns ----------

/** Width in px of a stroke width grade; throws on anything else, since definitions are read from JSON. */
function strokePx(strokeWidth: StrokeWidth): number {
  if (!Object.prototype.hasOwnProperty.call(STROKE_WIDTH, strokeWidth)) {
    throw new Error(`Unknown stroke width: ${String(strokeWidth)} (use thin, medium or thick)`);
  }
  return STROKE_WIDTH[strokeWidth];
}

/** Factor by which a growing pattern gets larger: 1 at thin, about 1.4 at medium, 2 at thick. */
function patternScale(px: number): number {
  return 1 + (px - STROKE_WIDTH.thin) / (STROKE_WIDTH.thick - STROKE_WIDTH.thin);
}

/** Stretches or squeezes the pattern slightly so it repeats a whole number of times around the outline, without a seam. */
function fitToLength(pattern: number[], contourLength: number): number[] {
  const repeatLength = pattern.reduce((sum, value) => sum + value, 0);
  const repeats = Math.max(1, Math.round(contourLength / repeatLength));
  const stretch = contourLength / repeats / repeatLength;
  return pattern.map((value) => value * stretch);
}

function dashArray(style: DashedStyle, px: number, contourLength: number): string {
  const { pattern, scalesWithStroke } = DASH_SETTINGS[style];
  const scale = scalesWithStroke ? patternScale(px) : 1;
  const scaled = pattern.map((value) => (value === DOT ? DOT : value * scale));
  return fitToLength(scaled, contourLength).map((value) => value.toFixed(2)).join(' ');
}

// ---------- Drawing ----------
// Corners are mitered by SVG's default join; its default miter limit of 4 keeps every corner drawn here sharp,
// down to 29°, and the sharpest are 60° (triangle and its spiral), so neither is written out.

/** Moves an outline built around (0, 0) to its center and turns it; a turn of 0 is left out to keep the SVG short. */
function placement([x, y]: Point, rotation: number): string {
  return rotation === 0 ? `translate(${x} ${y})` : `translate(${x} ${y}) rotate(${rotation})`;
}

/**
 * The shape as an SVG path. `center` is the center of the circumcircle, about which the shape turns. A copy of the path can serve
 * as a clipPath for sector fills.
 */
export function outlineOf(shape: Shape): SvgElement {
  const {
    type, center, radius,
    lineStyle = 'solid',
    strokeWidth = 'thin',
    fill = WHITE,
    rotation = 0,
  } = shape;
  const px = strokePx(strokeWidth);
  const { d, length } = outline(type, radius, lineStyle);

  const attributes: Record<string, string> = {
    d,
    fill,
    stroke: LINE_COLOR,
    'stroke-width': String(lineStyle === 'dotted' ? px + DOT_EXTRA_WIDTH : px),
    transform: placement(center, rotation),
  };
  if (isDashed(lineStyle)) {
    attributes['stroke-dasharray'] = dashArray(lineStyle, px, length);
  }
  if (STYLES_WITH_ROUND_CAPS.includes(lineStyle)) {
    attributes['stroke-linecap'] = 'round';
  }

  return element('path', attributes);
}

// ---------- Spiral ----------
// Polygon spiral for build-up and break-down (docs/drawing.md "Spiral", docs/rules.md "Build-up and
// break-down"). Strokes are counted from the outer end: stroke 1 is a side of the polygon of the
// spiral's radius, so the spiral has its full size with any number of strokes, and each further stroke
// winds one step inward. A spiral may show its strokes from a later one on, at the places they have in
// the full one. Built around (0, 0) like an outline; center and rotation go into the transform.

export type SpiralCorners = 3 | 4 | 5 | 6;

export interface Spiral {
  corners: SpiralCorners;
  /** Center of the circumcircle of the outer turn, as for an outline of the same polygon. */
  center: Point;
  /** Radius of the outer turn: the circumradius of its polygon. */
  radius: number;
  /** Strokes shown. */
  strokes: number;
  /** The outermost stroke shown, counted from the outer end; 1 when absent. */
  outerStroke?: number;
  /**
   * Distance between neighboring turns in px, the same in every field and option of a puzzle (spiralGapOf):
   * wider where any spiral is wavy or zigzag, because the waves eat into the white between turns.
   */
  gap: number;
  lineStyle?: LineStyle;
  strokeWidth?: StrokeWidth;
  /** Rotation in degrees around the center. */
  rotation?: number;
}

/** The gap of every spiral of a puzzle, from the line styles of all its spirals in every field and option. */
export function spiralGapOf(elements: Iterable<{ readonly strokes?: number; readonly lineStyle: string }>): number {
  return spiralGap([...elements].filter((element) => element.strokes !== undefined).map((element) => element.lineStyle));
}

/** Checks the settings of a spiral; throws, since definitions are read from JSON. */
function checkSpiral(spiral: Spiral): ShapeType {
  const { corners, radius, strokes, outerStroke = 1, gap, lineStyle = 'solid', strokeWidth = 'thin' } = spiral;
  const type = CORNER_SHAPES[corners];
  if (type === undefined || SPIRAL_STROKE_CAPS[type] === undefined) throw new Error(`Unknown spiral: ${String(corners)} corners (use 3, 4, 5 or 6)`);
  if (!SPIRAL_GAPS.includes(gap)) throw new Error(`The gap between the turns of a spiral is ${SPIRAL_GAPS.join(' or ')} px, not ${String(gap)}`);
  if (!(isKnownStyle(lineStyle) && spiralLineStyleAllowed(type, lineStyle))) throw new Error(`A ${type} spiral cannot be ${String(lineStyle)}`);
  if (gap < spiralGap([lineStyle])) throw new Error(`A ${lineStyle} spiral needs a gap of ${spiralGap([lineStyle])} px between the turns`);
  if (!spiralStrokeWidthAllowed(lineStyle, strokeWidth)) throw new Error(`A ${lineStyle} spiral cannot be ${String(strokeWidth)}`);
  const maxStrokes = spiralMaxStrokes(type, radius, gap);
  if (!(Number.isInteger(outerStroke) && outerStroke >= 1)) throw new Error(`The outer stroke of a spiral is 1 or more, not ${String(outerStroke)}`);
  const innermost = outerStroke - 1 + strokes;
  if (!(Number.isInteger(strokes) && strokes >= 1 && innermost <= maxStrokes)) {
    throw new Error(`${String(strokes)} strokes from stroke ${outerStroke}: a ${type} spiral of radius ${radius} has 1 to ${maxStrokes} strokes`);
  }
  return type;
}

/** A line as the points p with normal · p = offset; the normal points into the polygon. */
interface Line {
  normal: Point;
  offset: number;
}

/** The line of the side from `from` to `to` of a polygon whose corners run clockwise, moved inward by `inward`. */
function sideLine([x1, y1]: Point, [x2, y2]: Point, inward: number): Line {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const normal: Point = [(y1 - y2) / length, (x2 - x1) / length];
  return { normal, offset: normal[0] * x1 + normal[1] * y1 + inward };
}

function crossingOf(a: Line, b: Line): Point {
  const determinant = a.normal[0] * b.normal[1] - a.normal[1] * b.normal[0];
  return [
    (a.offset * b.normal[1] - a.normal[1] * b.offset) / determinant,
    (a.normal[0] * b.offset - a.offset * b.normal[0]) / determinant,
  ];
}

/**
 * Points of a spiral wound along the sides of a convex polygon, corners clockwise: points[k] is the start of stroke
 * k + 1. Stroke k runs parallel to side k, one gap inside the stroke a turn earlier, so the turns keep their gap on
 * any polygon. Within a turn the strokes move inward so that strokes 1 and 2 lie on the outline and every stroke of
 * a regular polygon is the same length shorter than the one before.
 */
export function spiralPointsAlong(corners: readonly Point[], strokes: number, gap: number): Point[] {
  const count = corners.length;
  const turn = (2 * Math.PI) / count;
  const inwardOf = (stroke: number): number => (gap / count) * (stroke - Math.sin(stroke * turn) / Math.sin(turn));
  const lineOf = (stroke: number): Line => {
    const side = (stroke + count) % count;
    return sideLine(at(corners, side), at(corners, (side + 1) % count), inwardOf(stroke));
  };
  return Array.from({ length: strokes + 1 }, (_unused, index) => crossingOf(lineOf(index - 1), lineOf(index)));
}

/** Corner points of the strokes shown, outermost first. */
function spiralPoints(spiral: Spiral): Point[] {
  const { corners, radius, strokes, outerStroke = 1, gap } = spiral;
  const type = checkSpiral(spiral);
  const outer = polygonVertices(corners, radius);
  const xs = outer.map(([x]) => x);
  const ys = outer.map(([, y]) => y);
  if (Math.max(...xs) - Math.min(...xs) > SPIRAL_MAX_EXTENT || Math.max(...ys) - Math.min(...ys) > SPIRAL_MAX_EXTENT) {
    throw new Error(`A ${type} spiral of radius ${radius} is wider than ${SPIRAL_MAX_EXTENT} px`);
  }
  return spiralPointsAlong(outer, outerStroke - 1 + strokes, gap).slice(outerStroke - 1);
}

/**
 * Dash pattern for one stroke of the given length: a whole number of repeats plus one more first
 * element, so that the stroke starts and ends with a dash (or a dot) and its corners stay closed.
 */
function strokeDashArray(style: DashedStyle, px: number, strokeLength: number): string {
  const { pattern, scalesWithStroke } = DASH_SETTINGS[style];
  const scale = scalesWithStroke ? patternScale(px) : 1;
  const scaled = pattern.map((value) => (value === DOT ? DOT : value * scale));
  const firstDash = at(scaled, 0);
  const repeatLength = scaled.reduce((sum, value) => sum + value, 0);
  const repeats = Math.max(1, Math.round((strokeLength - firstDash) / repeatLength));
  const stretch = strokeLength / (repeats * repeatLength + firstDash);
  const array: number[] = [];
  for (let r = 0; r < repeats; r++) array.push(...scaled.map((value) => value * stretch));
  array.push(firstDash * stretch, strokeLength); // closing dash, then a gap longer than the rest of the line
  return array.map((value) => value.toFixed(2)).join(' ');
}

/**
 * The strokes shown of the spiral as a group. A solid, wavy or zigzag spiral is one polyline with
 * mitered corners (each stroke carries a whole number of waves, so the corners stay on the line); the
 * dashed styles are one line per stroke.
 */
export function spiralOf(spiral: Spiral): SvgElement {
  const { center, lineStyle = 'solid', strokeWidth = 'thin', rotation = 0 } = spiral;
  const px = strokePx(strokeWidth);
  const strokes = strokesOf(spiralPoints(spiral));
  const common = { fill: 'none', stroke: LINE_COLOR };
  const node = (tag: string, attributes: Record<string, string>): SvgElement => element(tag, { ...common, ...attributes });
  const group = (children: SvgElement[]): SvgElement =>
    element('g', { transform: placement(center, rotation) }, children);

  if (lineStyle === 'solid' || isWavy(lineStyle)) {
    const points: Point[] = strokes.flatMap(([start, end]) =>
      lineStyle === 'solid' ? [start] : wavyPoints(sample(line(straightLine(start, end))), WAVE_SETTINGS[lineStyle]),
    );
    points.push(at(strokes, strokes.length - 1)[1]);
    return group([
      node('polyline', { points: points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), 'stroke-width': String(px) }),
    ]);
  }
  if (!isDashed(lineStyle)) throw new Error(`Unknown line style ${String(lineStyle)}`);
  const width = String(lineStyle === 'dotted' ? px + DOT_EXTRA_WIDTH : px);
  return group(strokes.map(([[x1, y1], [x2, y2]]) => node('line', {
    x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1),
    'stroke-width': width,
    'stroke-dasharray': strokeDashArray(lineStyle, px, Math.hypot(x2 - x1, y2 - y1)),
    'stroke-linecap': STYLES_WITH_ROUND_CAPS.includes(lineStyle) ? 'round' : 'butt',
  })));
}

/** Start and end of each stroke between consecutive corner points. */
function strokesOf(points: Point[]): Array<[start: Point, end: Point]> {
  return points.slice(1).map((end, k) => [at(points, k), end]);
}
