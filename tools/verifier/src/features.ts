/** Kinds of features and their values. Every value is an integer: an index, a level or a bit mask. */

import { popcount } from './bits.ts';
import { layoutOf, type LayoutName } from './layouts.ts';

export type FeatureKind =
  | { readonly type: 'nominal'; readonly values: readonly string[] }
  | { readonly type: 'ordinal'; readonly min: number; readonly max: number }
  | { readonly type: 'cyclic'; readonly size: number }
  | { readonly type: 'placeset'; readonly layout: LayoutName };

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
      return Math.abs(a - b);
    case 'cyclic':
      return cyclicDistance(kind.size, a, b);
    case 'placeset':
      return popcount(a ^ b);
  }
}

function cyclicDistance(size: number, a: number, b: number): number {
  const forward = (((a - b) % size) + size) % size;
  return Math.min(forward, size - forward);
}

function range(first: number, last: number): readonly number[] {
  return Array.from({ length: Math.max(0, last - first + 1) }, (_unused, offset) => first + offset);
}
