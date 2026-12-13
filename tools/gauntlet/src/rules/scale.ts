/** Arithmetic on a feature's scale: plain numbers on ordinal scales, wrap-around on cyclic ones. */

import type { FeatureKind } from '../features.ts';

export type Wrap = (value: number) => number;

export function wrapFor(kind: FeatureKind): Wrap {
  if (kind.type !== 'cyclic') return (value) => value;
  const size = kind.size;
  return (value) => ((value % size) + size) % size;
}

export function signedSteps(max: number): readonly number[] {
  return Array.from({ length: max }, (_unused, index) => index + 1).flatMap((step) => [step, -step]);
}
