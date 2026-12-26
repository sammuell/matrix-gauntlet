/**
 * Pins fix parts of a puzzle: `--layer "<rule id>@<carrier>"`, `--question`, `--hidden` and the look. A pin overrides the
 * draw, level gates included; it is checked against the rule specs and against the other pins, and an impossible pin
 * fails with a message that names it. The quality checks still run on the finished puzzle.
 */

import { findRule } from '../rules/index.ts';
import { isLevel, MAX_LEVEL, type Level } from '../level.ts';
import { lineStylesAt } from './levels.ts';
import { ALL_POSITIONS, samePosition, type Position } from '../matrix.ts';
import type { PinnedLayer, Pins } from './blueprint.ts';
import { isSpiralEnd } from '../model.ts';
import { SPIRAL_CARRIER } from './room.ts';
import { DrawError } from './drawError.ts';
import { carrierNamed, CARRIERS, layoutsOf, pinnableLayoutsOf } from './carriers.ts';
import { allowsQuestionAt } from './constraints.ts';
import { DIVISIONS, isLayoutName, type Division } from '../layouts.ts';
import { combines, isOverlayRule, isStrokeFigure, layoutTakes } from '../strokeFigures.ts';
import { isRayFillOrder, RAY_FILL_ORDERS, type RayFillOrder } from '../rayPlaces.ts';
import { EMPTY_VALUE } from '../rules/descriptionLength.ts';
import { isSectorDirection, PLACE_DISPLAYS, REGION_DIRECTIONS, SECTOR_DIRECTIONS, type PlaceDisplay, type RegionDirection, type SectorDirection } from '../scene.ts';
import { COUNT_PLACEMENTS, isCountPlacement, type CountPlacement } from '../countPlaces.ts';
import { SECTOR_PIECES } from '../legibility.ts';
import { definedOnly, mapDefined } from '../optional.ts';
import { MAX_LAYERS, STROKE_OVERLAY_LEVEL } from './structures.ts';

export interface RawPins {
  readonly layers: readonly string[];
  /** "row,column", counted from 0. */
  readonly question?: string;
  /** "row,column", or "none". */
  readonly hidden?: string;
  /** "dice", a fill order or a ray fill order, for every count layer. */
  readonly fillOrder?: string;
  /** The constant line style. */
  readonly lineStyle?: string;
  /** "topToBottom" or "leftToRight". */
  readonly regions?: string;
  /** "guideLines" or "faintDots". */
  readonly separation?: string;
  /** "horizontal", "vertical", "diagonal" or "antiDiagonal". */
  readonly division?: string;
  /** The division k of every sectors layer, "2" to "8". */
  readonly sectorPieces?: string;
  /** The way every sectors layer fills, "clockwise" or "counterclockwise". */
  readonly sectorDirection?: string;
}

/** Pins ignore the level, so a line style rule may use every style. */
const ALL_LINE_STYLES = lineStylesAt(MAX_LEVEL);

function fail(message: string): never {
  throw new DrawError(message);
}

function parsePosition(text: string, pin: string): Position {
  const [row, column] = text.split(',').map(Number);
  const found = ALL_POSITIONS.find((position) => position.row === row && position.column === column);
  return found ?? fail(`${pin}: expected "row,column" with both from 0 to 2, got "${text}"`);
}

/** Resolves "<rule id>@<carrier>[:<layout>|:empty|:<end>]" to a candidate and, on a spiral, its changing end. */
function resolveLayer(text: string): PinnedLayer {
  const pin = `--layer "${text}"`;
  const at = text.lastIndexOf('@');
  if (at < 0) fail(`${pin}: expected "<rule id>@<carrier>"`);
  const id = text.slice(0, at);
  const [carrierName = '', suffix] = text.slice(at + 1).split(':');
  const carrier = carrierNamed(carrierName) ?? fail(`${pin}: unknown carrier "${carrierName}"; carriers: ${CARRIERS.map((entry) => entry.name).join(', ')}`);
  const end = carrierName === SPIRAL_CARRIER && isSpiralEnd(suffix) ? suffix : undefined;
  const option = end === undefined ? suffix : undefined;
  const withEmpty = option === EMPTY_VALUE;
  if (withEmpty && !carrier.canBeEmpty) fail(`${pin}: carrier ${carrier.name} has no empty value`);
  const allowed = pinnableLayoutsOf(carrier);
  if (option !== undefined && !withEmpty && !(isLayoutName(option) && allowed.includes(option))) fail(`${pin}: unknown option "${option}" for carrier ${carrier.name}`);
  const layouts = isLayoutName(option) ? [option] : layoutsOf(carrier);
  for (const layout of layouts) {
    const kind = carrier.kindOf({ lineStyles: ALL_LINE_STYLES, layout, withEmpty });
    let rule;
    try {
      rule = findRule(kind, id, carrier.attribute);
    } catch (error) {
      fail(`${pin}: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (rule === undefined) continue;
    const overlaid = isStrokeFigure(carrier.name, layout) && isOverlayRule(rule.id);
    if (!overlaid && !carrier.families.includes(rule.id.family)) fail(`${pin}: carrier ${carrier.name} cannot carry ${rule.id.family}`);
    if (carrier.name === 'places' && !layoutTakes(layout, rule) && !isOverlayRule(rule.id)) fail(`${pin}: a stroke figure takes OR, AND, XOR or erasure without post-processing, or one layer of an overlay`);
    return { candidate: { carrier, layout, withEmpty, rule }, ...definedOnly({ end }) };
  }
  return fail(`${pin}: no rule ${id} on carrier ${carrier.name}`);
}

export function parsePins(raw: RawPins): Pins {
  if (raw.layers.length > MAX_LAYERS) fail(`At most ${MAX_LAYERS} --layer pins, got ${raw.layers.length}`);
  const question = raw.question === undefined ? undefined : parsePosition(raw.question, `--question "${raw.question}"`);
  const hidden = raw.hidden === undefined ? undefined : raw.hidden === 'none' ? null : parsePosition(raw.hidden, `--hidden "${raw.hidden}"`);
  const fillOrder = raw.fillOrder === undefined ? undefined : parseFillOrder(raw.fillOrder);
  if (raw.lineStyle !== undefined && !ALL_LINE_STYLES.includes(raw.lineStyle)) fail(`--line-style "${raw.lineStyle}": unknown; use ${ALL_LINE_STYLES.join(', ')}`);
  const pins: Pins = {
    layers: innerEndFirst(raw.layers.map(resolveLayer)),
    ...definedOnly({
      question,
      hidden,
      fillOrder,
      lineStyle: raw.lineStyle,
      regions: mapDefined(raw.regions, parseRegions),
      separation: mapDefined(raw.separation, parseSeparation),
      division: mapDefined(raw.division, parseDivision),
      sectorPieces: mapDefined(raw.sectorPieces, parseSectorPieces),
      sectorDirection: mapDefined(raw.sectorDirection, parseSectorDirection),
    }),
  };
  checkStrokePins(pins);
  return pins;
}

function parseSectorDirection(text: string): SectorDirection {
  return isSectorDirection(text) ? text : fail(`--sector-direction "${text}": use ${SECTOR_DIRECTIONS.join(' or ')}`);
}

function parseSectorPieces(text: string): number {
  const pieces = Number(text);
  const fits = Number.isInteger(pieces) && pieces >= SECTOR_PIECES.min && pieces <= SECTOR_PIECES.max;
  return fits ? pieces : fail(`--sector-pieces "${text}": use ${SECTOR_PIECES.min} to ${SECTOR_PIECES.max}`);
}

function parseDivision(text: string): Division {
  return DIVISIONS.find((division) => division === text) ?? fail(`--division "${text}": unknown; use ${DIVISIONS.join(', ')}`);
}

function parseSeparation(text: string): PlaceDisplay {
  return PLACE_DISPLAYS.find((display) => display === text) ?? fail(`--separation "${text}": unknown; use ${PLACE_DISPLAYS.join(', ')}`);
}

function parseRegions(text: string): RegionDirection {
  return REGION_DIRECTIONS.find((direction) => direction === text) ?? fail(`--regions "${text}": unknown; use ${REGION_DIRECTIONS.join(', ')}`);
}

function parseFillOrder(text: string): CountPlacement | RayFillOrder {
  return isCountPlacement(text) || isRayFillOrder(text) ? text : fail(`--fill-order "${text}": unknown; use ${[...COUNT_PLACEMENTS, ...RAY_FILL_ORDERS].join(', ')}`);
}

const isSpiralPin = (layer: PinnedLayer): boolean => layer.candidate.carrier.name === SPIRAL_CARRIER;
const endOf = (layer: PinnedLayer): string => layer.end ?? 'inner';

/** Two ends are drawn into one figure, the inner end's layer first and the outer end's right after it. */
function innerEndFirst(layers: readonly PinnedLayer[]): readonly PinnedLayer[] {
  const outer = layers.find((layer) => isSpiralPin(layer) && endOf(layer) === 'outer');
  if (outer === undefined || !layers.some((layer) => isSpiralPin(layer) && endOf(layer) === 'inner')) return layers;
  return layers.filter((layer) => layer !== outer).flatMap((layer) => (isSpiralPin(layer) && endOf(layer) === 'inner' ? [layer, outer] : [layer]));
}

const isStrokePin = ({ candidate }: PinnedLayer): boolean => isStrokeFigure(candidate.carrier.name, candidate.layout);

function isPinnedOverlay({ layers }: Pins): boolean {
  const [first, second] = layers;
  if (layers.length !== 2 || first === undefined || second === undefined || !layers.every(isStrokePin)) return false;
  return first.candidate.layout === second.candidate.layout && combines(first.candidate.rule.id, second.candidate.rule.id);
}

/** A stroke figure takes the whole field: it is one set operation alone, or one of the two layers of an overlay. */
function checkStrokePins(pins: Pins): void {
  const figure = pins.layers.find(isStrokePin);
  if (figure === undefined) return;
  const { rule, layout } = figure.candidate;
  const pin = `--layer "${rule.key}@places:${layout}"`;
  if (pins.layers.length === 1) {
    if (!layoutTakes(layout, rule)) fail(`${pin}: Latin and constant are rules of a stroke figure only as one of two overlaid layers`);
    return;
  }
  if (!isPinnedOverlay(pins)) fail(`${pin}: a stroke figure takes the whole field; two layers share it only on one layout, as two Latin squares of opposite diagonals, constant rows and columns, or one of each`);
  const { hidden } = pins;
  if (hidden !== undefined && hidden !== null) fail(`--hidden ${hidden.row},${hidden.column}: ${pin} is a stroke overlay, which has no hidden field`);
}

/** Without --level, the level is the largest rule level among the pins; a stroke overlay has its own. */
export function levelOfPins(pins: Pins): Level | undefined {
  if (isPinnedOverlay(pins)) return STROKE_OVERLAY_LEVEL;
  const levels = pins.layers.map((layer) => layer.candidate.rule.level);
  const highest = Math.max(...levels);
  return isLevel(highest) ? highest : undefined;
}

/** Checks the pins against each other; throws a DrawError that names the pin at fault. */
export function checkPins(pins: Pins, level: Level): void {
  const rules = pins.layers.map((layer) => layer.candidate.rule);
  const features = pins.layers.filter((layer) => layer.candidate.carrier.shapeFeature);
  // A spiral has two features, its ends.
  const keys = features.map((layer) => (isSpiralPin(layer) ? `${SPIRAL_CARRIER}:${endOf(layer)}` : layer.candidate.carrier.name));
  const repeated = features[keys.findIndex((key, index) => keys.indexOf(key) !== index)]?.candidate.carrier.name;
  if (repeated !== undefined) fail(`--layer: carrier ${repeated} is pinned twice; a feature carries one rule`);
  const { question, hidden } = pins;
  if (question !== undefined) {
    const blocking = rules.find((rule) => !allowsQuestionAt(rule, question, level));
    if (blocking !== undefined) fail(`--question ${question.row},${question.column}: ${blocking.key} cannot be solved for that field on level ${level}`);
  }
  if (question !== undefined && hidden !== undefined && hidden !== null && samePosition(question, hidden)) fail('--hidden is the same field as --question');
}
