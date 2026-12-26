/**
 * The blueprint of a puzzle: everything that is drawn before any value exists. Rules and carriers of the layers,
 * how they are arranged, the "?", the hidden field, noise and the look. Values, options and the scene follow from it.
 *
 * Draw order: novelty, arrangement, layers, "?", hidden field, noise, look. Every choice is uniform over what the
 * level and the earlier choices allow; a combination that cannot be built is drawn again (up to MAX_ATTEMPTS).
 */

import { domainOf } from '../features.ts';
import type { LayoutName } from '../layouts.ts';
import type { Level } from '../level.ts';
import { fieldClass, samePosition, type FieldClass, type Position } from '../matrix.ts';
import { earlierGroups, newGroups } from './groups.ts';
import type { Rule } from '../rules/types.ts';
import { hiddenPositions, needsVisiblePlaces, questionPositions } from './constraints.ts';
import { candidatesAt, candidatesInGroup, type Candidate } from './candidates.ts';
import { pickVariant } from './variants.ts';
import { clashesWithRotation, hidesFilling, lineStyleSpoilsCount } from './clashes.ts';
import { carrierNamed, COUNT_LAYOUT, INNER_COUNT_LAYOUT, isRayLayer, RAY_LAYOUT, RAY_START, ROTATION, SECTOR_FILL, SHAPE } from './carriers.ts';
import { fieldWeight, FILL_ORDER_FROM_LEVEL, levelDraw, OPTIONAL_FEATURE_CHANCE, type LevelDraw } from './levels.ts';
import { DICE_PLACEMENT, FILL_ORDERS, type CountPlacement } from '../countPlaces.ts';
import { isRayFillOrder, RAY_COUNT, RAY_FILL_ORDERS, type RayFillOrder } from '../rayPlaces.ts';
import { isStrokeFigure } from '../strokeFigures.ts';
import { DrawError } from './drawError.ts';
import { checkPins } from './pins.ts';
import { BASE_SHAPES, BASE_STROKE_WIDTH, CORNER_SHAPES, COUNT_PLACES_NOISE, LINE_STYLE_NOISE, MIN_NOISE_LINE_STYLES, NOISE_KINDS, STROKE_WIDTHS } from './pools.ts';
import { BASE_GRADE } from './fieldGeometry.ts';
import { figureMates, GeometryMemo, legibleBaseGrade, raysFit, regionOfLayer, smallestRadius, spiralStrokesAt, spiralStylesOfRule, type Room } from './room.ts';
import { drawEndValues, drawEnds, endKindsAt, figureCount, figureSlots, isSecondEnd, type EndDraw, type EndKind, type EndRule } from './spiralEnds.ts';
import { baseShapesOf } from './scene.ts';
import { ALL_SECTOR_PIECES, COUNTERCLOCKWISE_CHANCE, divisionPossible, divisionsFor, EITHER_DIRECTION_FROM_LEVEL, runsThroughCorners } from './sectorDivision.ts';
import type { SectorSetup, SpiralEnd } from '../model.ts';
import { kindOfLayer, MAX_WRONG_VALUES } from './draft.ts';
import { drawLayerValues } from './values.ts';
import { noveltySeedOf, randomFrom, type Random } from './random.ts';
import { findRule } from '../rules/index.ts';
import { parseRuleId } from '../rules/id.ts';
import { DIVISIONS, type Division } from '../layouts.ts';
import { drawOverlayLayers } from './strokeOverlay.ts';
import { PLACE_DISPLAYS, REGION_DIRECTIONS, type PlaceDisplay, type RegionDirection, type SectorDirection } from '../scene.ts';
import { countAsDots, COUNTED_LINE_STYLE, lineStylesThatFit, maxSectorPieces, minimumRadius, OUTER_SHAPES, spiralGap } from '../legibility.ts';
import { ARRANGEMENT_LEVELS, FORCED_ARRANGEMENT, MAX_LAYERS, STRUCTURES, THREE_FEATURE_BUNDLE_FROM_LEVEL, type Arrangement, type UnlockedArrangement } from './structures.ts';

/** The room of the elements, with the layers as the blueprint has them so far. */
interface LayerRoom extends Room {
  readonly layers: readonly LayerBlueprint[];
}

export type Direction = 'row' | 'column' | 'diagonal' | 'antiDiagonal' | 'both';

export interface LayerBlueprint {
  /** The rule id with its scope, e.g. "progression(start=free,step=2)/row". */
  readonly rule: string;
  readonly family: string;
  readonly carrier: string;
  readonly layout: LayoutName | null;
  readonly withEmpty: boolean;
  readonly direction: Direction;
  readonly level: Level;
  readonly type: string;
  readonly difficulty: number;
  /** How a count layer places its elements, or the fill order of its rays; null for every other carrier. */
  readonly placement: CountPlacement | RayFillOrder | null;
  /** The number of rays of a figure that only rotates them; null for every other layer. */
  readonly rays: number | null;
  /** A count of rays on a figure that rotates them too: neither none nor all, or every rotation would look alike. */
  readonly rotatingRays: boolean;
  /** A count layer drawn as dots in every field and option, since its elements could fall below the minimum radius. */
  readonly dots: boolean;
  /** The grade the layer's figure starts at: the base grade, or a larger one where it would fall below 7 px. */
  readonly baseGrade: number;
  /** The changing end of a spiral layer; null for every other carrier. */
  readonly end: SpiralEnd | null;
  /** The most strokes a spiral layer may show at its radius; null for every other carrier. */
  readonly maxStrokes: number | null;
  /** How a sectors layer divides its figure; null for every other carrier. */
  readonly sectorFill: SectorSetup | null;
}

/** What makes the puzzle new on its level: a rule type or a structure. */
export interface Novelty {
  readonly kind: 'rule' | 'structure';
  readonly name: string;
}

export interface Blueprint {
  readonly seed: number;
  readonly level: Level;
  /** Null when the layers were pinned. */
  readonly novelty: Novelty | null;
  readonly arrangement: Arrangement;
  readonly layers: readonly LayerBlueprint[];
  readonly question: Position;
  readonly fieldClass: FieldClass;
  readonly hidden: Position | null;
  readonly noise: string | null;
  readonly lineStyles: readonly string[];
  /** The style of every element when no layer carries the line style and no line style noise is drawn; else solid. */
  readonly lineStyle: string;
  /** How the places of a set operation that fills empty places are shown; null when no rule needs them shown. */
  readonly placesShownBy: PlaceDisplay | null;
  /** How the regions of separate layers run; null without separate layers. */
  readonly regions: RegionDirection | null;
  /** The direction of the dividing line of side as sign; null without it. */
  readonly division: Division | null;
  /** The styles of the pool every element has room for: the constant style and line style noise draw from them. */
  readonly fittingLineStyles: readonly string[];
  /** The gap between the turns of every spiral of the puzzle, as render derives it. */
  readonly spiralGap: number;
  /** The shape of the figure, fixed here when a sectors layer divides it by its corners or not; else null and drawn by the scene. */
  readonly shape: string | null;
  /** The shape of the outer figure of a nesting, fixed here for the same reason; else null. */
  readonly outerShape: string | null;
}

/** A layer fixed by the caller: a rule and the carrier it runs on. */
export interface PinnedLayer {
  readonly candidate: Candidate;
  /** The changing end of a pinned spiral; the inner one when absent. */
  readonly end?: SpiralEnd;
}

export interface Pins {
  readonly layers: readonly PinnedLayer[];
  readonly question?: Position;
  /** A position, or null for no hidden field. */
  readonly hidden?: Position | null;
  /** The placement of every count layer. */
  readonly fillOrder?: CountPlacement | RayFillOrder;
  /** The constant line style. */
  readonly lineStyle?: string;
  /** The direction of the regions of separate layers. */
  readonly regions?: RegionDirection;
  /** Guide lines or faint dots for the places a rule needs shown. */
  readonly separation?: PlaceDisplay;
  /** The direction of the dividing line of side as sign. */
  readonly division?: Division;
  /** The division k of every sectors layer. */
  readonly sectorPieces?: number;
  /** The way every sectors layer fills. */
  readonly sectorDirection?: SectorDirection;
}

/** What the previous puzzle rules out for this one. */
export interface Avoid {
  readonly types?: ReadonlySet<string>;
  readonly question?: Position;
}

export interface DrawRequest {
  readonly level: Level;
  readonly seed: number;
  /** How many attempts hold on to the seed's novelty; 0 once none of its blueprints has verified. */
  readonly seedNoveltyAttempts?: number;
  readonly pins?: Pins;
  readonly avoid?: Avoid;
}

/**
 * Level X accepts few drafts of layers; a sectors rule that finds no values on any division of its figure is rejected
 * here rather than later, so some seeds need more than 200 attempts.
 */
const MAX_ATTEMPTS = 400;
/**
 * How long a blueprint holds on to the seed's novelty before it draws among all of them: up to level IX every novelty
 * was built within 72 attempts (1000 seeds per level, 2026-12-24), while some of level X can never be built.
 */
const SEED_NOVELTY_ATTEMPTS = 100;
/** Layouts of 4 to 6 places stay below this; 8 and 9 places do not. */
const MAX_VALUES_ON_SHARED_LINE = 64;
/** How often the ends of a spiral are drawn again before the blueprint is: many pairs cross on the shape. */
const END_ATTEMPTS = 10;
/** From level IV a count layer is dice or a fill order, half and half. */
const DICE_CHANCE = 0.5;
/** The carrier whose strokes wind from the outer end. */
const SPIRAL = 'spiral';
/** The carrier of the first filled piece of a sector fill. */
const SECTOR_START = 'sectorStart';
const SOLID = 'solid';
const THICKEST = STROKE_WIDTHS[STROKE_WIDTHS.length - 1] ?? BASE_STROKE_WIDTH;
const PLAIN_SHAPE = BASE_SHAPES[0] ?? 'circle';
const MOST_CORNERS = CORNER_SHAPES[CORNER_SHAPES.length - 1] ?? PLAIN_SHAPE;
/** Random count places, when noise is drawn and a count layer allows them. */
const COUNT_PLACES_CHANCE = 0.5;

export function directionOf(rule: Rule): Direction {
  return rule.id.scope === 'matrix' ? 'both' : rule.id.scope;
}

function layerOf(candidate: Candidate): LayerBlueprint {
  const { rule } = candidate;
  return {
    rule: rule.key,
    family: rule.id.family,
    carrier: candidate.carrier.name,
    layout: candidate.layout,
    withEmpty: candidate.withEmpty,
    direction: directionOf(rule),
    level: rule.level,
    type: rule.type,
    difficulty: rule.difficulty,
    placement: null,
    rays: null,
    rotatingRays: false,
    dots: false,
    baseGrade: BASE_GRADE,
    end: candidate.carrier.name === SPIRAL ? 'inner' : null,
    maxStrokes: null,
    sectorFill: null,
  };
}

/**
 * Dots or shapes per count layer, decided once by the worst case (src/legibility.ts, countAsDots): a count element
 * that could fall below the minimum radius in any field or option is a dot everywhere, never mixed.
 */
function withCountDots(attempt: Attempt, room: LayerRoom): readonly LayerBlueprint[] {
  return room.layers.map((layer, index) => (layer.carrier === 'count' && !isRayLayer(layer) && countAsDots(smallestRadiusOf(attempt, room, index)) ? { ...layer, dots: true } : layer));
}

function withEnd(layer: LayerBlueprint, end: SpiralEnd | undefined): LayerBlueprint {
  return end === undefined ? layer : { ...layer, end };
}

/**
 * Dice up to level III; from IV dice or one of the fill orders, half and half, once per layer. An inner count has no
 * dice: its 2×2 grid has no middle place for the odd counts.
 */
function withPlacement(attempt: Attempt, layer: LayerBlueprint, pinned: CountPlacement | RayFillOrder | undefined): LayerBlueprint {
  const { random, level } = attempt;
  if (isRayLayer(layer)) return { ...layer, placement: rayOrder(random, pinned) };
  if (layer.carrier !== 'count') return layer;
  if (isRayFillOrder(pinned)) throw new DrawError(`--fill-order ${pinned}: a ray fill order needs a layer on rays`);
  const fillOnly = layer.layout === INNER_COUNT_LAYOUT;
  if (fillOnly && pinned === DICE_PLACEMENT) throw new DrawError('--fill-order dice: a count in the 2×2 grid takes a fill order, dice need the 3×3 grid');
  const placement = pinned ?? (!fillOnly && (level < FILL_ORDER_FROM_LEVEL || random.chance(DICE_CHANCE)) ? DICE_PLACEMENT : random.pick(FILL_ORDERS));
  return { ...layer, placement };
}

/** Rays fill from any start ray either way, the same in every field and option. */
function rayOrder(random: Random, pinned: CountPlacement | RayFillOrder | undefined): RayFillOrder {
  if (pinned === undefined) return random.pick(RAY_FILL_ORDERS);
  if (!isRayFillOrder(pinned)) throw new DrawError(`--fill-order ${pinned}: rays take a ray fill order, e.g. rays0Clockwise`);
  return pinned;
}

/**
 * The styles of the level's pool the whole puzzle may take, when no layer carries the line style: only those the
 * smallest element of any field or option has room for (worst case, as for dots); counted lines stay solid.
 */
function fittingLineStyles(attempt: Attempt, room: LayerRoom): readonly string[] {
  const { layers } = room;
  if (layers.some((layer) => layer.carrier === 'lineStyle')) return [SOLID];
  if (layers.some((layer) => carrierNamed(layer.carrier)?.counted)) return [COUNTED_LINE_STYLE];
  // Rays are strokes, always solid.
  if (layers.every(isRayLayer)) return [SOLID];
  const drawn = layers.flatMap((layer, index) => (layer.dots || isRayLayer(layer) ? [] : [smallestRadiusOf(attempt, room, index)]));
  const widest = layers.some((layer) => layer.carrier === 'strokeWidth') ? THICKEST : BASE_STROKE_WIDTH;
  return lineStylesThatFit(attempt.draw.lineStyles, Math.min(...drawn), widest);
}

/**
 * The largest minimum radius the figure of `layer` may need (src/legibility.ts, minimumRadius): the worst shape its
 * layers can draw, with the most corners, filled sectors, the thick stroke and the widest style of a line style rule.
 * The constant line style is chosen later, from the styles that fit (fittingLineStyles).
 */
function figureMinimum(attempt: Attempt, room: LayerRoom, layer: number): number {
  const carriers = figureMates(room, layer).map((mate) => mate.carrier);
  const styles = carriers.includes('lineStyle') ? attempt.draw.lineStyles : [SOLID];
  const worst = (lineStyle: string): number =>
    minimumRadius({
      type: carriers.includes('corners') ? MOST_CORNERS : PLAIN_SHAPE,
      lineStyle,
      strokeWidth: carriers.includes('strokeWidth') ? THICKEST : BASE_STROKE_WIDTH,
      sectors: figureMates(room, layer).some(dividesFigure) ? 1 : 0,
    });
  return Math.max(...styles.map(worst));
}

/** The grade a layer's figure starts at; dots and spirals size themselves. Null when no grade has room. */
function baseGradeOf(attempt: Attempt, room: LayerRoom, layer: number): number | null {
  const { dots, carrier, layout } = room.layers[layer] ?? { dots: false, carrier: '', layout: null };
  if (dots || carrier === SPIRAL || isRayLayer({ carrier, layout })) return BASE_GRADE;
  return attempt.geometry.baseGrade(room, layer, () => legibleBaseGrade(room, layer, figureMinimum(attempt, room, layer)));
}

function smallestRadiusOf(attempt: Attempt, room: LayerRoom, layer: number): number {
  return attempt.geometry.smallestRadius(room, layer, () => smallestRadius(room, layer));
}

/**
 * Grades by room (src/legibility.ts): every figure starts at a grade whose smallest element reaches the minimum radius
 * of its worst shape; undefined when some layout has no such grade, so the blueprint is drawn again.
 */
function withBaseGrades(attempt: Attempt, room: LayerRoom): readonly LayerBlueprint[] | undefined {
  const grades = room.layers.map((_layer, index) => baseGradeOf(attempt, room, index));
  if (grades.includes(null)) return undefined;
  return room.layers.map((layer, index) => ({ ...layer, baseGrade: grades[index] ?? BASE_GRADE }));
}

/** A fixed stream for the trial draw, so checking whether values exist leaves the blueprint's own draws as they were. */
const TRIAL_SEED = 0;

/**
 * Strokes by room: a spiral layer shows no more strokes than its radius leaves a hole for; undefined when its rule
 * finds no values within that many strokes, so the blueprint is drawn again, as for a grade without room.
 */
function withSpiralStrokes(attempt: Attempt, room: LayerRoom): readonly LayerBlueprint[] | undefined {
  const layers = room.layers.map((layer, index) => (layer.carrier === SPIRAL ? { ...layer, maxStrokes: spiralStrokesAt(room, index) } : layer));
  const ruleOf = (layer: LayerBlueprint): EndRule | undefined => {
    const kind = kindOfLayer(attempt.draw.lineStyles, layer);
    const rule = findRule(kind, layer.rule, carrierNamed(layer.carrier)?.attribute ?? null);
    return rule === undefined ? undefined : { kind, rule };
  };
  const fits = layers.every((layer, index) => {
    if (layer.maxStrokes === null || isSecondEnd(layers, index)) return true;
    const first = ruleOf(layer);
    const next = layers[index + 1];
    if (first === undefined) return false;
    if (next === undefined || !isSecondEnd(layers, index + 1)) return drawLayerValues(randomFrom(TRIAL_SEED), first.kind, first.rule) !== undefined;
    const second = ruleOf(next);
    return second !== undefined && drawEndValues(randomFrom(TRIAL_SEED), first, second) !== undefined;
  });
  return fits ? layers : undefined;
}

/** A sectors or start-piece layer: it divides its figure into k pieces. */
export function dividesFigure(layer: Pick<LayerBlueprint, 'carrier'>): boolean {
  return carrierNamed(layer.carrier)?.writes === SECTOR_FILL;
}

/** The parameters of a progression that step per field: one step, or the steps across and down. */
const STEP_PARAMS: readonly string[] = ['step', 'across', 'down'];

/** A start-piece rule steps at most half the pieces: past that, the other way round is shorter. */
function stepFits(layer: Pick<LayerBlueprint, 'carrier' | 'rule'>, pieces: number): boolean {
  if (layer.carrier !== SECTOR_START) return true;
  const { params } = parseRuleId(layer.rule);
  return STEP_PARAMS.every((name) => {
    const step = params[name];
    return typeof step !== 'number' || Math.abs(step) <= Math.floor(pieces / 2);
  });
}

/**
 * Whether a layer's rule finds values on k pieces, by a trial draw, and whether they are enough for the options: a single
 * layer gives every option a wrong value of its own (docs/options.md), so halves with their 3 values cannot.
 */
function fitsPieces(attempt: Attempt, room: LayerRoom, layer: LayerBlueprint, pieces: number): boolean {
  const divided = { ...layer, sectorFill: { pieces, throughCorners: false, direction: 'clockwise' as const } };
  const kind = kindOfLayer(attempt.draw.lineStyles, divided);
  if (room.layers.length === 1 && domainOf(kind).length <= MAX_WRONG_VALUES) return false;
  if (!stepFits(layer, pieces)) return false;
  const rule = findRule(kind, layer.rule, carrierNamed(layer.carrier)?.attribute ?? null);
  return rule !== undefined && drawLayerValues(randomFrom(TRIAL_SEED), kind, rule) !== undefined;
}

/** The shape of a layer's figure if it stays the same in every field: no shape rule in the figure, no type noise on it. */
function constantShape(room: LayerRoom, layer: number, shapes: { readonly shape: string; readonly outerShape: string | null }): string | null {
  const outer = regionOfLayer(room, layer) === 'outer';
  if (figureMates(room, layer).some((mate) => carrierNamed(mate.carrier)?.writes === SHAPE)) return null;
  // Type noise leaves the outer figure alone (scene.ts, applyNoise).
  if (outer) return shapes.outerShape;
  return room.noise === 'type' ? null : shapes.shape;
}

/** Clockwise below level IV, either way half and half from IV. */
function drawDirection({ random, level }: Attempt): SectorDirection {
  return level >= EITHER_DIRECTION_FROM_LEVEL && random.chance(COUNTERCLOCKWISE_CHANCE) ? 'counterclockwise' : 'clockwise';
}

/** The constant count of a start-piece layer: 1 to k − 1, since an empty or a full figure hides where the fill starts. */
function drawFilled(random: Random, pieces: number): number {
  return 1 + random.int(pieces - 1);
}

interface Divided {
  readonly layers: readonly LayerBlueprint[];
  readonly shape: string | null;
  readonly outerShape: string | null;
}

/**
 * The division k of every sectors layer and the shapes it depends on: below level IV a constant polygon is divided
 * through its corners, any other shape by symmetry; from IV any k. Only k on which the rule finds values;
 * undefined when no shape leaves every sectors layer such a k, so the blueprint is drawn again.
 */
function withSectorDivision(attempt: Attempt, room: LayerRoom, pins: Pins | undefined): Divided | undefined {
  const pinned = pins?.sectorPieces;
  const sectored = room.layers.flatMap((layer, index) => (dividesFigure(layer) ? [index] : []));
  if (sectored.length === 0) return { layers: room.layers, shape: null, outerShape: null };
  const { random, level } = attempt;
  const baseShapes = baseShapesOf(room);
  if (pinned !== undefined && !divisionPossible(level, pinned, baseShapes)) {
    throw new DrawError(`--sector-pieces ${pinned}: level ${level} divides into ${divisionsFor(level, null).join(', ')} pieces or through the corners of a polygon`);
  }
  const fitting = new Map(sectored.map((index) => {
    const layer = room.layers[index];
    return [index, ALL_SECTOR_PIECES.filter((pieces) => layer !== undefined && (pinned === undefined || pieces === pinned) && fitsPieces(attempt, room, layer, pieces))];
  }));
  const outerShapes = room.arrangement === 'nesting' ? OUTER_SHAPES : [null];
  const choices = baseShapes.flatMap((shape) => outerShapes.map((outerShape) => {
    const shapes = { shape, outerShape };
    const perLayer = sectored.map((index) => {
      const constant = constantShape(room, index, shapes);
      const most = maxSectorPieces(constant);
      return { index, constant, pieces: divisionsFor(level, constant).filter((pieces) => pieces <= most && fitting.get(index)?.includes(pieces)) };
    });
    return { shapes, perLayer };
  })).filter(({ perLayer }) => perLayer.every(({ pieces }) => pieces.length > 0));
  if (choices.length === 0) return undefined;
  const { shapes, perLayer } = random.pick(choices);
  const layers = [...room.layers];
  for (const { index, constant, pieces } of perLayer) {
    const layer = layers[index];
    const drawnPieces = random.pick(pieces);
    const filled = layer?.carrier === SECTOR_START ? { filled: drawFilled(random, drawnPieces) } : {};
    const direction = pins?.sectorDirection ?? drawDirection(attempt);
    if (layer !== undefined) layers[index] = { ...layer, sectorFill: { pieces: drawnPieces, throughCorners: runsThroughCorners(drawnPieces, constant), direction, ...filled } };
  }
  return { layers, ...shapes };
}

/**
 * The directions the regions of separate layers may run in: those in which every layer keeping its shape has a
 * grade that reaches the minimum radius, since a band offers more room along its long side (scene.ts, placesIn). Count
 * turns into dots and a spiral sizes itself, so neither limits the direction.
 */
function fittingRegions(attempt: Attempt, room: LayerRoom): readonly RegionDirection[] {
  const limits = (layer: LayerBlueprint): boolean => layer.carrier !== 'count' && !isRayLayer(layer);
  return REGION_DIRECTIONS.filter((regions) => room.layers.every((layer, index) => !limits(layer) || baseGradeOf(attempt, { ...room, regions }, index) !== null));
}

/** Null without separate layers; undefined when no direction, or not the pinned one, has room for the layers. */
function drawRegions(attempt: Attempt, room: LayerRoom, pinned: RegionDirection | undefined): RegionDirection | null | undefined {
  if (room.arrangement !== 'separate') return null;
  const fitting = fittingRegions(attempt, room);
  if (pinned !== undefined) return fitting.includes(pinned) ? pinned : undefined;
  return fitting.length === 0 ? undefined : attempt.random.pick(fitting);
}

/**
 * A dot carries only its count: it shares its figure with no other feature, and noise must show on another figure,
 * since a dot shows neither type, size, fill nor rotation. Random count places are the exception: they arrange the
 * dots, not change them.
 */
function dotsCarryOnlyCount(arrangement: Arrangement, layers: readonly LayerBlueprint[], noise: string | null): boolean {
  if (!layers.some((layer) => layer.dots)) return true;
  if (arrangement === 'bundle') return false;
  if (noise === COUNT_PLACES_NOISE) return true;
  return noise === null || layers.some((layer) => !layer.dots && !isRayLayer(layer));
}

/**
 * A spiral is as large as its region whatever its strokes, so a size rule cannot share its figure; and the hole of an
 * outer spiral leaves its 2×2 places too small for an inner count, under 7 px even at the largest grade.
 */
function spiralKeepsFullSize(arrangement: Arrangement, layers: readonly LayerBlueprint[]): boolean {
  const carriers = layers.map((layer) => layer.carrier);
  const slots = figureSlots(arrangement, layers);
  const inside = carriers.filter((_carrier, index) => slots[index] !== 0);
  if (arrangement === 'nesting') return !(carriers[0] === SPIRAL && inside.includes('count'));
  return arrangement !== 'bundle' || !(carriers.includes(SPIRAL) && carriers.includes('size'));
}

/** The rule groups a level can draw as its novelty, and the structures it names. */
export function noveltiesAt(level: Level, drawable: (group: string) => boolean): readonly Novelty[] {
  return [
    ...newGroups(level).filter(drawable).map((name): Novelty => ({ kind: 'rule', name })),
    ...STRUCTURES.filter((structure) => structure.level === level).map((structure): Novelty => ({ kind: 'structure', name: structure.name })),
  ];
}

interface Attempt {
  readonly random: Random;
  readonly level: Level;
  readonly draw: LevelDraw;
  readonly poolOf: (group: string) => readonly Candidate[];
  readonly avoid: Avoid;
  readonly geometry: GeometryMemo;
}

/**
 * The outer figure of a nesting is single, in the middle, white and at the largest grade, so the inner figure has room
 * and shows on it: no rule may place, fill or resize it. Type and corners would draw teardrop, lens or triangle, which
 * leave no room inside (src/legibility.ts, outerShapeAllowed). Rotation would need a directional shape, and none
 * leaves room inside.
 */
const OUTER_FIXED: readonly string[] = ['count', 'position', 'fill', 'size', 'type', 'corners', ROTATION, RAY_START];

/** Overlaid layers draw bare outlines, so symbols, which tell their values by fill, are never overlaid. */
const OVERLAID_CARRIERS: readonly string[] = ['places', 'sides'];

/**
 * A bundle with a ray rotation holds it and a count alone, which then counts rays (withRays): rays have no shape for
 * another feature to vary. Inside a nesting they would be too short to count.
 */
function rayRotationFits(arrangement: Arrangement, together: readonly Candidate[]): boolean {
  const names = together.map((candidate) => candidate.carrier.name);
  if (!names.includes(RAY_START)) return true;
  if (arrangement === 'nesting') return false;
  return arrangement !== 'bundle' || names.every((name, index) => (name === RAY_START || name === 'count') && names.indexOf(name) === index);
}

/** Whether a candidate fits next to the layers already chosen, given how the layers are arranged. */
function fitsArrangement(arrangement: Arrangement, chosen: readonly Candidate[], candidate: Candidate): boolean {
  const { carrier } = candidate;
  const inner = arrangement === 'nesting' && chosen.length === 1;
  if (!rayRotationFits(arrangement, [...chosen, candidate])) return false;
  // The inner figure counts on its 2×2 grid, every other figure on the 3×3 grid.
  if (carrier.name === 'count' && (candidate.layout === INNER_COUNT_LAYOUT) !== inner) return false;
  if (arrangement === 'nesting' && chosen.length === 0 && OUTER_FIXED.includes(carrier.name)) return false;
  // Ring places inside the inner box are at most 7.3 px, below the minimum radius.
  if (inner && carrier.name === 'position') return false;
  if (arrangement === 'bundle' || arrangement === 'nesting') {
    if (!carrier.shapeFeature || chosen.some((other) => other.carrier.writes === carrier.writes)) return false;
    if (arrangement === 'bundle' && chosen.some((other) => clashesWithRotation(other.carrier, carrier) || hidesFilling(other.carrier, carrier))) return false;
    // The outer figure of a nesting is chosen first and shares with no one.
    const sharing = arrangement === 'bundle' ? chosen : chosen.slice(1);
    return !lineStyleSpoilsCount([...sharing.map((other) => other.carrier), carrier]);
  }
  if (arrangement === 'overlay') return OVERLAID_CARRIERS.includes(carrier.name) && chosen.every((other) => other.layout === candidate.layout);
  return carrier.shapeFeature ? chosen.every((other) => other.carrier.name !== carrier.name) : true;
}

/** Layers of level III run in the same direction; the novelty "different directions" runs in different ones. */
function fitsDirection(draw: LevelDraw, novelty: Novelty | null, chosen: readonly Candidate[], candidate: Candidate): boolean {
  const first = chosen[0];
  if (first === undefined) return true;
  if (draw.sameDirection) return first.rule.id.scope === candidate.rule.id.scope;
  if (novelty?.name === 'differentDirections') return chosen.every((other) => other.rule.id.scope !== candidate.rule.id.scope);
  return true;
}

function drawLayer(attempt: Attempt, group: string, arrangement: Arrangement, novelty: Novelty | null, chosen: readonly Candidate[]): Candidate | undefined {
  const { random, avoid, draw } = attempt;
  const fits = attempt.poolOf(group).filter(
    (candidate) =>
      !avoid.types?.has(candidate.rule.type) &&
      fitsArrangement(arrangement, chosen, candidate) &&
      // A stroke figure is drawn only to show the new set operation, on its own level (research §3).
      (!isStrokeFigure(candidate.carrier.name, candidate.layout) || (chosen.length === 0 && novelty?.name === group && candidate.rule.level === attempt.level)) &&
      fitsDirection(draw, novelty, chosen, candidate),
  );
  if (fits.length === 0) return undefined;
  // Family first, then carrier, then the rule itself: a family with many variants does not crowd out the others.
  const family = random.pick([...new Set(fits.map((candidate) => candidate.rule.id.family))]);
  const ofFamily = fits.filter((candidate) => candidate.rule.id.family === family);
  const carrier = random.pick([...new Set(ofFamily.map((candidate) => candidate.carrier.name))]);
  return pickVariant(random, ofFamily.filter((candidate) => candidate.carrier.name === carrier));
}

function pickArrangement(attempt: Attempt, novelty: Novelty | null): Arrangement {
  const forced = novelty?.kind === 'structure' ? FORCED_ARRANGEMENT[novelty.name] : undefined;
  if (forced !== undefined) return forced;
  if (attempt.draw.layers === 1) return 'single';
  const unlocked = (Object.keys(ARRANGEMENT_LEVELS) as UnlockedArrangement[]).filter((name) => ARRANGEMENT_LEVELS[name] <= attempt.level);
  return attempt.random.pick(unlocked);
}

function layerCount(attempt: Attempt, arrangement: Arrangement): number {
  const { random, level, draw } = attempt;
  if (arrangement === 'bundle' && level >= THREE_FEATURE_BUNDLE_FROM_LEVEL && draw.layers < MAX_LAYERS) return random.pick([draw.layers, MAX_LAYERS]);
  return draw.layers;
}

function hasCandidate(attempt: Attempt, group: string): boolean {
  return attempt.poolOf(group).some((candidate) => !attempt.avoid.types?.has(candidate.rule.type));
}

/** The groups below this level that a layer without the novelty draws from, as far as any rule is left in them. */
function earlierGroupsOf(attempt: Attempt): readonly string[] {
  return earlierGroups(attempt.level).filter((group) => hasCandidate(attempt, group));
}

function drawLayers(attempt: Attempt, novelty: Novelty | null, arrangement: Arrangement, count: number): readonly Candidate[] | undefined {
  const { random } = attempt;
  if (arrangement === 'strokeOverlay') return drawOverlayLayers(random, attempt.avoid.types);
  const chosen: Candidate[] = [];
  if (novelty?.kind === 'rule') {
    const first = drawLayer(attempt, novelty.name, arrangement, novelty, chosen);
    if (first === undefined) return undefined;
    // A stroke figure takes the whole field, so no layer joins it.
    if (isStrokeFigure(first.carrier.name, first.layout)) return [first];
    chosen.push(first);
  }
  const earlier = earlierGroupsOf(attempt);
  if (chosen.length < count && earlier.length === 0) return undefined;
  while (chosen.length < count) {
    const group = random.pick(earlier);
    const next = drawLayer(attempt, group, arrangement, novelty, chosen);
    if (next === undefined) return undefined;
    chosen.push(next);
  }
  return chosen;
}

function drawQuestion(attempt: Attempt, rules: readonly Rule[], pinned: boolean, hidden: Position | null | undefined): Position | undefined {
  const { random, level, avoid } = attempt;
  const allowed = questionPositions(rules, level).filter((position) => hidden === undefined || hidden === null || !samePosition(position, hidden));
  const weighted = allowed.filter((position) => fieldWeight(level, fieldClass(position)) > 0);
  const pool = weighted.length > 0 || !pinned ? weighted : allowed;
  const fresh = pool.filter((position) => avoid.question === undefined || !samePosition(position, avoid.question));
  const candidates = fresh.length > 0 ? fresh : pool;
  if (candidates.length === 0) return undefined;
  return random.pickWeighted(candidates, (position) => (pinned && weighted.length === 0 ? 1 : fieldWeight(level, fieldClass(position))));
}

function drawNoise(attempt: Attempt, arrangement: Arrangement, candidates: readonly Candidate[], lineStyles: readonly string[]): string | null {
  const used = new Set(candidates.map((candidate) => candidate.carrier.name));
  const rotates = candidates.some(({ rule }) => rule.id.family === 'symmetryStep' || (typeof rule.id.params['post'] === 'string' && rule.id.params['post'] !== 'complement'));
  const shapeChanges = candidates.some(({ carrier }) => carrier.writes === SHAPE);
  const divided = candidates.some(({ carrier }) => carrier.writes === SECTOR_FILL);
  // An inner count keeps grades 3–4: at the lower grades its 2×2 places fall below 7 px.
  const innerCount = candidates.some(({ carrier, layout }) => carrier.name === 'count' && layout === INNER_COUNT_LAYOUT);
  // A spiral is always as large as its region (counted from the outer end), so size noise would not show on it.
  const spiral = used.has(SPIRAL);
  // Overlaid layers are told apart by shape and size: noise on either would give every layer the same.
  const overlaid = arrangement === 'overlay';
  const kinds = NOISE_KINDS.filter(
    (kind) =>
      (kind.carrier === null || !used.has(kind.carrier)) &&
      (kind.needs === null || used.has(kind.needs)) &&
      !(kind.rotation && (rotates || shapeChanges || divided)) &&
      !(kind.name === 'type' && (used.has(ROTATION) || shapeChanges || overlaid)) &&
      !(kind.name === 'size' && (innerCount || spiral || overlaid)) &&
      !(kind.name === LINE_STYLE_NOISE && lineStyles.length < MIN_NOISE_LINE_STYLES) &&
      // Random ray places would hide where the rays start.
      !(kind.name === COUNT_PLACES_NOISE && arrangement === 'bundle' && used.has(RAY_START)),
  );
  // Rays show no shape, size or line style: beside nothing else only their places can be random.
  const shapeless = candidates.every(({ carrier, layout }) => isRayLayer({ carrier: carrier.name, layout }));
  const shown = shapeless ? kinds.filter((kind) => kind.name === COUNT_PLACES_NOISE) : kinds;
  if (shown.length === 0) return null;
  // Random count places would be one kind among many; they are drawn about half the time a count layer allows them.
  const countPlaces = shown.find((kind) => kind.name === COUNT_PLACES_NOISE);
  if (countPlaces !== undefined && attempt.random.chance(COUNT_PLACES_CHANCE)) return countPlaces.name;
  const others = shown.filter((kind) => kind !== countPlaces);
  return attempt.random.pick(others.length > 0 ? others : shown).name;
}

function build(attempt: Attempt, { seed, pins }: Origin, wanted: Novelty | null): Blueprint | undefined {
  const { random, level, draw } = attempt;
  const pinned = pins !== undefined && pins.layers.length > 0;
  const novelty = pinned ? null : wanted;
  const pinnedStrokes = pinned && pins.layers.some(({ candidate }) => isStrokeFigure(candidate.carrier.name, candidate.layout));
  // Pinned strokes and a pinned number and rotation of rays fill their figure, so no layer is added to them.
  const pinnedCount = pinned ? Math.max(pins.layers.length, pinnedStrokes || isPinnedRayPair(pins) ? 0 : draw.layers) : 0;
  const arrangement = pinned ? pinnedArrangement(pins, pinnedCount) : pickArrangement(attempt, novelty);
  const count = pinned ? pinnedCount : layerCount(attempt, arrangement);
  const fixed = pinned ? pins.layers.map((layer) => layer.candidate) : [];
  const chosen = pinned ? drawRemaining(attempt, fixed, arrangement, count) : drawLayers(attempt, novelty, arrangement, count);
  if (chosen === undefined) return undefined;
  const drawn = withRays(attempt, arrangement, chosen, fixed.length);
  const alone = drawn.length === 1 && isStrokeFigure(drawn[0]!.carrier.name, drawn[0]!.layout);
  const plain: LayerDraw = { novelty, arrangement: alone ? 'single' : arrangement, candidates: drawn, ends: drawn.map((_candidate, index) => pins?.layers[index]?.end) };
  const spiral = pinned ? undefined : drawn.find((candidate) => candidate.carrier.name === SPIRAL);
  const accepted = complete(attempt, { seed, pins }, plain);
  if (accepted === undefined || spiral === undefined) return accepted;
  // The ends are drawn only for layers already accepted, so no kind of end makes a spiral more frequent; the kind is
  // drawn once, and ends that find no room are drawn again, so the kinds stay equally frequent.
  const kind = random.pick(endKindsAt(level));
  for (let tries = 0; tries < END_ATTEMPTS; tries++) {
    const ended = drawSpiralEnds(attempt, plain, kind);
    const blueprint = ended === undefined ? undefined : complete(attempt, { seed, pins }, { ...plain, ...ended });
    if (blueprint !== undefined) return blueprint;
  }
  return undefined;
}

/** The room of layers that have no look yet: enough to tell whether rays fit their regions. */
function bareRoom(arrangement: Arrangement, candidates: readonly Candidate[]): Room {
  const layers = candidates.map(({ carrier, layout }) => ({ carrier: carrier.name, layout }));
  return { arrangement, layers, noise: null, division: null, regions: null, spiralGap: spiralGap([COUNTED_LINE_STYLE]) };
}

/**
 * What a drawn count layer counts: one of the shapes its figure may take, or rays, each as likely. Rays where the layer
 * has its figure to itself and its region leaves them long enough; pinned layers count what their pin says.
 */
function withRays(attempt: Attempt, arrangement: Arrangement, candidates: readonly Candidate[], pinned: number): readonly Candidate[] {
  if (arrangement === 'bundle' && candidates.some((candidate) => candidate.carrier.name === RAY_START)) {
    return candidates.map((candidate) => (candidate.carrier.name === 'count' ? { ...candidate, layout: RAY_LAYOUT } : candidate));
  }
  if (arrangement !== 'single' && arrangement !== 'separate') return candidates;
  const shapes = baseShapesOf({ layers: bareRoom(arrangement, candidates).layers, noise: null }).length;
  return candidates.map((candidate, index) => {
    if (index < pinned || candidate.carrier.name !== 'count' || candidate.layout !== COUNT_LAYOUT) return candidate;
    const onRays = { ...candidate, layout: RAY_LAYOUT };
    const fits = raysFit(bareRoom(arrangement, candidates.map((other) => (other === candidate ? onRays : other))), index);
    return fits && attempt.random.int(shapes + 1) === 0 ? onRays : candidate;
  });
}

/** A figure that rotates its rays fills them one way; without a number rule it shows the same number everywhere. */
function withRayRotation(attempt: Attempt, arrangement: Arrangement, layers: readonly LayerBlueprint[]): readonly LayerBlueprint[] {
  const slots = figureSlots(arrangement, layers);
  const mateOf = (index: number, carrier: string) => layers.find((layer, other) => slots[other] === slots[index] && layer.carrier === carrier);
  return layers.map((layer, index) => {
    if (layer.carrier === RAY_START) return mateOf(index, 'count') === undefined ? { ...layer, rays: 1 + attempt.random.int(RAY_COUNT - 1) } : layer;
    const rotation = mateOf(index, RAY_START);
    return layer.carrier === 'count' && rotation !== undefined ? { ...layer, placement: rotation.placement, rotatingRays: true } : layer;
  });
}

/**
 * Whether every figure of rays has room for them. A pinned one without it ends the draw at once, naming the pin; a
 * drawn one makes the blueprint be drawn again.
 */
function raysHaveRoom(room: LayerRoom, pins: Pins | undefined): boolean {
  const short = room.layers.find((layer, index) => isRayLayer(layer) && !raysFit(room, index));
  if (short === undefined) return true;
  const pinned = pins?.layers.some(({ candidate }) => candidate.layout === RAY_LAYOUT && candidate.rule.key === short.rule) ?? false;
  if (pinned) throw new DrawError(`--layer "${short.rule}@${short.carrier}:${RAY_LAYOUT}": ${room.layers.length} layers leave the rays too short to count`);
  return false;
}

/** What the caller asked for, beyond the level. */
interface Origin {
  readonly seed: number;
  readonly pins: Pins | undefined;
}

/** The layers of a blueprint before anything that depends on their rules is drawn. */
interface LayerDraw extends EndDraw {
  readonly novelty: Novelty | null;
  readonly arrangement: Arrangement;
}

function drawSpiralEnds(attempt: Attempt, { novelty, candidates }: LayerDraw, kind: EndKind): EndDraw | undefined {
  const { random, level, draw, avoid, poolOf } = attempt;
  const others = candidates.filter((candidate) => candidate.carrier.name !== SPIRAL);
  const open = (pool: readonly Candidate[]): readonly Candidate[] =>
    pool.filter((candidate) => candidate.carrier.name === SPIRAL && !avoid.types?.has(candidate.rule.type) && fitsDirection(draw, novelty, others, candidate));
  const isNovelty = novelty?.kind === 'rule' && candidates[0]?.carrier.name === SPIRAL;
  const request = { level, drawn: candidates, pool: open(candidatesAt(level, draw.lineStyles)), noveltyPool: isNovelty ? open(poolOf(novelty.name)) : null };
  return drawEnds(random, request, kind);
}

/** Everything that follows from the layers: the "?", the hidden field, noise, the look and the room of every figure. */
function complete(attempt: Attempt, { seed, pins }: Origin, { novelty, arrangement, candidates: drawn, ends }: LayerDraw): Blueprint | undefined {
  const { random, level, draw } = attempt;
  const pinned = pins !== undefined && pins.layers.length > 0;
  const rules = drawn.map((candidate) => candidate.rule);
  const question = pins?.question ?? drawQuestion(attempt, rules, pinned, pins?.hidden);
  if (question === undefined) return undefined;
  // A field of a stroke overlay already shows less than its layers hold, so none is hidden.
  const hidden = pins?.hidden !== undefined ? pins.hidden : arrangement === 'strokeOverlay' ? null : drawHidden(attempt, rules, question);
  if (pins?.hidden === undefined && hidden !== null && sharesLine(hidden, question) && drawn.some((candidate) => isCostly(attempt, candidate))) return undefined;
  const filled = drawn.map(layerOf).map((layer, index) => withEnd(layer, ends[index])).map((layer) => withPlacement(attempt, layer, pins?.fillOrder));
  const placed = withRayRotation(attempt, arrangement, filled);
  if (isRayFillOrder(pins?.fillOrder) && !placed.some(isRayLayer)) throw new DrawError(`--fill-order ${pins.fillOrder}: a ray fill order needs a layer on rays`);
  const division = placed.some((layer) => layer.carrier === 'sides') ? drawDivision(attempt, arrangement, pins) : null;
  if (division === undefined) return undefined;
  // The direction of the regions sets the room of every layer, so it comes before dots, grades and line styles.
  // A spiral is counted, so its line stays solid unless a rule on its figure varies it, or it is pinned.
  const ruledStyles = spiralStylesOfRule(attempt.draw.lineStyles, { arrangement, layers: placed });
  if (ruledStyles !== null && ruledStyles.length < (carrierNamed('lineStyle')?.minLineStyles ?? 0)) return undefined;
  const spiralGapOfPuzzle = spiralGap(ruledStyles ?? [pins?.lineStyle ?? COUNTED_LINE_STYLE]);
  const regions = drawRegions(attempt, { arrangement, layers: placed, noise: null, division, regions: null, spiralGap: spiralGapOfPuzzle }, pins?.regions);
  if (regions === undefined) return undefined;
  // Line style noise leaves sizes as they are, so the styles that fit without noise are the ones it may draw.
  const quiet = { arrangement, layers: placed, noise: null, division, regions, spiralGap: spiralGapOfPuzzle };
  if (!raysHaveRoom(quiet, pins)) return undefined;
  const noiseStyles = fittingLineStyles(attempt, { ...quiet, layers: withCountDots(attempt, quiet) });
  // Strokes are all of one look, so that nothing but the rule tells them apart.
  const strokes = drawn.some((candidate) => isStrokeFigure(candidate.carrier.name, candidate.layout));
  const noise = strokes ? null : drawNoiseIfAny(attempt, arrangement, drawn, hidden !== null, noiseStyles);
  const dotted = withCountDots(attempt, { ...quiet, noise });
  if (!dotsCarryOnlyCount(arrangement, dotted, noise) || !spiralKeepsFullSize(arrangement, dotted)) return undefined;
  const graded = withBaseGrades(attempt, { ...quiet, layers: dotted, noise });
  if (graded === undefined) return undefined;
  const stroked = withSpiralStrokes(attempt, { ...quiet, layers: graded, noise });
  if (stroked === undefined) return undefined;
  const divided = withSectorDivision(attempt, { ...quiet, layers: stroked, noise }, pins);
  if (divided === undefined) return undefined;
  const { layers, shape, outerShape } = divided;
  const fitting = noise === LINE_STYLE_NOISE ? noiseStyles : fittingLineStyles(attempt, { ...quiet, layers, noise });
  return {
    seed,
    level,
    novelty,
    arrangement,
    layers,
    question,
    fieldClass: fieldClass(question),
    hidden,
    noise,
    lineStyles: draw.lineStyles,
    lineStyle: strokes ? SOLID : (pins?.lineStyle ?? (noise === LINE_STYLE_NOISE ? SOLID : random.pick(fitting))),
    fittingLineStyles: fitting,
    spiralGap: spiralGapOfPuzzle,
    shape,
    outerShape,
    regions,
    division,
    placesShownBy: rules.some((rule) => needsVisiblePlaces(rule.id)) ? (pins?.separation ?? random.pick(PLACE_DISPLAYS)) : null,
  };
}

function drawRemaining(attempt: Attempt, fixed: readonly Candidate[], arrangement: Arrangement, count: number): readonly Candidate[] | undefined {
  const chosen = [...fixed];
  const earlier = earlierGroupsOf(attempt);
  if (chosen.length < count && earlier.length === 0) {
    throw new DrawError(`--layer: level ${attempt.level} draws ${count} layers, but no rule is left to add to the pinned ones`);
  }
  while (chosen.length < count) {
    const next = drawLayer(attempt, attempt.random.pick(earlier), arrangement, null, chosen);
    if (next === undefined) return undefined;
    chosen.push(next);
  }
  return chosen;
}

/** A count of rays and a ray rotation, pinned alone: the two rules of one figure. */
function isPinnedRayPair({ layers }: Pins): boolean {
  const carriers = layers.map(({ candidate }) => candidate.carrier.name).sort();
  return carriers.join() === ['count', RAY_START].join() && layers.every(({ candidate }) => candidate.layout === RAY_LAYOUT);
}

/** Pinned layers, and those added to reach the level's count, each get a figure of their own, but for a second end. */
function pinnedArrangement(pins: Pins, count: number): Arrangement {
  if (isPinnedRayPair(pins)) return 'bundle';
  // checkPins lets two stroke layers through only as a stroke overlay.
  if (pins.layers.length > 1 && pins.layers.every(({ candidate }) => isStrokeFigure(candidate.carrier.name, candidate.layout))) return 'strokeOverlay';
  const layers = pins.layers.map(({ candidate, end }) => ({ carrier: candidate.carrier.name, end: candidate.carrier.name === SPIRAL ? (end ?? 'inner') : null }));
  return figureCount('separate', layers) + count - layers.length > 1 ? 'separate' : 'single';
}

function sharesLine(a: Position, b: Position): boolean {
  return a.row === b.row || a.column === b.column;
}

/**
 * A layer with so many values that the solver needs seconds when the "?" and the hidden field share a line: it tries
 * every pair of values on that line against every rule. The draw avoids the combination to stay within the work budget.
 */
function isCostly(attempt: Attempt, candidate: Candidate): boolean {
  const kind = candidate.carrier.kindOf({ lineStyles: attempt.draw.lineStyles, layout: candidate.layout, withEmpty: candidate.withEmpty });
  return domainOf(kind).length > MAX_VALUES_ON_SHARED_LINE;
}

function drawHidden(attempt: Attempt, rules: readonly Rule[], question: Position): Position | null {
  const { random, draw } = attempt;
  if (draw.hidden === 'never' || (draw.hidden === 'maybe' && !random.chance(OPTIONAL_FEATURE_CHANCE))) return null;
  const positions = hiddenPositions(rules, question, draw.hiddenPlacement);
  return positions.length === 0 ? null : random.pick(positions);
}

function drawNoiseIfAny(attempt: Attempt, arrangement: Arrangement, candidates: readonly Candidate[], hasHidden: boolean, lineStyles: readonly string[]): string | null {
  const { draw, random } = attempt;
  if (!draw.noise || (draw.noiseExcludesHidden && hasHidden) || !random.chance(OPTIONAL_FEATURE_CHANCE)) return null;
  return drawNoise(attempt, arrangement, candidates, lineStyles);
}

/** Diagonal divisions cut the field corner to corner; in a band their 8 places reach at most 5.3 px. */
const DIAGONAL_DIVISIONS: readonly Division[] = ['diagonal', 'antiDiagonal'];
/** Side as sign has the whole field only as the single layer or overlaid on the others. */
const WHOLE_FIELD_ARRANGEMENTS: readonly Arrangement[] = ['single', 'overlay'];

/**
 * The division of side as sign; undefined when a pinned diagonal meets a band, so the blueprint is drawn again. Pinned
 * layers fix the arrangement, so there no draw can help.
 */
function drawDivision(attempt: Attempt, arrangement: Arrangement, pins: Pins | undefined): Division | undefined {
  const wholeField = WHOLE_FIELD_ARRANGEMENTS.includes(arrangement);
  const pinned = pins?.division;
  if (pinned !== undefined && !wholeField && DIAGONAL_DIVISIONS.includes(pinned)) {
    if (pins !== undefined && pins.layers.length > 0) throw new DrawError(`--division ${pinned}: a diagonal division needs the whole field, but side as sign shares it with other layers`);
    return undefined;
  }
  return pinned ?? attempt.random.pick(wholeField ? DIVISIONS : DIVISIONS.filter((division) => !DIAGONAL_DIVISIONS.includes(division)));
}

/** Draws a blueprint, or throws a DrawError saying why none could be built. */
export function drawBlueprint(request: DrawRequest, random: Random): Blueprint {
  const { level, seed, pins, avoid = {}, seedNoveltyAttempts = SEED_NOVELTY_ATTEMPTS } = request;
  if (pins !== undefined) checkPins(pins, level);
  const draw = levelDraw(level);
  const attempt: Attempt = { random, level, draw, poolOf: (group) => candidatesInGroup(level, draw.lineStyles, group), avoid, geometry: new GeometryMemo() };
  const novelties = noveltiesAt(level, (group) => hasCandidate(attempt, group));
  // Its own stream: a blueprint drawn again keeps this one, or those that fail less often would crowd out the others.
  const seeded = novelties.length === 0 ? null : randomFrom(noveltySeedOf(seed)).pick(novelties);
  for (let tries = 0; tries < MAX_ATTEMPTS; tries++) {
    const wanted = novelties.length === 0 ? null : tries < seedNoveltyAttempts ? seeded : random.pick(novelties);
    const blueprint = build(attempt, { seed, pins }, wanted);
    if (blueprint !== undefined) return blueprint;
  }
  throw new DrawError(`No blueprint for level ${level} after ${MAX_ATTEMPTS} attempts${pins === undefined ? '' : '; check the pins against each other'}`);
}
