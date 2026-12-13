/**
 * The one place that defines what "obvious" means: the description length of every rule family. Levels and
 * groups live in axes.ts. Alternatives up to the intended rule's description length plus the margin count.
 *
 * Description lengths are hand-set units, not measured from the rule id: one unit per idea a person must state to
 * describe the rule. They add up (rule + scope + derived view + post-processing), and a shorter one is more obvious.
 */

import type { RuleScope } from './id.ts';

/** Diagonals are less obvious than rows and columns. */
export const SCOPE_EXTRA_DESCRIPTION_LENGTH: Readonly<Record<RuleScope, number>> = { row: 0, column: 0, diagonal: 2, antiDiagonal: 2, matrix: 0 };

/** Counting instead of looking at the feature itself adds one step of abstraction. */
export const DERIVED_VIEW_DESCRIPTION_LENGTH = 1;

export const MAX_OFFSET = 3;

export const BASIC = {
  constant: { descriptionLength: 1 },
  latin: { descriptionLength: 2 },
  distributeThree: { descriptionLength: 3 },
  allDifferent: { descriptionLength: 4 },
} as const;

/** Progressions get one longer for every step beyond ±1. */
export const PROGRESSION = {
  bothDirections: { descriptionLength: 1 },
  freeStart: { descriptionLength: 2 },
  stepByLine: { descriptionLength: 4 },
  variableStep: { descriptionLength: 4 },
  sequence: { descriptionLength: 5 },
} as const;

export const MAX_SPIRAL_STEP = 2;

/** A nominal feature with this value has an empty field as one of its three values. */
export const EMPTY_VALUE = 'empty';

export const ARITHMETIC = {
  absoluteDifference: { descriptionLength: 3 },
  constantSum: { descriptionLength: 3 },
} as const;

/** Description length of field 3 = a * field 1 + b * field 2 by coefficients; the offset adds its size. */
export function linearDescriptionLength(a: number, b: number): number {
  if (a === 1 && b === 1) return 2;
  if (a + b === 0) return 3;
  if (a === 0 || b === 0) return a + b > 0 ? 3 : 5;
  return 5;
}

export const SET_RULES = {
  symmetryStep: { descriptionLength: 2 },
  inversion: { descriptionLength: 2 },
  postProcessing: { descriptionLength: 2 },
} as const;

/** Arithmetic with symbol values per place, modulo 3 (level IX). */
export const SYMBOL_RULES = {
  sum: { descriptionLength: 3 },
  difference: { descriptionLength: 4 },
  postProcessing: { descriptionLength: 2 },
} as const;

/** Side as sign: elements count plus on one side and minus on the other (level VIII). */
export const SIDE_RULES = {
  sum: { descriptionLength: 3 },
  difference: { descriptionLength: 4 },
  swapSides: { descriptionLength: 2 },
} as const;
