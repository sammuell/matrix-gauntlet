/**
 * Views of a puzzle that rules can run on: every feature itself, plus values derived from it, such as
 * the number of occupied places. A counting rule can explain a set operation by accident, e.g. when
 * field 1 and field 2 share the same number of places in every row.
 */

import { popcount } from './bits.ts';
import type { FeatureKind } from './features.ts';
import { gridFrom, mapGrid, valueAt, type Grid } from './grid.ts';
import { layoutOf } from './layouts.ts';
import { optionValue, type Feature, type Option, type Puzzle } from './model.ts';
import { DERIVED_VIEW_COST } from './rules/costs.ts';

export interface View {
  readonly name: string;
  /** Names of the features this view reads. */
  readonly sources: readonly string[];
  readonly kind: FeatureKind;
  /** Added to the cost of every rule on this view. */
  readonly extraCost: number;
  readonly values: Grid<number>;
  valueOfOption(option: Option): number;
}

export const TOTAL_ELEMENTS_VIEW = 'elements';

export function viewsOf(puzzle: Puzzle): readonly View[] {
  const placesets = puzzle.features.filter((feature) => feature.kind.type === 'placeset');
  return [
    ...puzzle.features.map(featureView),
    ...placesets.flatMap(countViews),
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
    extraCost: 0,
    values: feature.values,
    valueOfOption: (option) => optionValue(option, feature.name),
  };
}

function placeCount(feature: Feature): number {
  return feature.kind.type === 'placeset' ? layoutOf(feature.kind.layout).size : 0;
}

function derivedView(feature: Feature, suffix: string, max: number, map: (mask: number) => number): View {
  return {
    name: `${feature.name}.${suffix}`,
    sources: [feature.name],
    kind: { type: 'ordinal', min: 0, max },
    extraCost: DERIVED_VIEW_COST,
    values: mapGrid(feature.values, map),
    valueOfOption: (option) => map(optionValue(option, feature.name)),
  };
}

function countViews(feature: Feature): readonly View[] {
  if (feature.kind.type !== 'placeset') return [];
  const regions = Object.entries(layoutOf(feature.kind.layout).regions);
  return [
    derivedView(feature, 'count', placeCount(feature), popcount),
    ...regions.map(([region, places]) => {
      const regionMask = places.reduce((mask, place) => mask | (1 << place), 0);
      return derivedView(feature, region, places.length, (mask) => popcount(mask & regionMask));
    }),
  ];
}

function totalView(features: readonly Feature[]): View {
  const total = (valueOf: (feature: Feature) => number): number =>
    features.reduce((sum, feature) => sum + popcount(valueOf(feature)), 0);
  const values = gridFrom((position) => total((feature) => valueAt(feature.values, position)));
  return {
    name: TOTAL_ELEMENTS_VIEW,
    sources: features.map((feature) => feature.name),
    kind: { type: 'ordinal', min: 0, max: features.reduce((sum, feature) => sum + placeCount(feature), 0) },
    extraCost: DERIVED_VIEW_COST,
    values,
    valueOfOption: (option) => total((feature) => optionValue(option, feature.name)),
  };
}
