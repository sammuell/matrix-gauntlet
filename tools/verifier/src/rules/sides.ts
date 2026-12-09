/**
 * Rules for side as sign: a field's value is its net count (plus side minus minus side), so field 3 is
 * the sum or a difference of fields 1 and 2, and equal elements on different sides cancel.
 */

import { SIDE_RULES } from './costs.ts';
import { inEveryScope, type LineRule } from './types.ts';

interface Operation {
  readonly family: string;
  readonly params: Readonly<Record<string, string>>;
  readonly cost: number;
  combine(a: number, b: number): number;
}

const OPERATIONS: readonly Operation[] = [
  { family: 'sideSum', params: {}, cost: SIDE_RULES.sum.cost, combine: (a, b) => a + b },
  { family: 'sideDifference', params: { order: 'firstMinusSecond' }, cost: SIDE_RULES.difference.cost, combine: (a, b) => a - b },
  { family: 'sideDifference', params: { order: 'secondMinusFirst' }, cost: SIDE_RULES.difference.cost, combine: (a, b) => b - a },
];

function sideRule(operation: Operation, swapSides: boolean): readonly LineRule[] {
  const compute = (first: number, second: number): number => {
    const result = operation.combine(first, second);
    return swapSides ? -result : result;
  };
  const spec = {
    family: operation.family,
    params: swapSides ? { ...operation.params, post: 'swap' } : operation.params,
    cost: operation.cost + (swapSides ? SIDE_RULES.swapSides.cost : 0),
    level: SIDE_RULES.sum.level,
    operation: 'invertible' as const,
  };
  return inEveryScope(spec, (first, second, third) => compute(first, second) === third, compute);
}

export function sideRules(): readonly LineRule[] {
  return OPERATIONS.flatMap((operation) => [...sideRule(operation, false), ...sideRule(operation, true)]);
}
