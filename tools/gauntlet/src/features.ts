/** Kinds of features and their values. Every value is an integer: an index, a level or a bit mask. */

import { popcount, toPlaces } from './bits.ts';
import { layoutOf, type LayoutName } from './layouts.ts';
import { symbolDomainSize, toDigits } from './symbols.ts';

export type FeatureKind =
  /** usesEmpty: whether the matrix shows the value `empty`; set by the parser, absent means it may. */
  | { readonly type: 'nominal'; readonly values: readonly string[]; readonly usesEmpty?: boolean }
  | { readonly type: 'ordinal'; readonly min: number; readonly max: number }
  | { readonly type: 'cyclic'; readonly size: number }
  | { readonly type: 'placeset'; readonly layout: LayoutName }
  | { readonly type: 'symbols'; readonly layout: LayoutName }
  /** Side as sign: elements on the plus side minus those on the minus side, at most capacity per side. */
  | { readonly type: 'sides'; readonly capacity: number };

export function domainOf(kind: FeatureKind): readonly number[] {
  switch (kind.type) {
    case 'nominal':
      return range(0, kind.values.length - 1);
    case 'ordinal':
      return range(kind.min, kind.max);
    case 'cyclic':
      return range(0, kind.size - 1);
    case 'placeset':
      return range(0, 2 ** layoutOf(kind.layout).size - 1);
    case 'symbols':
      return range(0, symbolDomainSize(layoutOf(kind.layout).size) - 1);
    case 'sides':
      return range(-kind.capacity, kind.capacity);
  }
}

export function isInDomain(kind: FeatureKind, value: number): boolean {
  const domain = domainOf(kind);
  const first = domain[0];
  const last = domain[domain.length - 1];
  return Number.isInteger(value) && first !== undefined && last !== undefined && value >= first && value <= last;
}

export function distance(kind: FeatureKind, a: number, b: number): number {
  switch (kind.type) {
    case 'nominal':
      return a === b ? 0 : 1;
    case 'ordinal':
    case 'sides':
      return Math.abs(a - b);
    case 'cyclic':
      return cyclicDistance(kind.size, a, b);
    case 'placeset':
      return popcount(a ^ b);
    case 'symbols': {
      const size = layoutOf(kind.layout).size;
      const second = toDigits(b, size);
      return toDigits(a, size).filter((digit, place) => digit !== second[place]).length;
    }
  }
}

function cyclicDistance(size: number, a: number, b: number): number {
  const forward = (((a - b) % size) + size) % size;
  return Math.min(forward, size - forward);
}

/** Domains are asked for in every line search, so each range is built once and shared, frozen. */
const RANGES = new Map<string, readonly number[]>();

function range(first: number, last: number): readonly number[] {
  const key = `${first}:${last}`;
  const known = RANGES.get(key);
  if (known !== undefined) return known;
  const built = Object.freeze(Array.from({ length: Math.max(0, last - first + 1) }, (_unused, offset) => first + offset));
  RANGES.set(key, built);
  return built;
}

/** A value as people read it: the name, the list of places, or the number. */
export function formatValue(kind: FeatureKind, value: number): string {
  switch (kind.type) {
    case 'nominal':
      return kind.values[value] ?? String(value);
    case 'placeset':
      return `{${toPlaces(value).join(',')}}`;
    case 'symbols':
      return `[${toDigits(value, layoutOf(kind.layout).size).join(',')}]`;
    case 'sides':
      return value > 0 ? `+${value}` : String(value);
    case 'ordinal':
    case 'cyclic':
      return String(value);
  }
}

/** The allowed values in words, for messages. */
export function describeDomain(kind: FeatureKind): string {
  switch (kind.type) {
    case 'nominal':
      return kind.values.join(', ');
    case 'placeset':
      return `places 0–${layoutOf(kind.layout).size - 1}`;
    case 'symbols':
      return `0, 1 or 2 on each of ${layoutOf(kind.layout).size} places`;
    case 'sides':
      return `-${kind.capacity}–+${kind.capacity}`;
    case 'ordinal':
      return `${kind.min}–${kind.max}`;
    case 'cyclic':
      return `0–${kind.size - 1}`;
  }
}
