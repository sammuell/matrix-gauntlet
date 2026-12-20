/**
 * Rules on symbol values: per place, empty counts 0 and the two symbols count 1 and 2; field 3 is the
 * sum or a difference of fields 1 and 2, modulo 3 (1 + 2 = empty, 2 + 2 = 1).
 */

import { layoutOf, type LayoutName } from '../layouts.ts';
import { combineDigits, permuteDigits, SYMBOL_BASE } from '../symbols.ts';
import { FAMILIES } from './axes.ts';
import { SYMBOL_RULES } from './descriptionLength.ts';
import { inEveryScope, type LineRule } from './types.ts';

interface Operation {
  readonly params: Readonly<Record<string, string>>;
  readonly family: 'symbolSum' | 'symbolDifference';
  readonly descriptionLength: number;
  combine(a: number, b: number): number;
}

interface Transform {
  readonly name: string;
  apply(value: number): number;
  /** Where each place moves to: the identity for swapping symbols. */
  readonly target: readonly number[];
  /** What happens to one digit: swapping exchanges the symbols, a symmetry keeps them. */
  digit(value: number): number;
}

const rest = (value: number): number => ((value % SYMBOL_BASE) + SYMBOL_BASE) % SYMBOL_BASE;
const identityDigit = (digit: number): number => digit;

const OPERATIONS: readonly Operation[] = [
  { family: 'symbolSum', params: {}, descriptionLength: SYMBOL_RULES.sum.descriptionLength, combine: (a, b) => rest(a + b) },
  { family: 'symbolDifference', params: { order: 'firstMinusSecond' }, descriptionLength: SYMBOL_RULES.difference.descriptionLength, combine: (a, b) => rest(a - b) },
  { family: 'symbolDifference', params: { order: 'secondMinusFirst' }, descriptionLength: SYMBOL_RULES.difference.descriptionLength, combine: (a, b) => rest(b - a) },
];

function transformsOf(layout: LayoutName): readonly Transform[] {
  const { size, symmetries } = layoutOf(layout);
  const identity = Array.from({ length: size }, (_unused, place) => place);
  const swap: Transform = { name: 'swap', apply: (value) => combineDigits(value, 0, size, (digit) => rest(-digit)), target: identity, digit: (digit) => rest(-digit) };
  const moves = symmetries.map((symmetry): Transform => ({
    name: symmetry.name,
    apply: (value) => permuteDigits(value, symmetry.permutation),
    target: symmetry.permutation,
    digit: (digit) => digit,
  }));
  return [...moves, swap];
}

function symbolRule(operation: Operation, size: number, post: Transform | null): readonly LineRule[] {
  const compute = (first: number, second: number): number => {
    const result = combineDigits(first, second, size, operation.combine);
    return post === null ? result : post.apply(result);
  };
  const spec = {
    family: operation.family,
    params: post === null ? operation.params : { ...operation.params, post: post.name },
    descriptionLength: operation.descriptionLength + (post === null ? 0 : SYMBOL_RULES.postProcessing.descriptionLength),
    contributions: [FAMILIES[operation.family]],
    operation: 'invertible' as const,
  };
  const placeWise = {
    base: SYMBOL_BASE,
    places: size,
    // Place s of fields 1 and 2 decides place target[s] of field 3.
    groups: Array.from({ length: size }, (_unused, place) => [place, place, post?.target[place] ?? place] as const),
    holdsAt: (first: number, second: number, third: number) => (post?.digit ?? identityDigit)(operation.combine(first, second)) === third,
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute, placeWise });
}

export function symbolRules(layout: LayoutName): readonly LineRule[] {
  const size = layoutOf(layout).size;
  const posts: readonly (Transform | null)[] = [null, ...transformsOf(layout)];
  return OPERATIONS.flatMap((operation) => posts.flatMap((post) => symbolRule(operation, size, post)));
}
