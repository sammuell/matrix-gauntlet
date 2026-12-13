/**
 * The one place that defines what "obvious" means: the description length of every rule family, and the level
 * of the skill on which it first appears. Alternatives up to the intended rule's description length plus the margin count.
 *
 * Description lengths are hand-set units, not measured from the rule id: one unit per idea a person must state to
 * describe the rule. They add up (rule + scope + derived view + post-processing), and a shorter one is more obvious.
 */

import type { FeatureKind } from '../features.ts';
import type { Level } from '../levels.ts';
import type { ParamValue, RuleId, RuleScope } from './id.ts';

/** Diagonals are less obvious than rows and columns. */
export const SCOPE_EXTRA_DESCRIPTION_LENGTH: Readonly<Record<RuleScope, number>> = { row: 0, column: 0, diagonal: 2, antiDiagonal: 2, matrix: 0 };

/** Rules along diagonals are "rules over the whole matrix" (level IX). */
export const SCOPE_MIN_LEVEL: Readonly<Record<RuleScope, Level>> = { row: 1, column: 1, diagonal: 9, antiDiagonal: 9, matrix: 1 };

/** Counting instead of looking at the feature itself adds one step of abstraction. */
export const DERIVED_VIEW_DESCRIPTION_LENGTH = 1;

export const MAX_STEP = 3;
export const MAX_OFFSET = 3;

export const BASIC = {
  constant: { descriptionLength: 1, level: 1 },
  latin: { descriptionLength: 2, level: 2 },
  distributeThree: { descriptionLength: 3, level: 4 },
  allDifferent: { descriptionLength: 4, level: 9 },
} as const;

/** Progressions get one longer for every step beyond ±1. */
export const PROGRESSION = {
  bothDirections: { descriptionLength: 1 },
  freeStart: { descriptionLength: 2 },
  stepByLine: { descriptionLength: 4, level: 5 },
  variableStep: { descriptionLength: 4, level: 7 },
  sequence: { descriptionLength: 5, level: 9 },
} as const;

/**
 * Features on which a rule family appears later than its own level says. Progression ±1 in both
 * directions is level I, but on the number of corners of a shape it is level II (SKILL.md, section "Levels").
 */
export const ATTRIBUTE_MIN_LEVEL: Readonly<Record<string, Readonly<Record<string, Level>>>> = {
  corners: { progression: 2 },
  /** The angle of a single shape: rotation is level II (references/rules.md, card "Rotation and mirroring"). */
  rotation: { progression: 2 },
  /** The position of one of two moving elements: movement is level IV (card "Movement"). */
  movement: { progression: 4 },
};

/** Strokes of a spiral end: step ±1 level II, free start level IV, step ±2 level V (card "Build-up and break-down"). */
// TODO: a spiral with two ends is not recognized. Each end is a feature of its own with the attribute
// `spiral`, rated alone, so two ends with step ±1 count as level II, though the card puts them on level IV
// (same direction) or V (different directions). Needs a way to tie the two ends of one spiral together.
const SPIRAL = 'spiral';
const SPIRAL_LEVELS = { bothDirections: 2, freeStart: 4, stepTwo: 5 } as const;
export const MAX_SPIRAL_STEP = 2;

function spiralLevel(params: Readonly<Record<string, ParamValue>>, level: Level): Level {
  const steps = ['step', 'across', 'down'].map((key) => params[key]).filter((value): value is number => typeof value === 'number');
  const size = Math.max(...steps.map(Math.abs));
  if (size > MAX_SPIRAL_STEP) return level;
  if (size === MAX_SPIRAL_STEP) return SPIRAL_LEVELS.stepTwo;
  return params['start'] === 'free' ? SPIRAL_LEVELS.freeStart : SPIRAL_LEVELS.bothDirections;
}

/**
 * A nominal feature with this value has an empty field as one of its three values. Latin and
 * Distribute Three with an empty value are level V (references/rules.md, card "Latin and Distribute
 * Three").
 */
export const EMPTY_VALUE = 'empty';
export const EMPTY_VALUE_MIN_LEVEL: Readonly<Record<string, Level>> = { latin: 5, distributeThree: 5 };

/** The level of a rule of this family on a feature of this kind, raised when one of its values is empty. */
export function levelOnKind(family: string, level: Level, kind: FeatureKind): Level {
  if (kind.type !== 'nominal' || !kind.values.includes(EMPTY_VALUE) || kind.usesEmpty === false) return level;
  const minimum = EMPTY_VALUE_MIN_LEVEL[family];
  return minimum === undefined || minimum <= level ? level : minimum;
}

/** The level of a rule on a feature with this attribute. */
export function levelOnAttribute(id: RuleId, level: Level, attribute: string | null): Level {
  const family = id.family;
  if (attribute === SPIRAL && family === 'progression') return spiralLevel(id.params, level);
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
  absoluteDifference: { descriptionLength: 3, level: 5 },
  constantSum: { descriptionLength: 3, level: 5 },
  linearLevel: 5,
} as const;

/** Description length of field 3 = a * field 1 + b * field 2 by coefficients; the offset adds its size. */
export function linearDescriptionLength(a: number, b: number): number {
  if (a === 1 && b === 1) return 2;
  if (a + b === 0) return 3;
  if (a === 0 || b === 0) return a + b > 0 ? 3 : 5;
  return 5;
}

export const SET_RULES = {
  symmetryStep: { descriptionLength: 2, level: 2 },
  inversion: { descriptionLength: 2, level: 2 },
  postProcessing: { descriptionLength: 2, level: 7 },
} as const;

/** Arithmetic with symbol values per place, modulo 3 (level IX). */
export const SYMBOL_RULES = {
  sum: { descriptionLength: 3, level: 9 },
  difference: { descriptionLength: 4, level: 9 },
  postProcessing: { descriptionLength: 2 },
} as const;

/** Side as sign: elements count plus on one side and minus on the other (level VIII). */
export const SIDE_RULES = {
  sum: { descriptionLength: 3, level: 8 },
  difference: { descriptionLength: 4, level: 8 },
  swapSides: { descriptionLength: 2 },
} as const;
