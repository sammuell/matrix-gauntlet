/** The puzzle file: loading, validating and the types every other module works with. */

import { SHAPES } from './generator/pools.ts';
import { COUNT_PLACEMENTS, isCountPlacement, type CountPlacement } from './countPlaces.ts';
import { isRayFillOrder, type RayFillOrder } from './rayPlaces.ts';
import { isSectorDirection, SECTOR_DIRECTIONS, type SectorDirection } from './scene.ts';

import { fromPlaces } from './bits.ts';
import type { FeatureKind } from './features.ts';
import { samePosition, type Index, type Matrix, type Position } from './matrix.ts';
import { isLayoutName, isStrokeLayout, layoutOf } from './layouts.ts';
import { isLevel, type Level } from './level.ts';
import { EMPTY_VALUE } from './rules/descriptionLength.ts';
import { parseRuleId, type RuleId } from './rules/id.ts';
import { fromDigits, SYMBOL_BASE } from './symbols.ts';
import {
  isObject,
  ProblemList,
  readArray,
  readEach,
  readInteger,
  readObject,
  readString,
  readStringList,
  type JsonObject,
} from './reader.ts';
import { definedOnly } from './optional.ts';

const isPlacement = (value: unknown): value is CountPlacement | RayFillOrder => isCountPlacement(value) || isRayFillOrder(value);

/** Puzzles written before sectors could fill counterclockwise fill every sectors layer clockwise. */
const CLOCKWISE: SectorDirection = 'clockwise';

export type Role = 'layer' | 'constant' | 'noise';

/** The changing end of a spiral. */
export const SPIRAL_ENDS = ['inner', 'outer'] as const;
export type SpiralEnd = (typeof SPIRAL_ENDS)[number];

export function isSpiralEnd(value: unknown): value is SpiralEnd {
  return SPIRAL_ENDS.some((end) => end === value);
}

export interface Feature {
  readonly name: string;
  readonly kind: FeatureKind;
  readonly role: Role;
  /** The intended rule; null for noise. */
  readonly rule: RuleId | null;
  /** What the feature stands for in the drawing, e.g. "lineStyle" or "rotation". */
  readonly attribute: string | null;
  /** Plausible values of the layer, solution included, when there are fewer than 4; null when not given. */
  readonly variants: number | null;
  readonly values: Matrix<number>;
  /** How a count layer places its elements: dice or a fill order. Absent for every other feature. */
  readonly placement?: CountPlacement | RayFillOrder;
  /** How a sectors layer divides its figure, which no value carries. Absent for every other feature. */
  readonly sectorFill?: SectorSetup;
  /** The shapes a rotation turns, as the scene draws them; the difficulty reads it, since it never sees the scene. */
  readonly shapes?: readonly string[];
  /** Set on a spiral whose outer end changes; a spiral feature without it changes its inner end. */
  readonly end?: 'outer';
}

/** The division of a sectors layer, constant in the layer. */
export interface SectorSetup {
  /** The division k: pieces of equal angle. */
  readonly pieces: number;
  /** Whether the dividing lines run through the corners of the figure's polygon, one piece per edge. */
  readonly throughCorners: boolean;
  /** The filled pieces of a start-piece layer, 1 to k − 1 in every field; absent on a count layer, whose count varies. */
  readonly filled?: number;
  /** The way the fill runs from the start piece, the same in every field. */
  readonly direction: SectorDirection;
}

/** Values of one option, by feature name. */
export type Option = ReadonlyMap<string, number>;

export interface History {
  readonly question: Position;
  readonly rules: readonly string[];
}

export interface Puzzle {
  readonly level: Level;
  readonly features: readonly Feature[];
  readonly hidden: readonly Position[];
  readonly question: Position;
  readonly options: readonly Option[];
  readonly answer: number;
  readonly history: History | null;
  /** The constant line style of the figures; solid when absent. */
  readonly lineStyle?: string;
}

export class PuzzleFormatError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`Invalid puzzle file:\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
    this.name = 'PuzzleFormatError';
    this.problems = problems;
  }
}

const ROLES: readonly Role[] = ['layer', 'constant', 'noise'];

export function loadPuzzle(raw: unknown): Puzzle {
  const problems = new ProblemList();
  const puzzle = readPuzzle(raw, problems);
  if (puzzle === undefined || problems.all.length > 0) throw new PuzzleFormatError(problems.all);
  return puzzle;
}

export function optionValue(option: Option | undefined, featureName: string): number {
  const value = option?.get(featureName);
  if (value === undefined) throw new RangeError(`Option has no value for ${featureName}`);
  return value;
}

function readPuzzle(raw: unknown, problems: ProblemList): Puzzle | undefined {
  const object = readObject(raw, 'puzzle', problems);
  if (object === undefined) return undefined;
  const level = readLevel(object['level'], problems);
  const features = readEach(object['features'], 'features', problems, (item, path) => readFeature(item, path, problems));
  const question = readPosition(object['question'], 'question', problems);
  const hidden = readHidden(object['hidden'], question, problems);
  const options = features === undefined ? undefined : readOptions(object['options'], features, problems);
  const answer = readAnswer(object['answer'], options, problems);
  const history = readHistory(object['history'], problems);
  const lineStyle = object['lineStyle'] === undefined ? undefined : readString(object['lineStyle'], 'lineStyle', problems);
  if (level === undefined || features === undefined || question === undefined) return undefined;
  if (hidden === undefined || options === undefined || answer === undefined || history === undefined) return undefined;
  return { level, features, hidden, question, options, answer, history, ...definedOnly({ lineStyle }) };
}

function readLevel(value: unknown, problems: ProblemList): Level | undefined {
  if (isLevel(value)) return value;
  problems.add('level', 'expected a level from 1 to 10');
  return undefined;
}

function readIndex(value: unknown, path: string, problems: ProblemList): Index | undefined {
  if (value === 0 || value === 1 || value === 2) return value;
  problems.add(path, 'expected 0, 1 or 2');
  return undefined;
}

function readPosition(value: unknown, path: string, problems: ProblemList): Position | undefined {
  const object = readObject(value, path, problems);
  if (object === undefined) return undefined;
  const row = readIndex(object['row'], `${path}.row`, problems);
  const column = readIndex(object['column'], `${path}.column`, problems);
  return row === undefined || column === undefined ? undefined : { row, column };
}

function readHidden(value: unknown, question: Position | undefined, problems: ProblemList): readonly Position[] | undefined {
  const hidden = readEach(value, 'hidden', problems, (item, path) => readPosition(item, path, problems));
  if (hidden === undefined) return undefined;
  if (question !== undefined && hidden.some((position) => samePosition(position, question))) {
    problems.add('hidden', 'the "?" field cannot be hidden');
  }
  hidden.forEach((position, index) => {
    if (hidden.findIndex((other) => samePosition(other, position)) < index) {
      problems.add('hidden', `field ${position.row},${position.column} is listed twice`);
    }
  });
  return hidden;
}

function readFeature(value: unknown, path: string, problems: ProblemList): Feature | undefined {
  const object = readObject(value, path, problems);
  if (object === undefined) return undefined;
  const name = readString(object['name'], `${path}.name`, problems);
  const kind = readKind(object['kind'], `${path}.kind`, problems);
  const role = readRole(object['role'], `${path}.role`, problems);
  const rule = role === undefined ? undefined : readRule(object['rule'], role, `${path}.rule`, problems);
  const attribute = object['attribute'] === undefined ? null : readString(object['attribute'], `${path}.attribute`, problems);
  const values = kind === undefined ? undefined : readMatrix(object['values'], kind, `${path}.values`, problems);
  if (name === undefined || kind === undefined || role === undefined || rule === undefined) return undefined;
  const variants = object['variants'] === undefined ? null : readInteger(object['variants'], `${path}.variants`, problems);
  if (attribute === undefined || values === undefined || variants === undefined) return undefined;
  if (variants !== null && variants < 1) problems.add(`${path}.variants`, 'expected at least 1 plausible value');
  const placement = object['placement'];
  if (placement !== undefined && !isPlacement(placement)) problems.add(`${path}.placement`, `expected one of ${COUNT_PLACEMENTS.join(', ')} or a ray fill order such as rays0Clockwise`);
  const sectorFill = readSectorSetup(object['sectorFill'], `${path}.sectorFill`, problems);
  const shapes = readShapes(object['shapes'], `${path}.shapes`, problems);
  const end = object['end'];
  if (end !== undefined && end !== 'outer') problems.add(`${path}.end`, 'expected "outer"');
  return {
    name, kind: markEmptyUse(kind, values), role, rule, attribute, variants, values,
    ...(isPlacement(placement) ? { placement } : {}),
    ...definedOnly({ sectorFill, shapes }),
    ...(end === 'outer' ? { end } : {}),
  };
}

function readShapes(value: unknown, path: string, problems: ProblemList): readonly string[] | undefined {
  if (value === undefined) return undefined;
  const shapes = readStringList(value, path, problems);
  const unknown = shapes?.filter((shape) => !SHAPES.includes(shape)) ?? [];
  if (unknown.length > 0) problems.add(path, `unknown shape ${unknown.map((shape) => `"${shape}"`).join(', ')}`);
  return unknown.length > 0 ? undefined : shapes;
}

function readSectorSetup(value: unknown, path: string, problems: ProblemList): SectorSetup | undefined {
  if (value === undefined) return undefined;
  const object = readObject(value, path, problems);
  if (object === undefined) return undefined;
  const pieces = readInteger(object['pieces'], `${path}.pieces`, problems);
  const throughCorners = object['throughCorners'];
  if (typeof throughCorners !== 'boolean') problems.add(`${path}.throughCorners`, 'expected true or false');
  const filled = object['filled'] === undefined ? undefined : readInteger(object['filled'], `${path}.filled`, problems);
  const direction = object['direction'] ?? CLOCKWISE;
  if (!isSectorDirection(direction)) problems.add(`${path}.direction`, `expected one of ${SECTOR_DIRECTIONS.join(', ')}`);
  if (pieces === undefined || typeof throughCorners !== 'boolean' || !isSectorDirection(direction)) return undefined;
  return { pieces, throughCorners, direction, ...definedOnly({ filled }) };
}

/** Records whether a nominal feature with the value `empty` shows it in the matrix (docs/rules.md, card "Latin and Distribute Three"). */
export function markEmptyUse(kind: FeatureKind, values: Matrix<number>): FeatureKind {
  if (kind.type !== 'nominal') return kind;
  const index = kind.values.indexOf(EMPTY_VALUE);
  if (index < 0) return kind;
  return { ...kind, usesEmpty: values.flat().includes(index) };
}

function readRole(value: unknown, path: string, problems: ProblemList): Role | undefined {
  const role = ROLES.find((candidate) => candidate === value);
  if (role === undefined) problems.add(path, 'expected "layer", "constant" or "noise"');
  return role;
}

function readRule(value: unknown, role: Role, path: string, problems: ProblemList): RuleId | null | undefined {
  if (role === 'noise') {
    if (value !== undefined) problems.add(path, 'noise follows no rule');
    return null;
  }
  if (value === undefined) {
    problems.add(path, `a ${role} needs a rule`);
    return undefined;
  }
  const text = readString(value, path, problems);
  if (text === undefined) return undefined;
  try {
    return parseRuleId(text);
  } catch (error) {
    problems.add(path, error instanceof Error ? error.message : String(error));
    return undefined;
  }
}

function readKind(value: unknown, path: string, problems: ProblemList): FeatureKind | undefined {
  const object = readObject(value, path, problems);
  if (object === undefined) return undefined;
  switch (object['type']) {
    case 'nominal':
      return readNominalKind(object, path, problems);
    case 'ordinal':
      return readOrdinalKind(object, path, problems);
    case 'cyclic':
      return readCyclicKind(object, path, problems);
    case 'placeset':
    case 'symbols':
      return readLayoutKind(object['type'], object, path, problems);
    case 'sides':
      return readSidesKind(object, path, problems);
    default:
      problems.add(`${path}.type`, 'expected "nominal", "ordinal", "cyclic", "placeset", "symbols" or "sides"');
      return undefined;
  }
}

function readNominalKind(object: JsonObject, path: string, problems: ProblemList): FeatureKind | undefined {
  const values = readStringList(object['values'], `${path}.values`, problems);
  return values === undefined ? undefined : { type: 'nominal', values };
}

function readOrdinalKind(object: JsonObject, path: string, problems: ProblemList): FeatureKind | undefined {
  const min = readInteger(object['min'], `${path}.min`, problems);
  const max = readInteger(object['max'], `${path}.max`, problems);
  if (min === undefined || max === undefined) return undefined;
  if (min > max) problems.add(path, 'min is larger than max');
  return { type: 'ordinal', min, max };
}

function readCyclicKind(object: JsonObject, path: string, problems: ProblemList): FeatureKind | undefined {
  const size = readInteger(object['size'], `${path}.size`, problems);
  return size === undefined ? undefined : { type: 'cyclic', size };
}

function readSidesKind(object: JsonObject, path: string, problems: ProblemList): FeatureKind | undefined {
  const capacity = readInteger(object['capacity'], `${path}.capacity`, problems);
  if (capacity === undefined) return undefined;
  if (capacity < 1) {
    problems.add(`${path}.capacity`, 'expected a capacity of at least 1 element per side');
    return undefined;
  }
  return { type: 'sides', capacity };
}

function readLayoutKind(type: 'placeset' | 'symbols', object: JsonObject, path: string, problems: ProblemList): FeatureKind | undefined {
  const layout = object['layout'];
  if (!isLayoutName(layout)) problems.add(`${path}.layout`, `unknown layout ${JSON.stringify(layout)}`);
  else if (type === 'symbols' && isStrokeLayout(layout)) problems.add(`${path}.layout`, 'symbols sit on places, not on strokes');
  else return { type, layout };
  return undefined;
}

/** Reads one value: a name for nominal features, a list of places for place sets, a number otherwise. */
export function readValue(value: unknown, kind: FeatureKind, path: string, problems: ProblemList): number | undefined {
  switch (kind.type) {
    case 'nominal':
      return readNominalValue(value, kind.values, path, problems);
    case 'placeset':
      return readPlaces(value, path, problems);
    case 'symbols':
      return readSymbols(value, layoutOf(kind.layout).size, path, problems);
    case 'ordinal':
    case 'cyclic':
    case 'sides':
      return readInteger(value, path, problems);
  }
}

function readSymbols(value: unknown, places: number, path: string, problems: ProblemList): number | undefined {
  const digits = readEach(value, path, problems, (item, itemPath) => readInteger(item, itemPath, problems));
  if (digits === undefined) return undefined;
  if (digits.length !== places) {
    problems.add(path, `expected a symbol for each of ${places} places, found ${digits.length}`);
    return undefined;
  }
  if (digits.some((digit) => digit < 0 || digit >= SYMBOL_BASE)) {
    problems.add(path, 'expected 0, 1 or 2 on each place');
    return undefined;
  }
  return fromDigits(digits);
}

function readNominalValue(value: unknown, names: readonly string[], path: string, problems: ProblemList): number | undefined {
  const index = names.findIndex((name) => name === value);
  if (index >= 0) return index;
  problems.add(path, `unknown value ${JSON.stringify(value)}`);
  return undefined;
}

function readPlaces(value: unknown, path: string, problems: ProblemList): number | undefined {
  const places = readEach(value, path, problems, (item, itemPath) => readInteger(item, itemPath, problems));
  return places === undefined ? undefined : fromPlaces(places);
}

function readMatrix(value: unknown, kind: FeatureKind, path: string, problems: ProblemList): Matrix<number> | undefined {
  const rows = readArray(value, path, problems);
  if (rows === undefined) return undefined;
  if (rows.length !== 3) {
    problems.add(path, 'expected 3 rows');
    return undefined;
  }
  const [first, second, third] = rows.map((row, index) => readRow(row, kind, `${path}[${index}]`, problems));
  return first === undefined || second === undefined || third === undefined ? undefined : [first, second, third];
}

function readRow(value: unknown, kind: FeatureKind, path: string, problems: ProblemList): readonly [number, number, number] | undefined {
  const fields = readArray(value, path, problems);
  if (fields === undefined) return undefined;
  if (fields.length !== 3) {
    problems.add(path, 'expected 3 fields');
    return undefined;
  }
  const [a, b, c] = fields.map((field, index) => readValue(field, kind, `${path}[${index}]`, problems));
  return a === undefined || b === undefined || c === undefined ? undefined : [a, b, c];
}

function readOptions(value: unknown, features: readonly Feature[], problems: ProblemList): readonly Option[] | undefined {
  return readEach(value, 'options', problems, (item, path) => readOption(item, features, path, problems));
}

function readOption(value: unknown, features: readonly Feature[], path: string, problems: ProblemList): Option | undefined {
  const object = readObject(value, path, problems);
  if (object === undefined) return undefined;
  const entries = features.map((feature): readonly [string, number | undefined] => {
    const featurePath = `${path}.${feature.name}`;
    const raw = object[feature.name];
    if (raw === undefined) problems.add(featurePath, 'missing');
    return [feature.name, raw === undefined ? undefined : readValue(raw, feature.kind, featurePath, problems)];
  });
  const complete = entries.filter((entry): entry is readonly [string, number] => entry[1] !== undefined);
  return complete.length === entries.length ? new Map(complete) : undefined;
}

function readAnswer(value: unknown, options: readonly Option[] | undefined, problems: ProblemList): number | undefined {
  const isIndex = typeof value === 'number' && Number.isInteger(value) && value >= 0;
  if (isIndex && (options === undefined || value < options.length)) return value;
  problems.add('answer', 'expected an option index');
  return undefined;
}

function readHistory(value: unknown, problems: ProblemList): History | null | undefined {
  if (value === undefined || value === null) return null;
  if (!isObject(value)) {
    problems.add('history', 'expected an object');
    return undefined;
  }
  const question = readPosition(value['question'], 'history.question', problems);
  const rules = readStringList(value['rules'], 'history.rules', problems);
  if (question === undefined || rules === undefined) return undefined;
  return { question, rules };
}
