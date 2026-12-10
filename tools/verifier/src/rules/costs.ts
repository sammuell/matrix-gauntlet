/**
 * The one place that defines what "obvious" means: the cost of every rule family, and the level of the
 * skill on which it first appears. Alternatives up to the intended rule's cost plus the margin count.
 */

import type { Level } from '../levels.ts';
import type { RuleScope } from './id.ts';

/** Diagonals are less obvious than rows and columns. */
export const SCOPE_EXTRA_COST: Readonly<Record<RuleScope, number>> = { row: 0, column: 0, diagonal: 2, antiDiagonal: 2, matrix: 0 };

/** Rules along diagonals are "rules over the whole matrix" (level IX). */
export const SCOPE_MIN_LEVEL: Readonly<Record<RuleScope, Level>> = { row: 1, column: 1, diagonal: 9, antiDiagonal: 9, matrix: 1 };

/** Counting instead of looking at the feature itself costs one step of abstraction. */
export const DERIVED_VIEW_COST = 1;

export const MAX_STEP = 3;
export const MAX_OFFSET = 3;

export const BASIC = {
  constant: { cost: 1, level: 1 },
  latin: { cost: 2, level: 2 },
  distributeThree: { cost: 3, level: 4 },
  allDifferent: { cost: 4, level: 9 },
} as const;

/** Progressions cost one more for every step beyond ±1. */
export const PROGRESSION = {
  bothDirections: { cost: 1 },
  freeStart: { cost: 2 },
  stepByLine: { cost: 4, level: 5 },
  variableStep: { cost: 4, level: 7 },
  sequence: { cost: 5, level: 9 },
} as const;

/**
 * Features on which a rule family appears later than its own level says. Progression ±1 in both
 * directions is level I, but on the number of corners of a shape it is level II (section "Difficulty").
 */
export const ATTRIBUTE_MIN_LEVEL: Readonly<Record<string, Readonly<Record<string, Level>>>> = {
  corners: { progression: 2 },
};

/** The level of a rule of this family on a feature with this attribute. */
export function levelOnAttribute(family: string, level: Level, attribute: string | null): Level {
  const minimum = attribute === null ? undefined : ATTRIBUTE_MIN_LEVEL[attribute]?.[family];
  return minimum === undefined || minimum <= level ? level : minimum;
}

export function progressionLevel(step: number, freeStart: boolean): Level {
  const size = Math.abs(step);
  if (size >= 3) return 6;
  if (size === 2) return 5;
  return freeStart ? 4 : 1;
}

export const ARITHMETIC = {
  absoluteDifference: { cost: 3, level: 5 },
  constantSum: { cost: 3, level: 5 },
  linearLevel: 5,
} as const;

/** Cost of field 3 = a * field 1 + b * field 2 by coefficients; the offset adds its size. */
export function linearCost(a: number, b: number): number {
  if (a === 1 && b === 1) return 2;
  if (a + b === 0) return 3;
  if (a === 0 || b === 0) return a + b > 0 ? 3 : 5;
  return 5;
}

export const SET_RULES = {
  symmetryStep: { cost: 2, level: 2 },
  inversion: { cost: 2, level: 2 },
  postProcessing: { cost: 2, level: 7 },
} as const;

/** Arithmetic with symbol values per place, modulo 3 (level IX). */
export const SYMBOL_RULES = {
  sum: { cost: 3, level: 9 },
  difference: { cost: 4, level: 9 },
  postProcessing: { cost: 2 },
} as const;

/** Side as sign: elements count plus on one side and minus on the other (level VIII). */
export const SIDE_RULES = {
  sum: { cost: 3, level: 8 },
  difference: { cost: 4, level: 8 },
  swapSides: { cost: 2 },
} as const;
