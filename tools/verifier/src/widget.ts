/**
 * Data for the widget: what the player may see. The hidden field, the "?" field, the solution and the rules
 * are left out, so nothing of the solution ends up in the page source.
 */

import { toPlaces } from './bits.ts';
import { layoutOf } from './layouts.ts';
import { toDigits } from './symbols.ts';
import type { FeatureKind } from './features.ts';
import { mapMatrix, samePosition, type Position } from './matrix.ts';
import { optionValue, type Feature, type Option, type Puzzle } from './model.ts';

export type WidgetValue = number | string | readonly number[];

export interface WidgetFeature {
  readonly name: string;
  readonly kind: FeatureKind;
  readonly attribute: string | null;
  /** null where the field is hidden or holds the "?". */
  readonly values: readonly (readonly (WidgetValue | null)[])[];
}

export interface WidgetData {
  readonly level: number;
  readonly anchor: string;
  readonly question: Position;
  readonly hidden: readonly Position[];
  readonly features: readonly WidgetFeature[];
  readonly options: readonly Readonly<Record<string, WidgetValue>>[];
}

/** Values as puzzle files write them: names, lists of places or numbers. */
export function rawValue(kind: FeatureKind, value: number): WidgetValue {
  switch (kind.type) {
    case 'nominal':
      return kind.values[value] ?? value;
    case 'placeset':
      return toPlaces(value);
    case 'symbols':
      return toDigits(value, layoutOf(kind.layout).size);
    case 'ordinal':
    case 'cyclic':
    case 'sides':
      return value;
  }
}

function isConcealed(puzzle: Puzzle, position: Position): boolean {
  return samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position));
}

function widgetFeature(puzzle: Puzzle, feature: Feature): WidgetFeature {
  return {
    name: feature.name,
    kind: feature.kind,
    attribute: feature.attribute,
    values: mapMatrix(feature.values, (value, position) => (isConcealed(puzzle, position) ? null : rawValue(feature.kind, value))),
  };
}

function widgetOption(features: readonly Feature[], option: Option): Readonly<Record<string, WidgetValue>> {
  return Object.fromEntries(features.map((feature) => [feature.name, rawValue(feature.kind, optionValue(option, feature.name))]));
}

export function widgetData(puzzle: Puzzle): WidgetData {
  return {
    level: puzzle.level,
    anchor: puzzle.anchor,
    question: puzzle.question,
    hidden: puzzle.hidden,
    features: puzzle.features.map((feature) => widgetFeature(puzzle, feature)),
    options: puzzle.options.map((option) => widgetOption(puzzle.features, option)),
  };
}
