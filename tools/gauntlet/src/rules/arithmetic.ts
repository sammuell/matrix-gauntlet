/** Arithmetic between fields on ordinal scales (counts, filled sectors); never the intended rule on size. */

import type { FeatureKind } from '../features.ts';
import { FAMILIES } from './axes.ts';
import { ARITHMETIC, linearDescriptionLength, MAX_OFFSET } from './descriptionLength.ts';
import { inEveryScope, type LineRule } from './types.ts';

const COEFFICIENTS = [-1, 0, 1] as const;

export function arithmeticRules(kind: FeatureKind): readonly LineRule[] {
  if (kind.type !== 'ordinal') return [];
  const offsets = Array.from({ length: 2 * MAX_OFFSET + 1 }, (_unused, index) => index - MAX_OFFSET);
  const sums = Array.from({ length: 3 * (kind.max - kind.min) + 1 }, (_unused, index) => 3 * kind.min + index);
  return [
    ...COEFFICIENTS.flatMap((a) => COEFFICIENTS.flatMap((b) => (a === 0 && b === 0 ? [] : offsets.flatMap((offset) => linear(a, b, offset))))),
    ...offsets.flatMap(absoluteDifference),
    ...sums.flatMap(constantSum),
  ];
}

/** Field 3 = a * field 1 + b * field 2 + offset. Invertible when field 1 or 2 can be solved for. */
function linear(a: number, b: number, offset: number): readonly LineRule[] {
  const compute = (first: number, second: number): number => a * first + b * second + offset;
  const spec = {
    family: 'linear',
    params: { a, b, offset },
    descriptionLength: linearDescriptionLength(a, b) + Math.abs(offset),
    contributions: [FAMILIES.linear],
    operation: a !== 0 && b !== 0 ? ('invertible' as const) : ('forwardOnly' as const),
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute });
}

function absoluteDifference(offset: number): readonly LineRule[] {
  const compute = (first: number, second: number): number => Math.abs(first - second) + offset;
  const spec = {
    family: 'absoluteDifference',
    params: { offset },
    descriptionLength: ARITHMETIC.absoluteDifference.descriptionLength + Math.abs(offset),
    contributions: [FAMILIES.absoluteDifference],
    operation: 'forwardOnly' as const,
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute });
}

function constantSum(sum: number): readonly LineRule[] {
  const spec = { family: 'constantSum', params: { sum }, ...ARITHMETIC.constantSum, contributions: [FAMILIES.constantSum], needsCompleteLine: true };
  return inEveryScope(spec, { holds: (a, b, c) => a + b + c === sum, third: (a, b) => sum - a - b });
}
