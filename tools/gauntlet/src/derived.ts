/**
 * Views of a puzzle that rules can run on: every feature itself, plus values derived from it, such as
 * the number of occupied places. A counting rule can explain a set operation by accident, e.g. when
 * field 1 and field 2 share the same number of places in every row.
 */

import { popcount } from './bits.ts';
import type { FeatureKind } from './features.ts';
import { mapMatrix, matrixFrom, valueAt, type Matrix } from './matrix.ts';
import { layoutOf } from './layouts.ts';
import { optionValue, type Feature, type Option, type Puzzle } from './model.ts';
import { DERIVED_VIEW_DESCRIPTION_LENGTH } from './rules/descriptionLength.ts';
import { isStrokeOverlay } from './strokeFigures.ts';
import { placesWith, SYMBOL_BASE, toDigits } from './symbols.ts';

export interface View {
  readonly name: string;
  /** Names of the features this view reads. */
  readonly sources: readonly string[];
  readonly kind: FeatureKind;
  /** The attribute of the feature itself; null for views derived from it (counts, sums). */
  readonly attribute: string | null;
  /** Added to the description length of every rule on this view. */
  readonly extraDescriptionLength: number;
  readonly values: Matrix<number>;
  valueOfOption(option: Option): number;
}

export const TOTAL_ELEMENTS_VIEW = 'elements';

export function viewsOf(puzzle: Puzzle): readonly View[] {
  const placesets = puzzle.features.filter((feature) => feature.kind.type === 'placeset');
  return [
    ...puzzle.features.map(featureView),
    ...placesets.flatMap(countViews),
    ...puzzle.features.flatMap(symbolViews),
    ...puzzle.features.flatMap(sideViews),
    ...strokeViews(puzzle.features),
    ...unionViews(puzzle.features),
    ...combinedSideViews(puzzle.features.filter((feature) => feature.kind.type === 'sides')),
    ...(placesets.length >= 2 ? [totalView(placesets)] : []),
  ];
}

export function baseViewOf(puzzle: Puzzle, featureName: string): View | undefined {
  const feature = puzzle.features.find((candidate) => candidate.name === featureName);
  return feature === undefined ? undefined : featureView(feature);
}

export function featureView(feature: Feature): View {
  return {
    name: feature.name,
    sources: [feature.name],
    kind: feature.kind,
    attribute: feature.attribute,
    extraDescriptionLength: 0,
    values: feature.values,
    valueOfOption: (option) => optionValue(option, feature.name),
  };
}

function placeCount(feature: Feature): number {
  return feature.kind.type === 'placeset' ? layoutOf(feature.kind.layout).size : 0;
}

/** What a view can be derived from: a feature or another view. */
type Source = Pick<View, 'name' | 'sources' | 'values' | 'valueOfOption'>;

function derivedView(source: Source, { suffix, max }: { readonly suffix: string; readonly max: number }, map: (mask: number) => number): View {
  return viewWithKind(source, { suffix, kind: { type: 'ordinal', min: 0, max } }, map);
}

function viewWithKind(source: Source, { suffix, kind }: { readonly suffix: string; readonly kind: FeatureKind }, map: (value: number) => number): View {
  return {
    name: `${source.name}.${suffix}`,
    sources: source.sources,
    kind,
    attribute: null,
    extraDescriptionLength: DERIVED_VIEW_DESCRIPTION_LENGTH,
    values: mapMatrix(source.values, map),
    valueOfOption: (option) => map(source.valueOfOption(option)),
  };
}

function countViews(feature: Feature): readonly View[] {
  return feature.kind.type === 'placeset' ? placeCountViews(featureView(feature)) : [];
}

function placeCountViews(view: View): readonly View[] {
  if (view.kind.type !== 'placeset') return [];
  const { size, regions } = layoutOf(view.kind.layout);
  return [
    derivedView(view, { suffix: 'count', max: size }, popcount),
    ...Object.entries(regions).map(([region, places]) => {
      const regionMask = places.reduce((mask, place) => mask | (1 << place), 0);
      return derivedView(view, { suffix: region, max: places.length }, (mask) => popcount(mask & regionMask));
    }),
  ];
}

export const UNION_VIEW = 'union';

/** What a player sees of a stroke overlay: the sum of both layers, and its counts. */
function unionViews(features: readonly Feature[]): readonly View[] {
  if (!isStrokeOverlay(features)) return [];
  const layers = features.filter((feature) => feature.role === 'layer');
  const sum = (valueOf: (feature: Feature) => number): number => layers.reduce((strokes, feature) => strokes | valueOf(feature), 0);
  const union: View = {
    name: UNION_VIEW,
    sources: layers.map((feature) => feature.name),
    kind: layers[0]!.kind,
    attribute: null,
    extraDescriptionLength: 0,
    values: matrixFrom((position) => sum((feature) => valueAt(feature.values, position))),
    valueOfOption: (option) => sum((feature) => optionValue(option, feature.name)),
  };
  return [union, ...placeCountViews(union)];
}

function totalView(features: readonly Feature[]): View {
  const total = (valueOf: (feature: Feature) => number): number =>
    features.reduce((sum, feature) => sum + popcount(valueOf(feature)), 0);
  const values = matrixFrom((position) => total((feature) => valueAt(feature.values, position)));
  return {
    name: TOTAL_ELEMENTS_VIEW,
    sources: features.map((feature) => feature.name),
    kind: { type: 'ordinal', min: 0, max: features.reduce((sum, feature) => sum + placeCount(feature), 0) },
    attribute: null,
    extraDescriptionLength: DERIVED_VIEW_DESCRIPTION_LENGTH,
    values,
    valueOfOption: (option) => total((feature) => optionValue(option, feature.name)),
  };
}

/** Symbol values seen as place sets (where each symbol lies, where any lies), as a count and as a sum. */
function symbolViews(feature: Feature): readonly View[] {
  if (feature.kind.type !== 'symbols') return [];
  const layout = feature.kind.layout;
  const size = layoutOf(layout).size;
  const places = (accept: (digit: number) => boolean) => (value: number) => placesWith(value, size, accept);
  const placeset: FeatureKind = { type: 'placeset', layout };
  return [
    viewWithKind(featureView(feature), { suffix: 'ones', kind: placeset }, places((digit) => digit === 1)),
    viewWithKind(featureView(feature), { suffix: 'twos', kind: placeset }, places((digit) => digit === 2)),
    viewWithKind(featureView(feature), { suffix: 'occupied', kind: placeset }, places((digit) => digit > 0)),
    derivedView(featureView(feature), { suffix: 'count', max: size }, (value) => popcount(placesWith(value, size, (digit) => digit > 0))),
    derivedView(featureView(feature), { suffix: 'sum', max: size * (SYMBOL_BASE - 1) }, (value) => toDigits(value, size).reduce((sum, digit) => sum + digit, 0)),
  ];
}

const plusSide = (net: number): number => Math.max(net, 0);
const minusSide = (net: number): number => Math.max(-net, 0);

/** Side as sign without the sign: elements on each side and in all. */
function sideViews(feature: Feature): readonly View[] {
  if (feature.kind.type !== 'sides') return [];
  const capacity = feature.kind.capacity;
  return [
    derivedView(featureView(feature), { suffix: 'plus', max: capacity }, plusSide),
    derivedView(featureView(feature), { suffix: 'minus', max: capacity }, minusSide),
    derivedView(featureView(feature), { suffix: 'count', max: capacity }, Math.abs),
  ];
}

/** A value as a player reads it: on a spiral whose outer end changes, the number of strokes the index leaves. */
export function playerValueOf(feature: Feature, value: number): number {
  return feature.end === 'outer' && feature.kind.type === 'ordinal' ? feature.kind.max - value + 1 : value;
}

const SPIRAL = 'spiral';

export interface SpiralEnds {
  readonly inner: Feature;
  readonly outer: Feature;
}

/** The two features of a two-ended spiral; undefined for a puzzle without one. */
export function twoEndsOf(features: readonly Feature[]): SpiralEnds | undefined {
  const ends = features.filter((feature) => feature.role === 'layer' && feature.attribute === SPIRAL);
  const inner = ends.find((feature) => feature.end !== 'outer');
  const outer = ends.find((feature) => feature.end === 'outer');
  return inner === undefined || outer === undefined ? undefined : { inner, outer };
}

/**
 * The number of strokes of a spiral, where a player counts something else than the features hold: both ends together,
 * or the index of a lone outer end. It keeps the attribute and adds no description length, so a rule on it weighs like
 * one on a feature.
 */
function strokeViews(features: readonly Feature[]): readonly View[] {
  const ends = twoEndsOf(features);
  if (ends !== undefined) return [betweenView(ends)];
  return features.flatMap((feature) => {
    if (feature.end !== 'outer' || feature.kind.type !== 'ordinal') return [];
    const view = viewWithKind(featureView(feature), { suffix: 'strokes', kind: feature.kind }, (value) => playerValueOf(feature, value));
    return [{ ...view, attribute: feature.attribute, extraDescriptionLength: 0 }];
  });
}

function betweenView({ inner, outer }: SpiralEnds): View {
  const strokes = (valueOf: (feature: Feature) => number): number => valueOf(inner) - valueOf(outer) + 1;
  return {
    name: `${inner.name}.strokes`,
    sources: [inner.name, outer.name],
    kind: inner.kind,
    attribute: inner.attribute,
    extraDescriptionLength: 0,
    values: matrixFrom((position) => strokes((feature) => valueAt(feature.values, position))),
    valueOfOption: (option) => strokes((feature) => optionValue(option, feature.name)),
  };
}

export const SIDES_VIEW = 'sides';

/** All colors together: per side, in all, and with the sign but the colors not kept apart. */
function combinedSideViews(features: readonly Feature[]): readonly View[] {
  if (features.length < 2) return [];
  const capacity = features.reduce((sum, feature) => sum + (feature.kind.type === 'sides' ? feature.kind.capacity : 0), 0);
  const ordinal: FeatureKind = { type: 'ordinal', min: 0, max: capacity };
  return [
    combinedView(features, 'plus', ordinal, plusSide),
    combinedView(features, 'minus', ordinal, minusSide),
    combinedView(features, 'count', ordinal, Math.abs),
    combinedView(features, 'net', { type: 'sides', capacity }, (net) => net),
  ];
}

function combinedView(features: readonly Feature[], suffix: string, kind: FeatureKind, map: (net: number) => number): View {
  const total = (valueOf: (feature: Feature) => number): number => features.reduce((sum, feature) => sum + map(valueOf(feature)), 0);
  return {
    name: `${SIDES_VIEW}.${suffix}`,
    sources: features.map((feature) => feature.name),
    kind,
    attribute: null,
    extraDescriptionLength: DERIVED_VIEW_DESCRIPTION_LENGTH,
    values: matrixFrom((position) => total((feature) => valueAt(feature.values, position))),
    valueOfOption: (option) => total((feature) => optionValue(option, feature.name)),
  };
}
