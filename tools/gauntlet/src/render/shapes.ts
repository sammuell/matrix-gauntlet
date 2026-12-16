// Outlines (shape, line style, stroke width) and polygon spirals as SVG elements.
// Merged from tools/shapes (C-01): the same geometry, without the DOM.
import { element, type SvgElement } from './svg.ts';

export type Point = [x: number, y: number];

/** One piece of the outline between two corners; t runs from 0 to 1. */
type Segment = (t: number) => Point;

/** Number of corners, as on the skill's corner scale: 0 circle, 1 teardrop, 2 lens, 3–8 polygon. */
export type ShapeType = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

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

export const LINE_COLOR = 'var(--text-primary)';
export const WHITE = 'var(--surface-1)';

// ---------- Shape geometry ----------

const TOP = -Math.PI / 2;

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

function circleSegments(radius: number): Segment[] {
  return [(t) => pointOnCircle([0, 0], radius, TOP + 2 * Math.PI * t)];
}

/** Tip at the top, an arc below; the sides meet the arc tangentially. */
function teardropSegments(radius: number): Segment[] {
  const tip: Point = [0, -radius];
  const bodyCenter: Point = [0, radius * TEARDROP_BODY_OFFSET];
  const bodyRadius = radius * TEARDROP_BODY_RADIUS;
  const tipToCenter = bodyCenter[1] - tip[1];
  const tangentAngle = Math.acos(bodyRadius / tipToCenter);
  const arcStart = TOP + tangentAngle;
  const arcEnd = TOP + 2 * Math.PI - tangentAngle;
  const onBody = (angle: number) => pointOnCircle(bodyCenter, bodyRadius, angle);
  return [
    straightLine(tip, onBody(arcStart)),
    (t) => onBody(arcStart + (arcEnd - arcStart) * t),
    straightLine(onBody(arcEnd), tip),
  ];
}

/** Two equal arcs that meet in one corner on the left and one on the right. */
function lensSegments(radius: number): Segment[] {
  const halfHeight = radius * LENS_HALF_HEIGHT;
  const arcRadius = (radius ** 2 + halfHeight ** 2) / (2 * halfHeight);
  const centerOffset = arcRadius - halfHeight;
  const cornerAngle = Math.asin(centerOffset / arcRadius);
  const span = Math.PI - 2 * cornerAngle;
  const upperArc = (angle: number): Point => pointOnCircle([0, centerOffset], arcRadius, -angle);
  const mirror = ([x, y]: Point): Point => [x, -y];
  return [
    (t) => upperArc(Math.PI - cornerAngle - span * t),
    (t) => mirror(upperArc(cornerAngle + span * t)),
  ];
}

/** Regular polygon with a corner at the top; the square stands on an edge. */
function polygonSegments(corners: number, radius: number): Segment[] {
  const rotation = corners === 4 ? Math.PI / 4 : 0;
  const vertices = Array.from({ length: corners }, (_, k) =>
    pointOnCircle([0, 0], radius, TOP + rotation + (2 * Math.PI * k) / corners),
  );
  return vertices.map((vertex, k) => straightLine(vertex, at(vertices, (k + 1) % corners)));
}

function segmentsFor(type: ShapeType, radius: number): Segment[] {
  switch (type) {
    case 0: return circleSegments(radius);
    case 1: return teardropSegments(radius);
    case 2: return lensSegments(radius);
    default: return polygonSegments(type, radius);
  }
}

// ---------- Sampling the outline ----------

interface SampledSegment {
  points: Point[];
  /** Distance along the segment from its start to each point. */
  distances: number[];
  length: number;
}

function sample(segment: Segment): SampledSegment {
  const points: Point[] = [];
  const distances: number[] = [];
  for (let i = 0; i <= SAMPLES_PER_SEGMENT; i++) {
    const point = segment(i / SAMPLES_PER_SEGMENT);
    const previous = points[i - 1];
    distances.push(previous ? at(distances, i - 1) + Math.hypot(point[0] - previous[0], point[1] - previous[1]) : 0);
    points.push(point);
  }
  return { points, distances, length: at(distances, SAMPLES_PER_SEGMENT) };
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

/**
 * Shift that puts the middle of the shape's extent on the center (0, 0). The shapes are built
 * around their circumscribed circle, so a triangle, for example, would sit a quarter radius too high:
 * its top corner touches the circle, its bottom edge does not.
 * Trade-off: after centering, the corners of a triangle reach up to 1.15 × radius from the center
 * (pentagon about 1.07, heptagon about 1.03), so a rotated shape can reach slightly past the radius.
 */
function centeringShift(segments: SampledSegment[]): Point {
  const points = segments.flatMap((segment) => segment.points);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [-(Math.min(...xs) + Math.max(...xs)) / 2, -(Math.min(...ys) + Math.max(...ys)) / 2];
}

function toPathData(points: Point[]): string {
  return 'M' + points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
}

// ---------- Cache ----------
// Outlines are built around (0, 0); center and rotation go into the transform. So the geometry
// depends only on type and radius, the path only on type, radius and whether the line is wavy.
// A puzzle draws a few dozen distinct shapes at most and the command draws one puzzle, so the maps
// need no limit.

interface Geometry {
  segments: SampledSegment[];
  shift: Point;
  length: number;
}

const geometryCache = new Map<string, Geometry>();
const outlineCache = new Map<string, { d: string; length: number }>();

/** Sampled segments, centering shift and length of a shape, computed once per type and radius. */
function geometry(type: ShapeType, radius: number): Geometry {
  const key = `${type}|${radius}`;
  let entry = geometryCache.get(key);
  if (!entry) {
    const segments = segmentsFor(type, radius).map(sample);
    const length = segments.reduce((sum, segment) => sum + segment.length, 0);
    entry = { segments, shift: centeringShift(segments), length };
    geometryCache.set(key, entry);
  }
  return entry;
}

/** Path data of the whole outline, centered on (0, 0) by its extent, and its length. Dashed styles share the solid path. */
function outline(type: ShapeType, radius: number, style: LineStyle): { d: string; length: number } {
  const wave = isWavy(style) ? style : 'plain';
  const key = `${type}|${radius}|${wave}`;
  let entry = outlineCache.get(key);
  if (!entry) {
    const { segments, shift: [shiftX, shiftY], length } = geometry(type, radius);
    const points: Point[] = [];
    for (const segment of segments) {
      if (wave === 'plain') {
        points.push(...segment.points.slice(0, -1)); // the end point is the start of the next segment
      } else {
        points.push(...wavyPoints(segment, WAVE_SETTINGS[wave]));
      }
    }
    entry = { d: toPathData(points.map(([x, y]) => [x + shiftX, y + shiftY])), length };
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

/**
 * The shape as an SVG path. `center` is the middle of the shape's extent. A copy of the path can serve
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
    'stroke-linejoin': 'miter',
    'stroke-miterlimit': '10',
    transform: `translate(${center[0]} ${center[1]}) rotate(${rotation})`,
  };
  if (isDashed(lineStyle)) {
    attributes['stroke-dasharray'] = dashArray(lineStyle, px, length);
  }
  if (STYLES_WITH_ROUND_CAPS.includes(lineStyle)) {
    attributes['stroke-linecap'] = 'round';
  }

  return element('path', attributes);
}

/**
 * Center of the circumscribed circle of the same shape that outlineOf draws. Sector fills start here,
 * and the inside of a nested shape sits here: for a triangle it lies a quarter radius below `center`.
 */
export function circumcenter(shape: Shape): Point {
  const { type, center, radius, rotation = 0 } = shape;
  const [shiftX, shiftY] = geometry(type, radius).shift;
  const angle = (rotation * Math.PI) / 180;
  return [
    center[0] + shiftX * Math.cos(angle) - shiftY * Math.sin(angle),
    center[1] + shiftX * Math.sin(angle) + shiftY * Math.cos(angle),
  ];
}

// ---------- Spiral ----------
// Polygon spiral for build-up and break-down (docs/drawing.md "Spiral", docs/rules.md "Build-up and
// break-down"). The complete spiral is fixed by the number of corners and the length of the first
// stroke; a field shows the strokes from `from` to `to` of it, always at the same place.

export type SpiralCorners = 3 | 4 | 5 | 6;

/** Line styles a spiral may have: short dash fakes gaps on short strokes, so it is the only one left out. */
type SpiralLineStyle = 'solid' | 'longDash' | 'dashDot' | 'dotted' | WavyStyle;

export interface Spiral {
  corners: SpiralCorners;
  /** Middle of the extent of the complete spiral, all strokes included. */
  center: Point;
  /** First and last stroke shown, counted from 1 at the inner end. */
  from: number;
  to: number;
  /** Length of the first stroke in px, at least SPIRAL_MIN_FIRST_STROKE. A longer one makes the hole larger. */
  firstStroke?: number;
  /**
   * Distance between neighboring turns in px, the same in every field and option of a puzzle: 6 (default),
   * or 8 where any field or option is wavy or zigzag, because the waves eat into the white between turns.
   */
  gap?: SpiralGap;
  lineStyle?: SpiralLineStyle;
  strokeWidth?: StrokeWidth;
}

type SpiralGap = 6 | 8;
const SPIRAL_GAPS: SpiralGap[] = [6, 8];
const SPIRAL_DEFAULT_GAP: SpiralGap = 6;
/** The least gap that leaves white between waves; 6 px is too tight even at thin width. */
const SPIRAL_WAVE_GAP: SpiralGap = 8;
/** Least white between two waves of neighboring turns, in px. */
const SPIRAL_MIN_WAVE_CLEARANCE = 1;
const SPIRAL_MIN_FIRST_STROKE = 15;
/** At most 2.5 turns, rounded down to whole strokes. */
const SPIRAL_MAX_STROKES: Record<SpiralCorners, number> = { 3: 7, 4: 10, 5: 12, 6: 15 };
/** The complete spiral has to fit in the usable area of a field. */
const SPIRAL_MAX_EXTENT = 90;
/** Dotted is too fine on the short strokes of a pentagon or hexagon. */
const SPIRAL_DOTTED_CORNERS: SpiralCorners[] = [3, 4];
const SPIRAL_LINE_STYLES: SpiralLineStyle[] = ['solid', 'longDash', 'dashDot', 'dotted', 'wavy', 'zigzag'];

interface SpiralGeometry {
  /** Corner points, vertices[k] is the start of stroke k + 1 and vertices[k + 1] its end. */
  vertices: Point[];
  /** Center of the hole: middle of the first turn. */
  hole: Point;
  /** Distance from the hole center to the nearest stroke. */
  holeRadius: number;
}

function distanceToSegment(point: Point, from: Point, to: Point): number {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const t = Math.max(0, Math.min(1, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(point[0] - from[0] - t * dx, point[1] - from[1] - t * dy);
}

/** Checks the settings of a spiral; throws, since definitions are read from JSON. */
function checkSpiral(spiral: Spiral): number {
  const { corners, from, to, lineStyle = 'solid', firstStroke = SPIRAL_MIN_FIRST_STROKE, gap = SPIRAL_DEFAULT_GAP } = spiral;
  if (!SPIRAL_GAPS.includes(gap)) throw new Error(`The gap between the turns of a spiral is 6 or 8 px, not ${String(gap)}`);
  if (!Object.prototype.hasOwnProperty.call(SPIRAL_MAX_STROKES, corners)) {
    throw new Error(`Unknown spiral: ${String(corners)} corners (use 3, 4, 5 or 6)`);
  }
  if (!SPIRAL_LINE_STYLES.includes(lineStyle)) {
    throw new Error(`A spiral cannot be ${String(lineStyle)} (use solid, longDash, dashDot, dotted, wavy or zigzag)`);
  }
  if (lineStyle === 'dotted' && !SPIRAL_DOTTED_CORNERS.includes(corners)) {
    throw new Error('A spiral is dotted only with 3 or 4 corners');
  }
  if (isWavy(lineStyle) && gap < SPIRAL_WAVE_GAP) {
    throw new Error(`A wavy or zigzag spiral needs a gap of ${SPIRAL_WAVE_GAP} px between the turns`);
  }
  if (isWavy(lineStyle) && gap - 2 * WAVE_AMPLITUDE - strokePx(spiral.strokeWidth ?? 'thin') < SPIRAL_MIN_WAVE_CLEARANCE) {
    // The waves of neighboring turns come within gap − 2 × amplitude of each other; the stroke eats into that.
    throw new Error('The waves of a wavy or zigzag spiral leave too little white between the turns: use gap 8 and thin or medium');
  }
  if (!(firstStroke >= SPIRAL_MIN_FIRST_STROKE)) {
    throw new Error(`The first stroke of a spiral is at least ${SPIRAL_MIN_FIRST_STROKE} px`);
  }
  const maxStrokes = SPIRAL_MAX_STROKES[corners];
  if (!(Number.isInteger(from) && Number.isInteger(to) && from >= 1 && from <= to && to <= maxStrokes)) {
    throw new Error(`Strokes ${String(from)} to ${String(to)}: a ${corners}-cornered spiral has ${maxStrokes} strokes`);
  }
  return maxStrokes;
}

/** Complete spiral, counterclockwise, with its extent centered on `center`. Not cached: it is cheap. */
function spiralGeometry(spiral: Spiral): SpiralGeometry {
  const { corners, center, firstStroke = SPIRAL_MIN_FIRST_STROKE, gap = SPIRAL_DEFAULT_GAP } = spiral;
  const strokeCount = checkSpiral(spiral);
  // Every stroke is `growth` longer than the one before: that keeps the gap between turns constant.
  const growth = (2 * gap * Math.tan(Math.PI / corners)) / corners;
  const raw: Point[] = [[0, 0]];
  let [x, y] = [0, 0];
  let angle = TOP;
  for (let k = 0; k < strokeCount; k++) {
    const length = firstStroke + k * growth;
    x += length * Math.cos(angle);
    y += length * Math.sin(angle);
    raw.push([x, y]);
    angle -= (2 * Math.PI) / corners;
  }
  const xs = raw.map(([px]) => px);
  const ys = raw.map(([, py]) => py);
  if (Math.max(...xs) - Math.min(...xs) > SPIRAL_MAX_EXTENT || Math.max(...ys) - Math.min(...ys) > SPIRAL_MAX_EXTENT) {
    throw new Error(`The complete spiral is wider than ${SPIRAL_MAX_EXTENT} px: shorten the first stroke`);
  }
  const shiftX = center[0] - (Math.min(...xs) + Math.max(...xs)) / 2;
  const shiftY = center[1] - (Math.min(...ys) + Math.max(...ys)) / 2;
  const vertices = raw.map(([px, py]): Point => [px + shiftX, py + shiftY]);
  const turn = vertices.slice(0, corners);
  const hole: Point = [
    turn.reduce((sum, [px]) => sum + px, 0) / corners,
    turn.reduce((sum, [, py]) => sum + py, 0) / corners,
  ];
  const holeRadius = Math.min(...strokesOf(vertices).map(([start, end]) => distanceToSegment(hole, start, end)));
  return { vertices, hole, holeRadius };
}

/** Center of the hole, where an inner figure sits. */
export function spiralHole(spiral: Spiral): Point {
  return spiralGeometry(spiral).hole;
}

/** Distance from the center of the hole to the nearest stroke of the complete spiral; the inner figure stays 4 px inside it. */
export function spiralHoleRadius(spiral: Spiral): number {
  return spiralGeometry(spiral).holeRadius;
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
 * Strokes `from` to `to` of the spiral as a group. A solid, wavy or zigzag spiral is one polyline with
 * mitered corners (each stroke carries a whole number of waves, so the corners stay on the line); the
 * dashed styles are one line per stroke.
 */
export function spiralOf(spiral: Spiral): SvgElement {
  const { from, to, lineStyle = 'solid', strokeWidth = 'thin' } = spiral;
  const px = strokePx(strokeWidth);
  const { vertices } = spiralGeometry(spiral);
  const strokes = strokesOf(vertices.slice(from - 1, to + 1));
  const common = { fill: 'none', stroke: LINE_COLOR, 'stroke-linejoin': 'miter', 'stroke-miterlimit': '10' };
  const node = (tag: string, attributes: Record<string, string>): SvgElement => element(tag, { ...common, ...attributes });

  if (lineStyle === 'solid' || isWavy(lineStyle)) {
    const points: Point[] = strokes.flatMap(([start, end]) =>
      lineStyle === 'solid' ? [start] : wavyPoints(sample(straightLine(start, end)), WAVE_SETTINGS[lineStyle]),
    );
    points.push(at(strokes, strokes.length - 1)[1]);
    return element('g', {}, [
      node('polyline', { points: points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), 'stroke-width': String(px) }),
    ]);
  }
  const width = String(lineStyle === 'dotted' ? px + DOT_EXTRA_WIDTH : px);
  return element('g', {}, strokes.map(([[x1, y1], [x2, y2]]) => node('line', {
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
