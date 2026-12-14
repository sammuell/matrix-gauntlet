/**
 * The scene: the resolved picture of every field and option, so the drawing step reads off elements instead of
 * deciding anything. Rule features, constants and noise are all drawn here by the generator.
 */

import { toPlaces } from '../bits.ts';
import { formatValue, type FeatureKind } from '../features.ts';
import { toDigits } from '../symbols.ts';
import { layoutOf } from '../layouts.ts';
import { ALL_POSITIONS, samePosition, valueAt, type Position } from '../matrix.ts';
import type { Option, Puzzle } from '../model.ts';
import { EMPTY_VALUE } from '../rules/descriptionLength.ts';
import type { Arrangement } from './structures.ts';
import type { Blueprint } from './blueprint.ts';
import { FILLS, SHAPE_TYPES, STROKE_WIDTHS } from './pools.ts';
import type { Random } from './random.ts';

export type Region = 'whole' | 'top' | 'middle' | 'bottom' | 'outer' | 'inner';

/** One drawn element. `place` is "<layout>:<index>" or null for the middle of its region. */
export interface Element {
  readonly region: Region;
  readonly place: string | null;
  readonly type: string;
  /** Grade 1–6 on the size scale. */
  readonly size: number;
  readonly fill: string;
  readonly lineStyle: string;
  readonly strokeWidth: string;
  /** Degrees, in steps of 45. */
  readonly rotation: number;
  /** Sectors filled, when the figure is divided into sectors. */
  readonly sectors?: number;
  /** Where the filled sectors start, in eighths of a turn. */
  readonly sectorStart?: number;
  /** Strokes of a spiral. */
  readonly strokes?: number;
  /** A symbol or side sign, as the feature formats it. */
  readonly mark?: string;
}

export type Picture = readonly Element[];

export interface Scene {
  /** Null on the "?" field and on the hidden field, which show nothing. */
  readonly fields: readonly (readonly (Picture | null)[])[];
  readonly options: readonly Picture[];
}

interface Figure {
  region: Region;
  type: string;
  size: number;
  fill: string;
  lineStyle: string;
  strokeWidth: string;
  rotation: number;
  count: number;
  sectors: number;
  sectorStart: number;
  strokes: number;
  empty: boolean;
  /** Places of a layout where the figure sits; null for the middle. */
  places: { readonly layout: string; readonly indexes: readonly number[] } | null;
  mark: string | null;
}

const DEGREES_PER_STEP = 45;
const RING_PLACES = 'ring8';
const MIDDLE_GRADE = 4;

function regionsOf(arrangement: Arrangement, count: number): readonly Region[] {
  if (arrangement === 'nesting') return ['outer', 'inner'];
  if (arrangement !== 'separate') return Array.from({ length: count }, () => 'whole' as const);
  return count === 2 ? ['top', 'bottom'] : ['top', 'middle', 'bottom'];
}

/** The figure a layer writes into: layers share one in a bundle, and have their own otherwise. */
function figureIndex(arrangement: Arrangement, layer: number): number {
  return arrangement === 'bundle' || arrangement === 'single' ? 0 : layer;
}

function constantFigure(region: Region, constants: Figure): Figure {
  return { ...constants, region };
}

function nominalName(kind: FeatureKind, value: number): string {
  return formatValue(kind, value);
}

function applyValue(figure: Figure, carrier: string, kind: FeatureKind, value: number): void {
  switch (carrier) {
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
    case 'count':
      figure.count = value;
      break;
    case 'sectors':
      figure.sectors = value;
      break;
    case 'corners':
      figure.type = SHAPE_TYPES[value] ?? SHAPE_TYPES[0];
      break;
    case 'rotation':
      figure.rotation = value * DEGREES_PER_STEP;
      break;
    case 'position':
      figure.places = { layout: RING_PLACES, indexes: [value] };
      break;
    case 'spiral':
      figure.strokes = value;
      break;
    case 'places':
      figure.places = kind.type === 'placeset' ? { layout: kind.layout, indexes: toPlaces(value) } : null;
      break;
    case 'symbols':
      figure.mark = formatValue(kind, value);
      if (kind.type === 'symbols') figure.places = { layout: kind.layout, indexes: toDigits(value, layoutOf(kind.layout).size).flatMap((digit, place) => (digit === 0 ? [] : [place])) };
      break;
    case 'sides':
      figure.mark = formatValue(kind, value);
      break;
  }
  if (kind.type === 'nominal' && formatValue(kind, value) === EMPTY_VALUE) figure.empty = true;
}

function applyNoise(figures: readonly Figure[], noise: string | null, kind: FeatureKind | undefined, value: number): void {
  if (noise === null || kind === undefined) return;
  for (const figure of figures) {
    if (noise === 'rotationPerShape' || noise === 'rotationPerField') figure.rotation = value * DEGREES_PER_STEP;
    else if (noise === 'size') figure.size = value;
    else if (noise === 'type') figure.type = formatValue(kind, value);
    else if (noise === 'sectorPosition') figure.sectorStart = value;
  }
}

function elementsOf(figure: Figure): Picture {
  if (figure.empty) return [];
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
    ...(figure.mark === null ? {} : { mark: figure.mark }),
  };
  if (figure.places !== null) return figure.places.indexes.map((index) => ({ ...base, place: `${figure.places?.layout ?? ''}:${index}` }));
  return Array.from({ length: figure.count }, (_unused, index) => ({ ...base, place: figure.count === 1 ? null : `across:${index}` }));
}

function pictureOf(puzzle: Puzzle, blueprint: Blueprint, constants: Figure, valueOf: (feature: string) => number): Picture {
  const layers = blueprint.layers.map((_layer, index) => puzzle.features[index]).filter((feature) => feature !== undefined);
  const regions = regionsOf(blueprint.arrangement, layers.length);
  const figures: Figure[] = [];
  for (const [index, feature] of layers.entries()) {
    const slot = figureIndex(blueprint.arrangement, index);
    figures[slot] ??= constantFigure(regions[slot] ?? 'whole', constants);
    const carrier = blueprint.layers[index]?.carrier ?? '';
    const figure = figures[slot];
    if (figure !== undefined) applyValue(figure, carrier, feature.kind, valueOf(feature.name));
  }
  const noise = puzzle.features.find((feature) => feature.role === 'noise');
  applyNoise(figures, blueprint.noise, noise?.kind, noise === undefined ? 0 : valueOf(noise.name));
  return figures.flatMap(elementsOf);
}

function drawConstants(random: Random, blueprint: Blueprint): Figure {
  return {
    region: 'whole',
    type: random.pick(SHAPE_TYPES.slice(0, 4)),
    size: MIDDLE_GRADE,
    fill: random.pick(FILLS),
    lineStyle: blueprint.lineStyles[0] ?? 'solid',
    strokeWidth: STROKE_WIDTHS[1],
    rotation: 0,
    count: 1,
    sectors: 0,
    sectorStart: 0,
    strokes: 0,
    empty: false,
    places: null,
    mark: null,
  };
}

export function drawScene(random: Random, blueprint: Blueprint, puzzle: Puzzle): Scene {
  const constants = drawConstants(random, blueprint);
  const featureByName = new Map(puzzle.features.map((feature) => [feature.name, feature]));
  const fieldPicture = (position: Position): Picture | null => {
    if (samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position))) return null;
    return pictureOf(puzzle, blueprint, constants, (name) => {
      const feature = featureByName.get(name);
      return feature === undefined ? 0 : valueAt(feature.values, position);
    });
  };
  const optionPicture = (option: Option): Picture => pictureOf(puzzle, blueprint, constants, (name) => option.get(name) ?? 0);
  const rows = [0, 1, 2].map((row) => ALL_POSITIONS.filter((position) => position.row === row).map(fieldPicture));
  return { fields: rows, options: puzzle.options.map(optionPicture) };
}
