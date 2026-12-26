/** Compact builders for puzzle files in tests. They produce raw JSON so the real loader is always used. */

import { loadPuzzle, type Puzzle } from '../src/model.ts';

export type RawValue = number | string | readonly number[];
export type RawMatrix = readonly [readonly [RawValue, RawValue, RawValue], readonly [RawValue, RawValue, RawValue], readonly [RawValue, RawValue, RawValue]];
export type RawKind =
  | { readonly type: 'nominal'; readonly values: readonly string[] }
  | { readonly type: 'ordinal'; readonly min: number; readonly max: number }
  | { readonly type: 'cyclic'; readonly size: number }
  | { readonly type: 'placeset'; readonly layout: string }
  | { readonly type: 'symbols'; readonly layout: string }
  | { readonly type: 'sides'; readonly capacity: number };

export interface RawFeature {
  readonly name: string;
  readonly kind: RawKind;
  readonly role: 'layer' | 'constant' | 'noise';
  readonly rule?: string;
  readonly attribute?: string;
  readonly variants?: number;
  readonly values: RawMatrix;
  readonly shapes?: readonly string[];
  readonly end?: string;
  readonly placement?: string;
}

export interface RawPuzzle {
  readonly level: number;
  readonly features: readonly RawFeature[];
  readonly hidden: readonly { readonly row: number; readonly column: number }[];
  readonly question: { readonly row: number; readonly column: number };
  readonly options: readonly Readonly<Record<string, RawValue>>[];
  readonly answer: number;
  readonly history?: unknown;
  readonly lineStyle?: string;
}

export const BOTTOM_RIGHT = { row: 2, column: 2 } as const;

export function ordinal(name: string, min: number, max: number, rule: string, values: RawMatrix): RawFeature {
  return { name, kind: { type: 'ordinal', min, max }, role: 'layer', rule, values };
}

export function nominal(name: string, names: readonly string[], rule: string, values: RawMatrix): RawFeature {
  return { name, kind: { type: 'nominal', values: names }, role: 'layer', rule, values };
}

export function placeset(name: string, layout: string, rule: string, values: RawMatrix): RawFeature {
  return { name, kind: { type: 'placeset', layout }, role: 'layer', rule, values };
}

export function cyclic(name: string, size: number, rule: string, values: RawMatrix): RawFeature {
  return { name, kind: { type: 'cyclic', size }, role: 'layer', rule, values };
}

/** A one-layer puzzle with the "?" at the bottom right and the given option values. */
export function singleLayer(feature: RawFeature, options: readonly RawValue[], answer: number, level = 4): RawPuzzle {
  return {
    level,
    features: [feature],
    hidden: [],
    question: BOTTOM_RIGHT,
    options: options.map((value) => ({ [feature.name]: value })),
    answer,
  };
}

export function build(raw: RawPuzzle): Puzzle {
  return loadPuzzle(JSON.parse(JSON.stringify(raw)));
}

/** Symbol values per place: 0 empty, 1 and 2 the two symbols; one list entry per place of the layout. */
export function symbols(name: string, layout: string, rule: string, values: RawMatrix): RawFeature {
  return { name, kind: { type: 'symbols', layout }, role: 'layer', rule, values };
}

/** Side as sign: the net count per field, elements on the plus side minus elements on the minus side. */
export function sides(name: string, capacity: number, rule: string, values: RawMatrix): RawFeature {
  return { name, kind: { type: 'sides', capacity }, role: 'layer', rule, values };
}
