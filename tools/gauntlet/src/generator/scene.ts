/**
 * The scene: the resolved picture of every field and option, so the drawing step reads off elements instead of
 * deciding anything. Rule features, constants and noise are all drawn here by the generator.
 */

import { toPlaces } from '../bits.ts';
import { formatValue, type FeatureKind } from '../features.ts';
import { toDigits } from '../symbols.ts';
import { isStrokeLayout, layoutOf, SIDE_LAYOUTS, type Division, type LayoutName } from '../layouts.ts';
import { ALL_POSITIONS, matrixFrom, samePosition, valueAt, type Matrix, type Position } from '../matrix.ts';
import type { Option, Puzzle, SpiralEnd } from '../model.ts';
import { EMPTY_VALUE } from '../rules/descriptionLength.ts';
import type { Blueprint, LayerBlueprint } from './blueprint.ts';
import { carrierNamed, COUNT_LAYOUT, isRayLayer, RAY_LAYOUT, ROTATION, SHAPE } from './carriers.ts';
import { DICE_PLACEMENT, placesOf, scatteredPlaces, type CountPlacement } from '../countPlaces.ts';
import { raysShown, scatteredRays, type RayFillOrder } from '../rayPlaces.ts';
import { BASE_STROKE_WIDTH, COUNT_PLACES_NOISE, LINE_STYLE_NOISE, SECTOR_POSITION_NOISE, DIRECTIONAL_SHAPES, FILLS, NOISE_KINDS, BASE_SHAPES, CORNER_SHAPES, STROKE_WIDTHS } from './pools.ts';
import type { Random } from './random.ts';
import type { Element, Picture, Point, Region, Scene, SectorDirection, Separation } from '../scene.ts';
import { needsVisiblePlaces } from './constraints.ts';
import { BASE_GRADE, boxOf, boxPoint, DEFAULT_DIRECTION, gradesFrom, innerBox, isBand, MIDDLE, placesIn, px, radiusOf, regionsOf, type Box } from './fieldGeometry.ts';
import { NO_DIVISION, RING_PLACES, SPIRAL_CARRIER, SPIRAL_TYPES, spiralRadius } from './room.ts';
import { parseRuleId } from '../rules/id.ts';
import { figureCount, figureSlots } from './spiralEnds.ts';
import { strokeElements } from './strokeElements.ts';
import {
  DOT,
  DOT_FILL,
  DOT_GRADE,
  OUTER_FILL,
  NO_FILL,
  OUTER_GRADE,
  OUTER_SHAPES,
  SECTOR_PIECES,
  SPIRAL_FULL_RADIUS,
  spiralMaxStrokes,
  STROKE,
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
  /** The stroke indices of the first and last stroke of a spiral, counted from the outer end of the full spiral; innerIndex 0 means no spiral. */
  outerIndex: number;
  innerIndex: number;
  /** How far every spiral of the scene moves outward, so that the outermost stroke shown anywhere is stroke 1. */
  shift: number;
  /** The shape of the outer figure of a nesting: one with room in the middle (src/legibility.ts). */
  outerType: string;
  /** The shape a spiral is wound on: one per scene, so the spiral keeps its shape in every field and option. */
  spiralType: string;
  /** The innermost stroke any spiral of the scene shows, after the shift: its hole is the smallest an inner figure must fit. */
  innermostStroke: number;
  /** The layout of side as sign: four places on each side of the dividing line of the puzzle's division. */
  sidesLayout: LayoutName;
  empty: boolean;
  /** Whether a count layer placed the figure, so random count places may move it. */
  counted: boolean;
  /** A count layer whose elements would be too small to recognize, so they are counted as dots. */
  dots: boolean;
  /** Drawn on a filled area of an earlier layer's figure, so drawn with a halo (haloed). */
  halo: boolean;
  /** The rays of a figure: their fill order, how many, and the start ray where a rule rotates them. */
  rays: { readonly order: RayFillOrder; readonly count?: number; readonly start?: number } | null;
  /** Places of a layout where the figure sits; null for the middle. */
  places: { readonly layout: LayoutName; readonly indexes: readonly number[] } | null;
  /** Per place of the layout: 0 empty, 1 and 2 the two symbols. */
  symbols: readonly number[] | null;
}

const DEGREES_PER_STEP = 45;

const SYMBOL_FILLS: readonly string[] = ['black', 'white'];

/** Carriers whose elements sit on the places of a layout. */
const PLACE_CARRIERS: readonly string[] = ['places', 'symbols'];

/** The outer figure of a nesting is white and as large as it gets, so the inner figure shows inside it. */
function figureIn(region: Region, base: Figure, grade: number): Figure {
  if (region === 'outer') return { ...base, region, type: base.outerType, fill: OUTER_FILL, size: OUTER_GRADE, rotation: 0 };
  return { ...base, region, size: grade };
}

function applyValue(figure: Figure, layer: LayerBlueprint, kind: FeatureKind, value: number): void {
  switch (layer.carrier) {
    case 'type':
      figure.type = formatValue(kind, value);
      break;
    case 'fill':
      figure.fill = formatValue(kind, value);
      break;
    case 'lineStyle':
      figure.lineStyle = formatValue(kind, value);
      break;
    case 'strokeWidth':
      figure.strokeWidth = STROKE_WIDTHS[value - 1] ?? STROKE_WIDTHS[0];
      break;
    case 'size':
      figure.size = value;
      break;
    case 'count': {
      const layout = layer.layout ?? COUNT_LAYOUT;
      if (isRayLayer(layer)) figure.rays = { ...figure.rays, order: layer.placement as RayFillOrder, count: value };
      else figure.places = { layout, indexes: placesOf((layer.placement as CountPlacement | null) ?? DICE_PLACEMENT, value, gridSide(layout)) };
      figure.counted = true;
      break;
    }
    case 'rayStart':
      // A count layer of the same figure has the number; alone, the figure has a constant one.
      figure.rays = { ...figure.rays, order: layer.placement as RayFillOrder, start: value, ...(layer.rays === null ? {} : { count: layer.rays }) };
      break;
    case 'sectors':
      figure.divided = true;
      figure.sectors = value;
      figure.sectorPieces = layer.sectorFill?.pieces ?? figure.sectorPieces;
      figure.sectorDirection = layer.sectorFill?.direction ?? figure.sectorDirection;
      break;
    case 'sectorStart':
      // The count stays as the layer drew it; the rule turns where the fill starts.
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
      applyEnd(figure, layer, kind, value);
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

const isSpiral = (figure: Figure): boolean => figure.innerIndex > 0;

/**
 * The value moves one end of the spiral; an end no layer moves stays at its end of the full range. The inner end's
 * layer comes first, so the outer one finds it set.
 */
function applyEnd(figure: Figure, layer: LayerBlueprint, kind: FeatureKind, value: number): void {
  if (layer.end !== 'outer') figure.innerIndex = value;
  else {
    figure.outerIndex = value;
    figure.innerIndex ||= fullStrokes(kind);
  }
}

const fullStrokes = (kind: FeatureKind): number => (kind.type === 'ordinal' ? kind.max : 0);

/** The elements of a figure carry its strokes; a spiral that starts at stroke 1 does not say so. */
function strokesShown(figure: Figure): { readonly strokes?: number; readonly outerStroke?: number } {
  if (!isSpiral(figure)) return {};
  const outerStroke = figure.outerIndex - figure.shift;
  return { strokes: figure.innerIndex - figure.outerIndex + 1, ...(outerStroke > 1 ? { outerStroke } : {}) };
}

/** The places of a figure's rays, once every layer of the figure has had its say. */
function placeRays(figures: readonly Figure[]): void {
  for (const figure of figures) if (figure?.rays != null) figure.places = { layout: RAY_LAYOUT, indexes: raysShown(figure.rays.order, figure.rays.count ?? 0, figure.rays.start) };
}

/** The places `count` elements of a counted figure take under a random order. */
function scattered(layout: LayoutName, scatter: number, count: number): readonly number[] {
  return layout === RAY_LAYOUT ? scatteredRays(scatter, count) : scatteredPlaces(scatter, count, gridSide(layout));
}

function applyNoise(figures: readonly Figure[], noise: string | null, kind: FeatureKind | undefined, value: number): void {
  if (noise === null || kind === undefined) return;
  for (const figure of figures) {
    // Random places arrange the dots of a count; any other noise would not show on a dot.
    if (noise === COUNT_PLACES_NOISE && figure.counted && figure.places !== null) figure.places = { ...figure.places, indexes: scattered(figure.places.layout, value, figure.places.indexes.length) };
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
export function asDot(figure: Figure): Figure {
  return { ...figure, type: DOT, size: DOT_GRADE, fill: DOT_FILL, lineStyle: 'solid', strokeWidth: STROKE_WIDTHS[0], rotation: 0, divided: false, sectors: 0 };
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
    ...strokesShown(figure),
    ...(figure.halo ? { halo: true } : {}),
  };
  if (figure.places !== null) {
    const { layout, indexes } = figure.places;
    if (isStrokeLayout(layout)) return strokeElements({ region: figure.region, box }, layoutOf(layout), indexes);
    const { centers, size } = placesIn(box, layoutOf(layout));
    return indexes.map((index) => ({ ...base, ...symbolFill(figure, index), place: `${layout}:${index}`, center: centers[index] ?? [0, 0], radius: radiusIn(figure, size) }));
  }
  const { centers, size } = placesIn(box, MIDDLE);
  return centers.map((center) => ({ ...base, place: null, center, radius: radiusIn(figure, size) }));
}

/** A spiral counts its strokes from the outer end, so it fills its place in every field; other shapes take their grade. */
function radiusIn(figure: Figure, place: number): number {
  return isSpiral(figure) ? px(place / 2) : radiusOf(figure.size, place);
}

/** The shape and size grade a layer's figure starts with. */
interface Look {
  readonly type: string;
  readonly size: number;
}

/**
 * Overlaid layers show only their union, so each draws its own pair of shape and size: every element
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

function pictureOf(puzzle: Puzzle, blueprint: Blueprint, base: Figure, looks: readonly Look[], black: ReadonlySet<Region>, valueOf: (feature: string) => number): Picture {
  const layers = blueprint.layers.map((_layer, index) => puzzle.features[index]).filter((feature) => feature !== undefined);
  const regions = figureRegions(blueprint);
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  const figures: Figure[] = [];
  for (const [index, feature] of layers.entries()) {
    const slot = slots[index] ?? 0;
    const layer = blueprint.layers[index];
    const region = regions[slot] ?? 'whole';
    figures[slot] ??= { ...figureIn(region, base, layer?.baseGrade ?? BASE_GRADE), ...looks[slot], ...(black.has(region) ? { fill: SMALL_SHAPE_FILL } : {}) };
    const figure = figures[slot];
    if (figure === undefined || layer === undefined) continue;
    const beneath = blueprint.arrangement === 'strokeOverlay' && index > 0 ? figure.places : null;
    applyValue(figure, layer, feature.kind, valueOf(feature.name));
    if (beneath !== null) figure.places = sumOf(beneath, figure.places);
    if (layer.dots) figure.dots = true;
  }
  placeRays(figures);
  const noise = puzzle.features.find((feature) => feature.role === 'noise');
  applyNoise(figures, blueprint.noise, noise?.kind, noise === undefined ? 0 : valueOf(noise.name));
  haloed(figures, blueprint);
  const count = regions.filter(isBand).length;
  const drawn: Element[] = [];
  for (const figure of figures) {
    const box = figure.region === 'inner' ? innerBox(drawn.filter((element) => element.region === 'outer'), figure.innermostStroke, blueprint.spiralGap) : boxOf(figure.region, count, blueprint.regions ?? DEFAULT_DIRECTION);
    drawn.push(...elementsOf(figure, box));
  }
  return drawn;
}

type Places = NonNullable<Figure['places']>;

/** A stroke both layers show is one line. */
function sumOf(beneath: Places, above: Figure['places']): Places {
  return { layout: beneath.layout, indexes: [...new Set([...beneath.indexes, ...(above?.indexes ?? [])])].sort((a, b) => a - b) };
}

/** The region of each figure slot. */
function figureRegions({ arrangement, layers }: Blueprint): readonly Region[] {
  return regionsOf(arrangement, figureCount(arrangement, layers));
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
  if (isSpiral(figure)) return false;
  return figure.divided || figure.dots || !UNFILLED.includes(figure.fill) || carriers.includes('fill');
}

/**
 * Marks the figures that lie on a filled area of an earlier layer's figure: without a halo, an element
 * of the same color merges into that area, like black count dots on a black sector fill (IX/15). A plain nesting
 * (white outer figure), an inner figure in a spiral's hole, separate regions and white figures get none, and so do
 * lines meeting at a junction, which a halo would cut apart.
 */
function haloed(figures: Figure[], blueprint: Blueprint): void {
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  const carriersOf = (slot: number): string[] => blueprint.layers.flatMap((layer, index) => (slots[index] === slot ? [layer.carrier] : []));
  for (const [slot, figure] of figures.entries()) {
    if (figure === undefined) continue;
    figure.halo = figures.slice(0, slot).some((lower, index) => lower !== undefined && liesOn(figure.region, lower.region) && hasFilledArea(lower, carriersOf(index)));
  }
}

/** The plus side holds the first half of a side layout's places, the minus side the second. */
function placesPerSide(layout: LayoutName): number {
  return layoutOf(layout).size / 2;
}

/** Places across a square grid. */
function gridSide(layout: LayoutName): number {
  return Math.sqrt(layoutOf(layout).size);
}

/** Enough of a blueprint to tell whether something turns its shapes. */
interface Turnable {
  readonly layers: readonly Pick<LayerBlueprint, 'carrier'>[];
  readonly noise: string | null;
}

function rotates(blueprint: Turnable): boolean {
  return blueprint.layers.some((layer) => layer.carrier === ROTATION) || NOISE_KINDS.some((kind) => kind.rotation && kind.name === blueprint.noise);
}

/** The shapes the figure of a puzzle may take: directional ones when something turns it, so every turn shows. */
export function baseShapesOf(blueprint: Turnable): readonly string[] {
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
    outerIndex: 1,
    innerIndex: 0,
    shift: 0,
    spiralType: '',
    innermostStroke: 0,
    sidesLayout: SIDE_LAYOUTS[blueprint.division ?? NO_DIVISION],
    outerType: '',
    empty: false,
    counted: false,
    dots: false,
    rays: null,
    places: null,
    symbols: null,
  };
}

/** Only polygons wind into countable strokes; keep the drawn shape if it holds the innermost stroke at its radius, else the square, else the first that fits. */
function spiralTypeFor(type: string, innermostStroke: number, radius: number, gap: number): string {
  const fitting = SPIRAL_TYPES.filter((spiral) => spiralMaxStrokes(spiral, radius, gap) >= innermostStroke);
  return [type, 'square'].find((spiral) => fitting.includes(spiral)) ?? fitting[0] ?? type;
}

/** How far the spirals move outward, and the innermost stroke any of them shows then. */
function spiralSpan(blueprint: Blueprint, puzzle: Puzzle): { readonly shift: number; readonly innermostStroke: number } {
  const spirals = puzzle.features.flatMap((feature, index) => {
    const layer = blueprint.layers[index];
    return layer?.carrier === SPIRAL_CARRIER ? [{ layer, feature }] : [];
  });
  if (spirals.length === 0) return { shift: 0, innermostStroke: 0 };
  const valuesAt = (end: SpiralEnd): readonly number[] =>
    spirals.filter(({ layer }) => layer.end === end).flatMap(({ feature }) => [...feature.values.flat(), ...puzzle.options.map((option) => option.get(feature.name) ?? 0)]);
  const outers = valuesAt('outer');
  const inners = valuesAt('inner');
  const shift = outers.length > 0 ? Math.min(...outers) - 1 : 0;
  const innermost = inners.length > 0 ? Math.max(...inners) : Math.max(...spirals.map(({ feature }) => fullStrokes(feature.kind)));
  return { shift, innermostStroke: innermost - shift };
}

export function drawScene(random: Random, blueprint: Blueprint, puzzle: Puzzle): Scene {
  return drawSolvedScene(random, blueprint, puzzle).scene;
}

/** What a layer is drawn on: shape and size grade are null when they differ between fields or options. */
export interface LayerFigure {
  readonly region: Region;
  readonly shape: string | null;
  readonly size: number | null;
  readonly dots: boolean;
}

/** Read off the blueprint and the looks the scene starts from, so it draws no random number. */
function figuresOf(blueprint: Blueprint, base: Figure, looks: readonly Look[]): readonly LayerFigure[] {
  const regions = figureRegions(blueprint);
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  return blueprint.layers.map((_layer, index) => {
    const slot = slots[index] ?? 0;
    const region = regions[slot] ?? 'whole';
    const sharing = blueprint.layers.filter((_other, other) => slots[other] === slot);
    // A stroke figure has no shape of the pool and no size grade: a player sees its lines.
    if (sharing.some((layer) => isStrokeLayout(layer.layout))) return { region, shape: STROKE, size: null, dots: false };
    if (sharing.some((layer) => layer.dots)) return { region, shape: DOT, size: DOT_GRADE, dots: true };
    const start = { ...figureIn(region, base, sharing[0]?.baseGrade ?? BASE_GRADE), ...looks[slot] };
    // Noise leaves the outer figure alone (applyNoise).
    const isNoisy = (feature: string): boolean => region !== 'outer' && blueprint.noise === feature;
    const shapeVaries = isNoisy('type') || sharing.some((layer) => carrierNamed(layer.carrier)?.writes === SHAPE);
    const sizeVaries = isNoisy('size') || sharing.some((layer) => layer.carrier === 'size');
    return { region, shape: shapeVaries ? null : start.type, size: sizeVaries ? null : start.size, dots: false };
  });
}

/** Every field as it is, the "?" field and the hidden field included: what the solved matrix shows. */
export type SolvedFields = Matrix<Picture>;

/**
 * The scene and the solved fields from the same draw. The solved fields use no random number and do not change which
 * figures turn black, so every seed keeps the scene it had.
 */
export function drawSolvedScene(random: Random, blueprint: Blueprint, puzzle: Puzzle): { readonly scene: Scene; readonly solvedFields: SolvedFields; readonly figures: readonly LayerFigure[] } {
  const drawn = drawBaseFigure(random, blueprint);
  const outerType = blueprint.arrangement === 'nesting' ? (blueprint.outerShape ?? random.pick(OUTER_SHAPES)) : '';
  const span = spiralSpan(blueprint, puzzle);
  const spiralLayer = blueprint.layers.findIndex((layer) => layer.carrier === SPIRAL_CARRIER);
  const radius = spiralLayer < 0 ? SPIRAL_FULL_RADIUS : spiralRadius(blueprint, spiralLayer);
  const base = { ...drawn, outerType, spiralType: spiralTypeFor(drawn.type, span.innermostStroke, radius, blueprint.spiralGap), ...span };
  const looks = overlayLooks(random, blueprint);
  const featureByName = new Map(puzzle.features.map((feature) => [feature.name, feature]));
  const solvedIn = (black: ReadonlySet<Region>): SolvedFields => matrixFrom((position) =>
    pictureOf(puzzle, blueprint, base, looks, black, (name) => {
      const feature = featureByName.get(name);
      return feature === undefined ? 0 : valueAt(feature.values, position);
    }));
  const sceneIn = (black: ReadonlySet<Region>): Scene => {
    const solved = solvedIn(black);
    const isShown = (position: Position) => !samePosition(position, puzzle.question) && !puzzle.hidden.some((hidden) => samePosition(hidden, position));
    const fieldPicture = (position: Position): Picture | null => (isShown(position) ? valueAt(solved, position) : null);
    const optionPicture = (option: Option): Picture => pictureOf(puzzle, blueprint, base, looks, black, (name) => option.get(name) ?? 0);
    const rows = [0, 1, 2].map((row) => ALL_POSITIONS.filter((position) => position.row === row).map(fieldPicture));
    return { fields: rows, options: puzzle.options.map(optionPicture), separations: separationsOf(blueprint) };
  };
  // A figure's fill holds in every field and option, so it turns black only once all of them are drawn.
  const drawnScene = sceneIn(new Set());
  const black = regionsInBlack(blueprint, [...drawnScene.fields.flat(), ...drawnScene.options]);
  return { scene: black.size === 0 ? drawnScene : sceneIn(black), solvedFields: solvedIn(black), figures: figuresOf(blueprint, base, looks) };
}

/** Rules that tell their values by fill: their figure keeps every fill they draw. */
const FILL_CARRIERS: readonly string[] = ['fill', 'symbols'];

/**
 * The regions whose figure is drawn black: an arrow or a dart that its fill leaves below the minimum radius
 * and black makes legible, in some field or option. Never where a rule tells its values by fill, and never overlaid:
 * an overlay draws bare outlines, and black would hide what the other layers draw on the same places.
 */
function regionsInBlack(blueprint: Blueprint, pictures: readonly (Picture | null)[]): ReadonlySet<Region> {
  if (blueprint.arrangement === 'overlay') return new Set();
  const regions = figureRegions(blueprint);
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  const fillTold = new Set(blueprint.layers.flatMap((layer, index) => (FILL_CARRIERS.includes(layer.carrier) ? [regions[slots[index] ?? 0]] : [])));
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
  const regions = figureRegions(blueprint);
  const region = regions[figureSlots(blueprint.arrangement, blueprint.layers)[layer] ?? 0] ?? 'whole';
  return { region, box: boxOf(region, regions.filter(isBand).length, blueprint.regions ?? DEFAULT_DIRECTION) };
}

/** No separation unless a rule needs one: side as sign its dividing line, a filling set operation its places. */
function separationsOf(blueprint: Blueprint): readonly Separation[] {
  const separations: Separation[] = [];
  for (const [index, layer] of blueprint.layers.entries()) {
    const { region, box } = layerBox(blueprint, index);
    if (layer.carrier === 'sides') {
      const [from, to] = dividingLine(box, blueprint.division ?? NO_DIVISION);
      separations.push({ kind: 'line', region, from, to });
    } else if (layer.layout !== null && !isStrokeLayout(layer.layout) && blueprint.placesShownBy !== null && PLACE_CARRIERS.includes(layer.carrier) && needsVisiblePlaces(parseRuleId(layer.rule))) {
      const { layout } = layer;
      const shown = separations.some((other) => other.kind !== 'line' && other.region === region && other.layout === layout);
      const { centers } = placesIn(box, layoutOf(layout));
      if (shown) continue;
      separations.push(blueprint.placesShownBy === 'faintDots' ? { kind: 'faintDots', region, layout, centers } : { kind: 'guideLines', region, layout, lines: guideLinesThrough(centers) });
    }
  }
  return separations;
}
