/**
 * Rules for side as sign: a field's value is its net count (plus side minus minus side), so field 3 is
 * the sum or a difference of fields 1 and 2, and equal elements on different sides cancel.
 */

import { FAMILIES } from './axes.ts';
import { SIDE_RULES } from './descriptionLength.ts';
import { inEveryScope, type LineRule } from './types.ts';

interface Operation {
  readonly family: 'sideSum' | 'sideDifference';
  readonly params: Readonly<Record<string, string>>;
  readonly descriptionLength: number;
  combine(a: number, b: number): number;
}

const OPERATIONS: readonly Operation[] = [
  { family: 'sideSum', params: {}, descriptionLength: SIDE_RULES.sum.descriptionLength, combine: (a, b) => a + b },
  { family: 'sideDifference', params: { order: 'firstMinusSecond' }, descriptionLength: SIDE_RULES.difference.descriptionLength, combine: (a, b) => a - b },
  { family: 'sideDifference', params: { order: 'secondMinusFirst' }, descriptionLength: SIDE_RULES.difference.descriptionLength, combine: (a, b) => b - a },
];

function sideRule(operation: Operation, swapSides: boolean): readonly LineRule[] {
  const compute = (first: number, second: number): number => {
    const result = operation.combine(first, second);
    return swapSides ? -result : result;
  };
  const spec = {
    family: operation.family,
    params: swapSides ? { ...operation.params, post: 'swap' } : operation.params,
    descriptionLength: operation.descriptionLength + (swapSides ? SIDE_RULES.swapSides.descriptionLength : 0),
    contributions: [FAMILIES[operation.family]],
    operation: 'invertible' as const,
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute });
}

export function sideRules(): readonly LineRule[] {
  return OPERATIONS.flatMap((operation) => [...sideRule(operation, false), ...sideRule(operation, true)]);
}
