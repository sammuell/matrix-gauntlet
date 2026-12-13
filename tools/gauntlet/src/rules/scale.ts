/** Arithmetic on a feature's scale: plain numbers on ordinal scales, wrap-around on cyclic ones. */

import type { FeatureKind } from '../features.ts';

export type Wrap = (value: number) => number;

export function wrapFor(kind: FeatureKind): Wrap {
  if (kind.type !== 'cyclic') return (value) => value;
  const size = kind.size;
  return (value) => ((value % size) + size) % size;
}

/** Every size with both signs, in the order of the sizes: 1, -1, 2, -2, … */
export function signedSteps(sizes: readonly number[]): readonly number[] {
  return sizes.flatMap((size) => [size, -size]);
}
