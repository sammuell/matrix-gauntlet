/**
 * The scene: the resolved picture of every field and option, so the drawing step reads off elements instead of
 * deciding anything. Rule features, constants and noise are all drawn here by the generator.
 */

import { toPlaces } from '../bits.ts';
import { formatValue, type FeatureKind } from '../features.ts';
import { toDigits } from '../symbols.ts';
import { layoutOf, SIDE_LAYOUTS, type Division, type LayoutName } from '../layouts.ts';
import { ALL_POSITIONS, samePosition, valueAt, type Position } from '../matrix.ts';
import type { Option, Puzzle } from '../model.ts';
import { EMPTY_VALUE } from '../rules/descriptionLength.ts';
import type { Arrangement } from './structures.ts';
import type { Blueprint, LayerBlueprint } from './blueprint.ts';
import { COUNT_LAYOUT, ROTATION } from './carriers.ts';
import { DICE_PLACEMENT, placesOf, scatteredPlaces } from '../countPlaces.ts';
import { BASE_STROKE_WIDTH, COUNT_PLACES_NOISE, LINE_STYLE_NOISE, distinctRotations, FILLS, NOISE_KINDS, ROTATION_STEPS, BASE_SHAPES, CORNER_SHAPES, SIZE_GRADES, STROKE_WIDTHS } from './pools.ts';
import type { Random } from './random.ts';
import type { Element, Picture, Point, Region, RegionDirection, RegionPosition, Scene, Separation } from '../scene.ts';
import { needsVisiblePlaces } from './constraints.ts';
import { parseRuleId } from '../rules/id.ts';
import {
  COUNTED_LINE_STYLE,
  DOT,
  DOT_FILL,
  DOT_GRADE,
  INNER_SHARE,
  OUTER_FILL,
  OUTER_GRADE,
  OUTER_SHAPES,
  SPIRAL_MAX_STROKES,
  spiralGap,
  spiralHoldsInnerFigure,
  spiralHoleRadius,
  spiralInnerRoom,
} from '../legibility.ts';

interface Figure {
  region: Region;
  type: string;
  size: number;
  fill: string;
  lineStyle: string;
  strokeWidth: string;
  rotation: number;
  sectors: number;
  sectorStart: number;
  strokes: number;
  /** The shape of the outer figure of a nesting: one with room in the middle (src/legibility.ts). */
  outerType: string;
  /** The shape a spiral is wound on: one per scene, so the spiral keeps its shape in every field and option. */
  spiralType: string;
  /** The most strokes any spiral of the scene shows: its hole is the smallest an inner figure must fit. */
  mostStrokes: number;
  /** The layout of side as sign: three places on each side of the dividing line of the puzzle's division. */
  sidesLayout: LayoutName;
  empty: boolean;
  /** Whether a count layer placed the figure, so random count places may move it. */
  counted: boolean;
  /** A count layer whose elements would be too small to recognize, so they are counted as dots. */
  dots: boolean;
  /** Places of a layout where the figure sits; null for the middle. */
  places: { readonly layout: LayoutName; readonly indexes: readonly number[] } | null;
  /** Per place of the layout: 0 empty, 1 and 2 the two symbols. */
  symbols: readonly number[] | null;
}

const DEGREES_PER_STEP = 45;
const SPIRAL_TYPES: readonly string[] = Object.keys(SPIRAL_MAX_STROKES);
/** The base shapes a rotation, as rule or noise, may use: those that show every step. */
const ORIENTED_SHAPES: readonly string[] = BASE_SHAPES.filter((type) => distinctRotations(type) === ROTATION_STEPS);
const OUTER_ORIENTED_SHAPES: readonly string[] = OUTER_SHAPES.filter((type) => distinctRotations(type) === ROTATION_STEPS);
const SYMBOL_FILLS: readonly string[] = ['black', 'white'];
/** The division of a puzzle without side as sign, so every figure has a sides layout. */
const NO_DIVISION: Division = 'horizontal';
const PLACES_PER_SIDE = 3;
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

/** A figure of `grade` on a place of size `place`. */
export function radiusOf(grade: number, place: number): number {
  const share = SMALLEST_GRADE_SHARE * (LARGEST_GRADE_SHARE / SMALLEST_GRADE_SHARE) ** ((grade - 1) / (SIZE_GRADES - 1));
  return px((share * place) / 2);
}

/** Centers and place size of the points of a layout in a box. */
function placesIn(box: Box, points: readonly (readonly [number, number])[]): { readonly centers: readonly (readonly [number, number])[]; readonly size: number } {
  const across = Math.max(new Set(points.map(([x]) => x)).size, new Set(points.map(([, y]) => y)).size);
  const size = Math.min(box.width, box.height) / across;
  const half = (Math.min(box.width, box.height) - size) / 2;
  const middle = [box.x + box.width / 2, box.y + box.height / 2] as const;
  return { centers: points.map(([x, y]) => [px(middle[0] + x * half), px(middle[1] + y * half)] as const), size };
}

const RING_PLACES = 'ring8';
const MIDDLE = [0, 0] as const;
/** The size of a figure without a size rule: grade 3, about 0.7 of the place. */
const BASE_GRADE = 3;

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
function figureIn(region: Region, base: Figure): Figure {
  if (region === 'outer') return { ...base, region, type: base.outerType, fill: OUTER_FILL, size: OUTER_GRADE };
  return { ...base, region };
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
      figure.sectors = value;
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
      figure.places = { layout: figure.sidesLayout, indexes: Array.from({ length: Math.abs(value) }, (_unused, index) => (value > 0 ? index : PLACES_PER_SIDE + index)) };
      break;
  }
  if (kind.type === 'nominal' && formatValue(kind, value) === EMPTY_VALUE) figure.empty = true;
}

function applyNoise(figures: readonly Figure[], noise: string | null, kind: FeatureKind | undefined, value: number): void {
  if (noise === null || kind === undefined) return;
  // A dot carries only its count: noise on it would not show.
  for (const figure of figures.filter((each) => !each.dots)) {
    if (noise === 'rotationPerShape' || noise === 'rotationPerField') figure.rotation = value * DEGREES_PER_STEP;
    // The outer figure keeps its grade, or the inner figure would lose its room.
    else if (noise === 'size' && figure.region !== 'outer') figure.size = value;
    else if (noise === 'type') figure.type = formatValue(kind, value);
    else if (noise === LINE_STYLE_NOISE) figure.lineStyle = formatValue(kind, value);
    else if (noise === 'sectorPosition') figure.sectorStart = value;
    else if (noise === COUNT_PLACES_NOISE && figure.counted && figure.places !== null) figure.places = { ...figure.places, indexes: scatteredPlaces(value, figure.places.indexes.length, gridSide(figure.places.layout)) };
  }
}

/** The two symbols are the same shape in black (1) and white (2). */
function symbolFill(figure: Figure, index: number): { readonly fill?: string } {
  const digit = figure.symbols?.[index];
  return digit === undefined ? {} : { fill: SYMBOL_FILLS[digit - 1] ?? figure.fill };
}

/** A dot is counted, not recognized: one look for every dot, whatever the figure would have been. */
function asDot(figure: Figure): Figure {
  return { ...figure, type: DOT, size: DOT_GRADE, fill: DOT_FILL, lineStyle: 'solid', strokeWidth: STROKE_WIDTHS[0], rotation: 0, sectors: 0 };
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
    ...(figure.sectors > 0 ? { sectors: figure.sectors, sectorStart: figure.sectorStart } : {}),
    ...(figure.strokes > 0 ? { strokes: figure.strokes } : {}),
  };
  if (figure.places !== null) {
    const { layout, indexes } = figure.places;
    const { centers, size } = placesIn(box, layoutOf(layout).points);
    return indexes.map((index) => ({ ...base, ...symbolFill(figure, index), place: `${layout}:${index}`, center: centers[index] ?? [0, 0], radius: radiusIn(figure, size) }));
  }
  const { centers, size } = placesIn(box, [MIDDLE]);
  return centers.map((center) => ({ ...base, place: null, center, radius: radiusIn(figure, size) }));
}

/** A spiral counts its strokes from the outer end, so it fills its place in every field; other shapes take their grade. */
function radiusIn(figure: Figure, place: number): number {
  return figure.strokes > 0 ? px(place / 2) : radiusOf(figure.size, place);
}

/** The inner figure sits in the middle of the outer one, inside its free area: for a spiral, the smallest hole. */
function innerBox(outer: readonly Pick<Element, 'center' | 'radius' | 'type' | 'lineStyle' | 'strokes'>[], mostStrokes: number): Box {
  const shape = outer[0];
  if (shape === undefined) return WHOLE;
  const hole = shape.strokes === undefined ? null : spiralHoleRadius(shape.type, shape.radius, mostStrokes, spiralGap([shape.lineStyle]));
  return boxAround(shape.center, hole === null ? 2 * shape.radius * INNER_SHARE : 2 * spiralInnerRoom(hole));
}

function boxAround(center: Point, side: number): Box {
  return { x: center[0] - side / 2, y: center[1] - side / 2, width: side, height: side };
}

function pictureOf(puzzle: Puzzle, blueprint: Blueprint, base: Figure, valueOf: (feature: string) => number): Picture {
  const layers = blueprint.layers.map((_layer, index) => puzzle.features[index]).filter((feature) => feature !== undefined);
  const regions = regionsOf(blueprint.arrangement, layers.length);
  const figures: Figure[] = [];
  for (const [index, feature] of layers.entries()) {
    const slot = figureIndex(blueprint.arrangement, index);
    figures[slot] ??= figureIn(regions[slot] ?? 'whole', base);
    const layer = blueprint.layers[index];
    const figure = figures[slot];
    if (figure === undefined || layer === undefined) continue;
    applyValue(figure, layer, feature.kind, valueOf(feature.name));
    if (layer.dots) figure.dots = true;
  }
  const noise = puzzle.features.find((feature) => feature.role === 'noise');
  applyNoise(figures, blueprint.noise, noise?.kind, noise === undefined ? 0 : valueOf(noise.name));
  const count = regions.filter(isBand).length;
  const drawn: Element[] = [];
  for (const figure of figures) {
    const box = figure.region === 'inner' ? innerBox(drawn.filter((element) => element.region === 'outer'), figure.mostStrokes) : boxOf(figure.region, count, blueprint.regions ?? DEFAULT_DIRECTION);
    drawn.push(...elementsOf(figure, box));
  }
  return drawn;
}

/** What the room of the elements depends on, of a blueprint still being drawn. */
export interface Room {
  readonly arrangement: Arrangement;
  readonly layers: readonly Pick<LayerBlueprint, 'carrier' | 'layout'>[];
  readonly noise: string | null;
  readonly division: Division | null;
}

/** The layers that draw into the same figure as `layer`. */
function figureMates(room: Room, layer: number): Room['layers'] {
  return room.layers.filter((_other, other) => figureIndex(room.arrangement, other) === figureIndex(room.arrangement, layer));
}

function regionOfLayer(room: Room, layer: number): Region {
  return regionsOf(room.arrangement, room.layers.length)[figureIndex(room.arrangement, layer)] ?? 'whole';
}

/** The figure's smallest size grade: the lowest grade if a size rule or size noise varies it, else the fixed base grade. */
function smallestGrade(room: Room, layer: number): number {
  if (regionOfLayer(room, layer) === 'outer') return OUTER_GRADE;
  const sizeLayer = figureMates(room, layer).some(({ carrier }) => carrier === 'size');
  // Size noise leaves the outer figure alone and never reaches an inner count (blueprint.ts, drawNoise).
  return sizeLayer || room.noise === 'size' ? 1 : BASE_GRADE;
}

/** The places the figure of `layer` sits on: the layout of the layer of its figure that places it, else the middle. */
function placesOfFigure(room: Room, layer: number): readonly (readonly [number, number])[] {
  for (const { carrier, layout } of figureMates(room, layer)) {
    if (carrier === 'count') return layoutOf(layout ?? COUNT_LAYOUT).points;
    if (carrier === 'position') return layoutOf(RING_PLACES).points;
    if (carrier === 'sides') return layoutOf(SIDE_LAYOUTS[room.division ?? NO_DIVISION]).points;
    if (layout !== null) return layoutOf(layout).points;
  }
  return [MIDDLE];
}

/** The box a layer's figure is drawn in, at its smallest: an inner figure in the smallest outer figure. */
function smallestBoxOf(room: Room, layer: number): Box {
  const region = regionOfLayer(room, layer);
  // Turning the box leaves its room as it is, so either direction will do.
  if (region !== 'inner') return boxOf(region, regionsOf(room.arrangement, room.layers.length).filter(isBand).length, DEFAULT_DIRECTION);
  const center = [MARGIN + USABLE / 2, MARGIN + USABLE / 2] as const;
  if (room.layers[0]?.carrier === 'spiral') return boxAround(center, 2 * spiralInnerRoom(smallestSpiralHole(USABLE / 2)));
  return innerBox([{ center, radius: radiusOf(OUTER_GRADE, USABLE), type: '', lineStyle: COUNTED_LINE_STYLE }], 0);
}

/** The worst case before the strokes are drawn: every shape that holds an inner figure, at its most strokes. */
function smallestSpiralHole(outerRadius: number): number {
  const holes = SPIRAL_TYPES.filter(spiralHoldsInnerFigure).map((type) => spiralHoleRadius(type, outerRadius, SPIRAL_MAX_STROKES[type] ?? 0, spiralGap([COUNTED_LINE_STYLE])));
  return Math.min(...holes);
}

/** The smallest radius an element of the figure of `layer` could take in any field or option. */
export function smallestRadius(room: Room, layer: number): number {
  return radiusOf(smallestGrade(room, layer), placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size);
}

/** Places across a square grid. */
function gridSide(layout: LayoutName): number {
  return Math.sqrt(layoutOf(layout).size);
}

function isBand(region: Region): region is RegionPosition {
  return region === 'start' || region === 'middle' || region === 'end';
}

function rotates(blueprint: Blueprint): boolean {
  return blueprint.layers.some((layer) => layer.carrier === ROTATION) || NOISE_KINDS.some((kind) => kind.rotation && kind.name === blueprint.noise);
}

function drawBaseFigure(random: Random, blueprint: Blueprint): Figure {
  return {
    region: 'whole',
    type: random.pick(rotates(blueprint) ? ORIENTED_SHAPES : BASE_SHAPES),
    size: BASE_GRADE,
    fill: random.pick(FILLS),
    lineStyle: blueprint.lineStyle,
    strokeWidth: BASE_STROKE_WIDTH,
    rotation: 0,
    sectors: 0,
    sectorStart: 0,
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

/** Only polygons wind into countable strokes; keep the drawn shape if its cap holds the most strokes, else the square, else the first that fits. */
function spiralTypeFor(type: string, mostStrokes: number): string {
  const fitting = SPIRAL_TYPES.filter((spiral) => (SPIRAL_MAX_STROKES[spiral] ?? 0) >= mostStrokes);
  return [type, 'square'].find((spiral) => fitting.includes(spiral)) ?? fitting[0] ?? type;
}

function mostStrokes(blueprint: Blueprint, puzzle: Puzzle): number {
  const spirals = puzzle.features.filter((_feature, index) => blueprint.layers[index]?.carrier === 'spiral');
  return Math.max(0, ...spirals.flatMap((feature) => [...feature.values.flat(), ...puzzle.options.map((option) => option.get(feature.name) ?? 0)]));
}

export function drawScene(random: Random, blueprint: Blueprint, puzzle: Puzzle): Scene {
  const drawn = drawBaseFigure(random, blueprint);
  const outerType = blueprint.arrangement === 'nesting' ? random.pick(rotates(blueprint) ? OUTER_ORIENTED_SHAPES : OUTER_SHAPES) : '';
  const most = mostStrokes(blueprint, puzzle);
  const base = { ...drawn, outerType, spiralType: spiralTypeFor(drawn.type, most), mostStrokes: most };
  const featureByName = new Map(puzzle.features.map((feature) => [feature.name, feature]));
  const fieldPicture = (position: Position): Picture | null => {
    if (samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position))) return null;
    return pictureOf(puzzle, blueprint, base, (name) => {
      const feature = featureByName.get(name);
      return feature === undefined ? 0 : valueAt(feature.values, position);
    });
  };
  const optionPicture = (option: Option): Picture => pictureOf(puzzle, blueprint, base, (name) => option.get(name) ?? 0);
  const rows = [0, 1, 2].map((row) => ALL_POSITIONS.filter((position) => position.row === row).map(fieldPicture));
  return { fields: rows, options: puzzle.options.map(optionPicture), separations: separationsOf(blueprint) };
}

/** Across the whole box when straight; a diagonal runs corner to corner of the square the places sit in. */
function dividingLine(box: Box, division: Division): readonly [Point, Point] {
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const half = Math.min(box.width, box.height) / 2;
  const ends: Readonly<Record<Division, readonly [number, number, number, number]>> = {
    horizontal: [box.x, y, box.x + box.width, y],
    vertical: [x, box.y, x, box.y + box.height],
    diagonal: [x - half, y - half, x + half, y + half],
    antiDiagonal: [x - half, y + half, x + half, y - half],
  };
  const [x1, y1, x2, y2] = ends[division];
  return [[px(x1), px(y1)], [px(x2), px(y2)]];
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
      const { centers } = placesIn(box, layoutOf(layout).points);
      if (shown) continue;
      separations.push(blueprint.placesShownBy === 'faintDots' ? { kind: 'faintDots', region, layout, centers } : { kind: 'guideLines', region, layout, lines: guideLinesThrough(centers) });
    }
  }
  return separations;
}
