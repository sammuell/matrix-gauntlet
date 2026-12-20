/**
 * The scene: the resolved picture of every field and option, so the drawing step reads off elements instead of
 * deciding anything. Rule features, constants and noise are all drawn here by the generator.
 */

import { toPlaces } from '../bits.ts';
import { formatValue, type FeatureKind } from '../features.ts';
import { toDigits } from '../symbols.ts';
import { layoutOf, SIDE_LAYOUTS, type Division, type Layout, type LayoutName } from '../layouts.ts';
import { ALL_POSITIONS, samePosition, valueAt, type Position } from '../matrix.ts';
import type { Option, Puzzle } from '../model.ts';
import { EMPTY_VALUE } from '../rules/descriptionLength.ts';
import type { Arrangement } from './structures.ts';
import type { Blueprint, LayerBlueprint } from './blueprint.ts';
import { COUNT_LAYOUT, ROTATION } from './carriers.ts';
import { DICE_PLACEMENT, placesOf, scatteredPlaces } from '../countPlaces.ts';
import { BASE_STROKE_WIDTH, COUNT_PLACES_NOISE, LINE_STYLE_NOISE, SECTOR_POSITION_NOISE, DIRECTIONAL_SHAPES, FILLS, NOISE_KINDS, BASE_SHAPES, CORNER_SHAPES, SIZE_GRADES, STROKE_WIDTHS } from './pools.ts';
import type { Random } from './random.ts';
import type { Element, Picture, Point, Region, RegionDirection, RegionPosition, Scene, SectorDirection, Separation } from '../scene.ts';
import { needsVisiblePlaces } from './constraints.ts';
import { parseRuleId } from '../rules/id.ts';
import {
  MIN_RADIUS,
  DOT,
  DOT_FILL,
  DOT_GRADE,
  INNER_SHARE,
  OUTER_FILL,
  NO_FILL,
  OUTER_GRADE,
  OUTER_SHAPES,
  SECTOR_PIECES,
  SPIRAL_FULL_RADIUS,
  SPIRAL_STROKE_CAPS,
  spiralHoldsInnerFigure,
  spiralHoleRadius,
  spiralInnerRoom,
  spiralMaxStrokes,
  isLegibleSize,
  SMALL_SHAPE_FILL,
} from '../legibility.ts';

interface Figure {
  region: Region;
  type: string;
  size: number;
  fill: string;
  lineStyle: string;
  strokeWidth: string;
  rotation: number;
  /** Divided into sectors: a sectors layer draws it so, with its dividing lines, even when no piece is filled. */
  divided: boolean;
  sectors: number;
  sectorStart: number;
  /** The division k of the figure's sectors layer. */
  sectorPieces: number;
  sectorDirection: SectorDirection;
  strokes: number;
  /** The shape of the outer figure of a nesting: one with room in the middle (src/legibility.ts). */
  outerType: string;
  /** The shape a spiral is wound on: one per scene, so the spiral keeps its shape in every field and option. */
  spiralType: string;
  /** The most strokes any spiral of the scene shows: its hole is the smallest an inner figure must fit. */
  mostStrokes: number;
  /** The layout of side as sign: four places on each side of the dividing line of the puzzle's division. */
  sidesLayout: LayoutName;
  empty: boolean;
  /** Whether a count layer placed the figure, so random count places may move it. */
  counted: boolean;
  /** A count layer whose elements would be too small to recognize, so they are counted as dots. */
  dots: boolean;
  /** Drawn on a filled area of an earlier layer's figure, so drawn with a halo (haloed). */
  halo: boolean;
  /** Places of a layout where the figure sits; null for the middle. */
  places: { readonly layout: LayoutName; readonly indexes: readonly number[] } | null;
  /** Per place of the layout: 0 empty, 1 and 2 the two symbols. */
  symbols: readonly number[] | null;
}

const DEGREES_PER_STEP = 45;
const SPIRAL_TYPES: readonly string[] = Object.keys(SPIRAL_STROKE_CAPS);
const SPIRAL_CARRIER = 'spiral';
const SYMBOL_FILLS: readonly string[] = ['black', 'white'];
/** The division of a puzzle without side as sign, so every figure has a sides layout. */
const NO_DIVISION: Division = 'horizontal';
/** The field is 100 px with a 5 px margin, so 90 px are usable (docs/drawing.md, "Dimensions"). */
const MARGIN = 5;
const USABLE = 90;
/** Size grades run from 0.4 to 0.9 of the place size (RAVEN), each a fixed ratio larger, since sizes are seen as areas. */
const SMALLEST_GRADE_SHARE = 0.4;
const LARGEST_GRADE_SHARE = 0.9;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const DEFAULT_DIRECTION: RegionDirection = 'topToBottom';
/** Carriers whose elements sit on the places of a layout. */
const PLACE_CARRIERS: readonly string[] = ['places', 'symbols'];
const WHOLE: Box = { x: MARGIN, y: MARGIN, width: USABLE, height: USABLE };

/** The box of a region: a band across the field, turned when the regions run left to right. */
function boxOf(region: Region, regions: number, direction: RegionDirection): Box {
  if (!isBand(region)) return WHOLE;
  const index = { start: 0, middle: 1, end: regions - 1 }[region];
  const depth = USABLE / regions;
  const offset = MARGIN + index * depth;
  return direction === 'topToBottom' ? { x: MARGIN, y: offset, width: USABLE, height: depth } : { x: offset, y: MARGIN, width: depth, height: USABLE };
}

/** Pixels to a tenth: finer is invisible, and the scene stays short. */
function px(value: number): number {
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
type PlaceSet = Pick<Layout, 'points' | 'spread' | 'divider'>;

const RING_PLACES = 'ring8';
const MIDDLE: PlaceSet = { points: [[0, 0]], spread: 'cells', divider: null };

/** A point in box units, ±1 the edges of the box, unrounded. */
function boxPoint(box: Box, [x, y]: readonly [number, number]): Point {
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
function placesIn(box: Box, set: PlaceSet): { readonly centers: readonly Point[]; readonly size: number } {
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
const SMALLEST_GRADE = 1;
const SIZE_GRADES_FROM_BASE: readonly number[] = gradesFrom(BASE_GRADE);

function regionsOf(arrangement: Arrangement, count: number): readonly Region[] {
  if (arrangement === 'nesting') return ['outer', 'inner'];
  if (arrangement !== 'separate') return Array.from({ length: count }, () => 'whole' as const);
  return count === 2 ? ['start', 'end'] : ['start', 'middle', 'end'];
}

/** The figure a layer writes into: layers share one in a bundle, and have their own otherwise. */
function figureIndex(arrangement: Arrangement, layer: number): number {
  return arrangement === 'bundle' || arrangement === 'single' ? 0 : layer;
}

/** The outer figure of a nesting is white and as large as it gets, so the inner figure shows inside it. */
function figureIn(region: Region, base: Figure, grade: number): Figure {
  if (region === 'outer') return { ...base, region, type: base.outerType, fill: OUTER_FILL, size: OUTER_GRADE, rotation: 0 };
  return { ...base, region, size: grade };
}

function nominalName(kind: FeatureKind, value: number): string {
  return formatValue(kind, value);
}

function applyValue(figure: Figure, layer: LayerBlueprint, kind: FeatureKind, value: number): void {
  switch (layer.carrier) {
    case 'type':
      figure.type = nominalName(kind, value);
      break;
    case 'fill':
      figure.fill = nominalName(kind, value);
      break;
    case 'lineStyle':
      figure.lineStyle = nominalName(kind, value);
      break;
    case 'strokeWidth':
      figure.strokeWidth = STROKE_WIDTHS[value - 1] ?? STROKE_WIDTHS[0];
      break;
    case 'size':
      figure.size = value;
      break;
    case 'count': {
      const layout = layer.layout ?? COUNT_LAYOUT;
      figure.places = { layout, indexes: placesOf(layer.placement ?? DICE_PLACEMENT, value, gridSide(layout)) };
      figure.counted = true;
      break;
    }
    case 'sectors':
      figure.divided = true;
      figure.sectors = value;
      figure.sectorPieces = layer.sectorFill?.pieces ?? figure.sectorPieces;
      figure.sectorDirection = layer.sectorFill?.direction ?? figure.sectorDirection;
      break;
    case 'sectorStart':
      // The count stays as the layer drew it; the rule turns where the fill starts (SF7, SF8).
      figure.divided = true;
      figure.sectors = layer.sectorFill?.filled ?? figure.sectors;
      figure.sectorPieces = layer.sectorFill?.pieces ?? figure.sectorPieces;
      figure.sectorDirection = layer.sectorFill?.direction ?? figure.sectorDirection;
      figure.sectorStart = value;
      break;
    case 'corners':
      figure.type = CORNER_SHAPES[value] ?? CORNER_SHAPES[0];
      break;
    case 'rotation':
      figure.rotation = value * DEGREES_PER_STEP;
      break;
    case 'position':
      figure.places = { layout: RING_PLACES, indexes: [value] };
      break;
    case 'spiral':
      figure.strokes = value;
      figure.type = figure.spiralType;
      break;
    case 'places':
      figure.places = kind.type === 'placeset' ? { layout: kind.layout, indexes: toPlaces(value) } : null;
      break;
    case 'symbols':
      if (kind.type === 'symbols') {
        const digits = toDigits(value, layoutOf(kind.layout).size);
        figure.places = { layout: kind.layout, indexes: digits.flatMap((digit, place) => (digit === 0 ? [] : [place])) };
        figure.symbols = digits;
      }
      break;
    case 'sides':
      // The net count: elements on the plus side (top, left or upper) when positive, on the minus side when negative.
      figure.places = { layout: figure.sidesLayout, indexes: Array.from({ length: Math.abs(value) }, (_unused, index) => (value > 0 ? index : placesPerSide(figure.sidesLayout) + index)) };
      break;
  }
  if (kind.type === 'nominal' && formatValue(kind, value) === EMPTY_VALUE) figure.empty = true;
}

function applyNoise(figures: readonly Figure[], noise: string | null, kind: FeatureKind | undefined, value: number): void {
  if (noise === null || kind === undefined) return;
  for (const figure of figures) {
    // Random places arrange the dots of a count; any other noise would not show on a dot.
    if (noise === COUNT_PLACES_NOISE && figure.counted && figure.places !== null) figure.places = { ...figure.places, indexes: scatteredPlaces(value, figure.places.indexes.length, gridSide(figure.places.layout)) };
    if (figure.dots) continue;
    // The outer figure keeps its rotation, grade and shape: no outer shape is directional, and the inner figure needs its room.
    if (noise === 'rotationPerShape' || noise === 'rotationPerField') { if (figure.region !== 'outer') figure.rotation = value * DEGREES_PER_STEP; }
    else if (noise === 'size' && figure.region !== 'outer') figure.size = value;
    else if (noise === 'type' && figure.region !== 'outer') figure.type = formatValue(kind, value);
    else if (noise === LINE_STYLE_NOISE) figure.lineStyle = formatValue(kind, value);
    else if (noise === SECTOR_POSITION_NOISE) figure.sectorStart = value;
  }
}

/** The two symbols are the same shape in black (1) and white (2). */
function symbolFill(figure: Figure, index: number): { readonly fill?: string } {
  const digit = figure.symbols?.[index];
  return digit === undefined ? {} : { fill: SYMBOL_FILLS[digit - 1] ?? figure.fill };
}

/** A dot is counted, not recognized: one look for every dot, whatever the figure would have been. */
function asDot(figure: Figure): Figure {
  return { ...figure, type: DOT, size: DOT_GRADE, fill: DOT_FILL, lineStyle: 'solid', strokeWidth: STROKE_WIDTHS[0], rotation: 0, divided: false, sectors: 0, halo: false };
}

function elementsOf(drawn: Figure, box: Box): Picture {
  if (drawn.empty) return [];
  const figure = drawn.dots ? asDot(drawn) : drawn;
  const base = {
    region: figure.region,
    type: figure.type,
    size: figure.size,
    fill: figure.fill,
    lineStyle: figure.lineStyle,
    strokeWidth: figure.strokeWidth,
    rotation: figure.rotation,
    ...(figure.divided ? { sectors: figure.sectors, sectorStart: figure.sectorStart, sectorPieces: figure.sectorPieces, sectorDirection: figure.sectorDirection } : {}),
    ...(figure.strokes > 0 ? { strokes: figure.strokes } : {}),
    ...(figure.halo ? { halo: true } : {}),
  };
  if (figure.places !== null) {
    const { layout, indexes } = figure.places;
    const { centers, size } = placesIn(box, layoutOf(layout));
    return indexes.map((index) => ({ ...base, ...symbolFill(figure, index), place: `${layout}:${index}`, center: centers[index] ?? [0, 0], radius: radiusIn(figure, size) }));
  }
  const { centers, size } = placesIn(box, MIDDLE);
  return centers.map((center) => ({ ...base, place: null, center, radius: radiusIn(figure, size) }));
}

/** A spiral counts its strokes from the outer end, so it fills its place in every field; other shapes take their grade. */
function radiusIn(figure: Figure, place: number): number {
  return figure.strokes > 0 ? px(place / 2) : radiusOf(figure.size, place);
}

/** The inner figure sits in the middle of the outer one, inside its free area: for a spiral, the smallest hole. */
function innerBox(outer: readonly Pick<Element, 'center' | 'radius' | 'type' | 'strokes'>[], mostStrokes: number, gap: number): Box {
  const shape = outer[0];
  if (shape === undefined) return WHOLE;
  const hole = shape.strokes === undefined ? null : spiralHoleRadius(shape.type, shape.radius, mostStrokes, gap);
  return boxAround(shape.center, hole === null ? 2 * shape.radius * INNER_SHARE : 2 * spiralInnerRoom(hole));
}

function boxAround(center: Point, side: number): Box {
  return { x: center[0] - side / 2, y: center[1] - side / 2, width: side, height: side };
}

/** The shape and size grade a layer's figure starts with. */
interface Look {
  readonly type: string;
  readonly size: number;
}

/**
 * Overlaid layers show only their union, so each draws its own pair of shape and size (decision O2): every element
 * then belongs to one layer. Any shape of the pool and any grade from the layer's legible base grade up; empty for
 * the other arrangements, whose figures start from the base figure.
 */
function overlayLooks(random: Random, blueprint: Blueprint): readonly Look[] {
  if (blueprint.arrangement !== 'overlay') return [];
  const types = rotates(blueprint) ? DIRECTIONAL_SHAPES : BASE_SHAPES;
  const looks: Look[] = [];
  for (const layer of blueprint.layers) {
    const free = types.flatMap((type) => gradesFrom(layer.baseGrade).map((size) => ({ type, size }))).filter((look) => !looks.some((taken) => taken.type === look.type && taken.size === look.size));
    looks.push(random.pick(free));
  }
  return looks;
}

function gradesFrom(grade: number): readonly number[] {
  return Array.from({ length: SIZE_GRADES - grade + 1 }, (_unused, index) => grade + index);
}

function pictureOf(puzzle: Puzzle, blueprint: Blueprint, base: Figure, looks: readonly Look[], black: ReadonlySet<Region>, valueOf: (feature: string) => number): Picture {
  const layers = blueprint.layers.map((_layer, index) => puzzle.features[index]).filter((feature) => feature !== undefined);
  const regions = regionsOf(blueprint.arrangement, layers.length);
  const figures: Figure[] = [];
  for (const [index, feature] of layers.entries()) {
    const slot = figureIndex(blueprint.arrangement, index);
    const layer = blueprint.layers[index];
    const region = regions[slot] ?? 'whole';
    figures[slot] ??= { ...figureIn(region, base, layer?.baseGrade ?? BASE_GRADE), ...looks[slot], ...(black.has(region) ? { fill: SMALL_SHAPE_FILL } : {}) };
    const figure = figures[slot];
    if (figure === undefined || layer === undefined) continue;
    applyValue(figure, layer, feature.kind, valueOf(feature.name));
    if (layer.dots) figure.dots = true;
  }
  const noise = puzzle.features.find((feature) => feature.role === 'noise');
  applyNoise(figures, blueprint.noise, noise?.kind, noise === undefined ? 0 : valueOf(noise.name));
  haloed(figures, blueprint);
  const count = regions.filter(isBand).length;
  const drawn: Element[] = [];
  for (const figure of figures) {
    const box = figure.region === 'inner' ? innerBox(drawn.filter((element) => element.region === 'outer'), figure.mostStrokes, blueprint.spiralGap) : boxOf(figure.region, count, blueprint.regions ?? DEFAULT_DIRECTION);
    drawn.push(...elementsOf(figure, box));
  }
  return drawn;
}

/** The fills that leave a figure's area empty. */
const UNFILLED: readonly string[] = ['white', NO_FILL];

/** Whether a figure drawn in `upper` lies on one drawn in `lower`: the whole field covers every region, inner lies in outer. */
function liesOn(upper: Region, lower: Region): boolean {
  return upper === 'whole' || upper === lower || (upper === 'inner' && lower === 'outer');
}

/**
 * Whether the figure has a filled area in some field: a fill other than white, dots, or sectors. Decided per layer,
 * not per field, so a figure on it has its halo in every field alike. A spiral is lines only.
 */
function hasFilledArea(figure: Figure, carriers: readonly string[]): boolean {
  if (figure.strokes > 0) return false;
  return figure.divided || figure.dots || !UNFILLED.includes(figure.fill) || carriers.includes('fill');
}

/**
 * Marks the figures that lie on a filled area of an earlier layer's figure (decision H1): without a halo, an element
 * of the same color merges into that area, like black count dots on a black sector fill (IX/15). A plain nesting
 * (white outer figure), an inner figure in a spiral's hole, separate regions and white figures get none, and so do
 * lines meeting at a junction, which a halo would cut apart.
 */
function haloed(figures: Figure[], blueprint: Blueprint): void {
  const carriersOf = (slot: number): string[] =>
    blueprint.layers.flatMap((layer, index) => (figureIndex(blueprint.arrangement, index) === slot ? [layer.carrier] : []));
  for (const [slot, figure] of figures.entries()) {
    if (figure === undefined) continue;
    figure.halo = figures.slice(0, slot).some((lower, index) => lower !== undefined && liesOn(figure.region, lower.region) && hasFilledArea(lower, carriersOf(index)));
  }
}

/** What the room of the elements depends on, of a blueprint still being drawn. */
export interface Room {
  readonly arrangement: Arrangement;
  readonly layers: readonly (Pick<LayerBlueprint, 'carrier' | 'layout'> & Partial<Pick<LayerBlueprint, 'baseGrade'>>)[];
  readonly noise: string | null;
  readonly division: Division | null;
  /** The direction of the regions of separate layers: it turns a band, and so the room along each axis. */
  readonly regions: RegionDirection | null;
  /** One gap for every spiral of the puzzle (GF4): it sets the strokes a spiral can show and the hole it leaves. */
  readonly spiralGap: number;
}

/** The layers that draw into the same figure as `layer`. */
export function figureMates(room: Room, layer: number): Room['layers'] {
  return room.layers.filter((_other, other) => figureIndex(room.arrangement, other) === figureIndex(room.arrangement, layer));
}

export function regionOfLayer(room: Room, layer: number): Region {
  return regionsOf(room.arrangement, room.layers.length)[figureIndex(room.arrangement, layer)] ?? 'whole';
}

/** The figure's smallest size grade: the lowest grade if a size rule or size noise varies it, else the fixed base grade. */
function smallestGrade(room: Room, layer: number): number {
  if (regionOfLayer(room, layer) === 'outer') return OUTER_GRADE;
  return sizeVaries(room, layer) ? SMALLEST_GRADE : (room.layers[layer]?.baseGrade ?? BASE_GRADE);
}

/** Size noise leaves the outer figure alone and never reaches an inner count (blueprint.ts, drawNoise). */
function sizeVaries(room: Room, layer: number): boolean {
  return figureMates(room, layer).some(({ carrier }) => carrier === 'size') || room.noise === 'size';
}

/**
 * The grade a figure starts at so its smallest element reaches the minimum radius (src/legibility.ts): the base
 * grade, or a larger one in a small region or inner figure. Null when no grade reaches it, or when a size rule or size
 * noise needs the lowest grade and it falls short: the blueprint then avoids the layout.
 */
export function legibleBaseGrade(room: Room, layer: number, minimum = MIN_RADIUS): number | null {
  const place = placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size;
  const fits = (grade: number): boolean => radiusOf(grade, place) >= minimum;
  if (regionOfLayer(room, layer) === 'outer') return BASE_GRADE;
  if (sizeVaries(room, layer)) return fits(SMALLEST_GRADE) ? BASE_GRADE : null;
  return SIZE_GRADES_FROM_BASE.find(fits) ?? null;
}

/** The places the figure of `layer` sits on: the layout of the layer of its figure that places it, else the middle. */
function placesOfFigure(room: Room, layer: number): PlaceSet {
  for (const { carrier, layout } of figureMates(room, layer)) {
    if (carrier === 'count') return layoutOf(layout ?? COUNT_LAYOUT);
    if (carrier === 'position') return layoutOf(RING_PLACES);
    if (carrier === 'sides') return layoutOf(SIDE_LAYOUTS[room.division ?? NO_DIVISION]);
    if (layout !== null) return layoutOf(layout);
  }
  return MIDDLE;
}

/** The box a layer's figure is drawn in, at its smallest: an inner figure in the smallest outer figure. */
function smallestBoxOf(room: Room, layer: number): Box {
  const region = regionOfLayer(room, layer);
  if (region !== 'inner') return boxOf(region, regionsOf(room.arrangement, room.layers.length).filter(isBand).length, room.regions ?? DEFAULT_DIRECTION);
  const center = [MARGIN + USABLE / 2, MARGIN + USABLE / 2] as const;
  if (room.layers[0]?.carrier === SPIRAL_CARRIER) return boxAround(center, 2 * spiralInnerRoom(smallestSpiralHole(USABLE / 2, room.spiralGap)));
  return innerBox([{ center, radius: radiusOf(OUTER_GRADE, USABLE), type: '' }], 0, room.spiralGap);
}

/** The worst case before the strokes are drawn: every shape that holds an inner figure, at its most strokes. */
function smallestSpiralHole(outerRadius: number, gap: number): number {
  const holes = SPIRAL_TYPES.filter(spiralHoldsInnerFigure).map((type) => spiralHoleRadius(type, outerRadius, spiralMaxStrokes(type, outerRadius, gap), gap));
  return Math.min(...holes);
}

/** A spiral counts its strokes from the outer end, so it fills its place: half the side of its smallest place. */
function spiralRadius(room: Room, layer: number): number {
  return px(placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size / 2);
}

/** The most strokes the spiral of `layer` can show on any shape it may be wound on (GF1). */
export function spiralStrokesAt(room: Room, layer: number): number {
  const radius = spiralRadius(room, layer);
  return Math.max(...SPIRAL_TYPES.map((type) => spiralMaxStrokes(type, radius, room.spiralGap)));
}

/** The smallest radius an element of the figure of `layer` could take in any field or option. */
export function smallestRadius(room: Room, layer: number): number {
  return radiusOf(smallestGrade(room, layer), placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size);
}

/** The plus side holds the first half of a side layout's places, the minus side the second. */
function placesPerSide(layout: LayoutName): number {
  return layoutOf(layout).size / 2;
}

/** Places across a square grid. */
function gridSide(layout: LayoutName): number {
  return Math.sqrt(layoutOf(layout).size);
}

function isBand(region: Region): region is RegionPosition {
  return region === 'start' || region === 'middle' || region === 'end';
}

function rotates(blueprint: Pick<Blueprint, 'layers' | 'noise'>): boolean {
  return blueprint.layers.some((layer) => layer.carrier === ROTATION) || NOISE_KINDS.some((kind) => kind.rotation && kind.name === blueprint.noise);
}

/** The shapes the figure of a puzzle may take: directional ones when something turns it, so every turn shows. */
export function baseShapesOf(blueprint: Pick<Blueprint, 'layers' | 'noise'>): readonly string[] {
  return rotates(blueprint) ? DIRECTIONAL_SHAPES : BASE_SHAPES;
}

function drawBaseFigure(random: Random, blueprint: Blueprint): Figure {
  return {
    region: 'whole',
    type: blueprint.shape ?? random.pick(baseShapesOf(blueprint)),
    size: BASE_GRADE,
    fill: blueprint.arrangement === 'overlay' ? NO_FILL : random.pick(FILLS),
    lineStyle: blueprint.lineStyle,
    strokeWidth: BASE_STROKE_WIDTH,
    rotation: 0,
    divided: false,
    halo: false,
    sectors: 0,
    sectorStart: 0,
    // Only a sectors layer divides the figure, and it sets its own division.
    sectorPieces: SECTOR_PIECES.max,
    sectorDirection: 'clockwise',
    strokes: 0,
    spiralType: '',
    mostStrokes: 0,
    sidesLayout: SIDE_LAYOUTS[blueprint.division ?? NO_DIVISION],
    outerType: '',
    empty: false,
    counted: false,
    dots: false,
    places: null,
    symbols: null,
  };
}

/** Only polygons wind into countable strokes; keep the drawn shape if it holds the most strokes at its radius, else the square, else the first that fits. */
function spiralTypeFor(type: string, mostStrokes: number, radius: number, gap: number): string {
  const fitting = SPIRAL_TYPES.filter((spiral) => spiralMaxStrokes(spiral, radius, gap) >= mostStrokes);
  return [type, 'square'].find((spiral) => fitting.includes(spiral)) ?? fitting[0] ?? type;
}

function mostStrokes(blueprint: Blueprint, puzzle: Puzzle): number {
  const spirals = puzzle.features.filter((_feature, index) => blueprint.layers[index]?.carrier === SPIRAL_CARRIER);
  return Math.max(0, ...spirals.flatMap((feature) => [...feature.values.flat(), ...puzzle.options.map((option) => option.get(feature.name) ?? 0)]));
}

export function drawScene(random: Random, blueprint: Blueprint, puzzle: Puzzle): Scene {
  const drawn = drawBaseFigure(random, blueprint);
  const outerType = blueprint.arrangement === 'nesting' ? (blueprint.outerShape ?? random.pick(OUTER_SHAPES)) : '';
  const most = mostStrokes(blueprint, puzzle);
  const spiralLayer = blueprint.layers.findIndex((layer) => layer.carrier === SPIRAL_CARRIER);
  const radius = spiralLayer < 0 ? SPIRAL_FULL_RADIUS : spiralRadius(blueprint, spiralLayer);
  const base = { ...drawn, outerType, spiralType: spiralTypeFor(drawn.type, most, radius, blueprint.spiralGap), mostStrokes: most };
  const looks = overlayLooks(random, blueprint);
  const featureByName = new Map(puzzle.features.map((feature) => [feature.name, feature]));
  const sceneIn = (black: ReadonlySet<Region>): Scene => {
    const fieldPicture = (position: Position): Picture | null => {
      if (samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position))) return null;
      return pictureOf(puzzle, blueprint, base, looks, black, (name) => {
        const feature = featureByName.get(name);
        return feature === undefined ? 0 : valueAt(feature.values, position);
      });
    };
    const optionPicture = (option: Option): Picture => pictureOf(puzzle, blueprint, base, looks, black, (name) => option.get(name) ?? 0);
    const rows = [0, 1, 2].map((row) => ALL_POSITIONS.filter((position) => position.row === row).map(fieldPicture));
    return { fields: rows, options: puzzle.options.map(optionPicture), separations: separationsOf(blueprint) };
  };
  // A figure's fill holds in every field and option, so it turns black only once all of them are drawn (FR-007a).
  const drawnScene = sceneIn(new Set());
  const black = regionsInBlack(blueprint, [...drawnScene.fields.flat(), ...drawnScene.options]);
  return black.size === 0 ? drawnScene : sceneIn(black);
}

/** Rules that tell their values by fill: their figure keeps every fill they draw. */
const FILL_CARRIERS: readonly string[] = ['fill', 'symbols'];

/**
 * The regions whose figure is drawn black (FR-007a): an arrow or a dart that its fill leaves below the minimum radius
 * and black makes legible, in some field or option. Never where a rule tells its values by fill, and never overlaid:
 * an overlay draws bare outlines, and black would hide what the other layers draw on the same places.
 */
function regionsInBlack(blueprint: Blueprint, pictures: readonly (Picture | null)[]): ReadonlySet<Region> {
  if (blueprint.arrangement === 'overlay') return new Set();
  const regions = regionsOf(blueprint.arrangement, blueprint.layers.length);
  const fillTold = new Set(blueprint.layers.flatMap((layer, index) => (FILL_CARRIERS.includes(layer.carrier) ? [regions[figureIndex(blueprint.arrangement, index)]] : [])));
  const rescued = pictures.flatMap((picture) => picture ?? []).filter((element) => !isLegibleSize(element) && isLegibleSize({ ...element, fill: SMALL_SHAPE_FILL }));
  return new Set(rescued.map((element) => element.region).filter((region) => !fillTold.has(region)));
}

/** The divider of the division's layout across the box: edge to edge when straight, corner to corner when diagonal. */
function dividingLine(box: Box, division: Division): readonly [Point, Point] {
  const { divider, name } = layoutOf(SIDE_LAYOUTS[division]);
  if (divider === null) throw new RangeError(`Side layout ${name} has no dividing line`);
  const [from, to] = [boxPoint(box, divider[0]), boxPoint(box, divider[1])];
  return [[px(from[0]), px(from[1])], [px(to[0]), px(to[1])]];
}

/** One line along every row and column of places that holds two or more, from its first place to its last: no rays. */
function guideLinesThrough(centers: readonly Point[]): readonly (readonly [Point, Point])[] {
  const along = (axis: 0 | 1): (readonly [Point, Point])[] =>
    [...new Set(centers.map((center) => center[axis]))].flatMap((value) => {
      const on = centers.filter((center) => center[axis] === value).map((center) => center[1 - axis] ?? 0);
      if (on.length < 2) return [];
      const [low, high] = [Math.min(...on), Math.max(...on)];
      return [axis === 0 ? ([[value, low], [value, high]] as const) : ([[low, value], [high, value]] as const)];
    });
  return [...along(1), ...along(0)];
}

/** The box of a layer's figure outside a nesting, where every layer that needs a separation sits. */
function layerBox(blueprint: Blueprint, layer: number): { readonly region: Region; readonly box: Box } {
  const regions = regionsOf(blueprint.arrangement, blueprint.layers.length);
  const region = regions[figureIndex(blueprint.arrangement, layer)] ?? 'whole';
  return { region, box: boxOf(region, regions.filter(isBand).length, blueprint.regions ?? DEFAULT_DIRECTION) };
}

/** No anchor unless a rule needs a separation: side as sign its dividing line, a filling set operation its places. */
function separationsOf(blueprint: Blueprint): readonly Separation[] {
  const separations: Separation[] = [];
  for (const [index, layer] of blueprint.layers.entries()) {
    const { region, box } = layerBox(blueprint, index);
    if (layer.carrier === 'sides') {
      const [from, to] = dividingLine(box, blueprint.division ?? NO_DIVISION);
      separations.push({ kind: 'line', region, from, to });
    } else if (layer.layout !== null && blueprint.placesShownBy !== null && PLACE_CARRIERS.includes(layer.carrier) && needsVisiblePlaces(parseRuleId(layer.rule))) {
      const { layout } = layer;
      const shown = separations.some((other) => other.kind !== 'line' && other.region === region && other.layout === layout);
      const { centers } = placesIn(box, layoutOf(layout));
      if (shown) continue;
      separations.push(blueprint.placesShownBy === 'faintDots' ? { kind: 'faintDots', region, layout, centers } : { kind: 'guideLines', region, layout, lines: guideLinesThrough(centers) });
    }
  }
  return separations;
}
