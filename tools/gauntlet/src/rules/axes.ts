/**
 * What makes a rule easy or hard to meet, as data: every family, axis value, carrier and scope has a level
 * (the first level on which it may appear) and a group (the named kind of novelty it belongs to).
 *
 * The rule level is the largest level over all contributions of a rule; the rule type is the group of the
 * contribution that wins it. Both are derived in `deriveLevelAndType`; there are no combination overrides.
 */

import { levelFrom, type Level } from '../levels.ts';
import type { FeatureKind } from '../features.ts';
import type { ParamValue, RuleScope } from './id.ts';
import { EMPTY_VALUE } from './descriptionLength.ts';

/** Declared order of the sources; a tie in level goes to the earlier source. */
const SOURCE_ORDER = ['family', 'axis', 'carrier', 'scope'] as const;
export type ContributionSource = (typeof SOURCE_ORDER)[number];

export interface Contribution {
  readonly source: ContributionSource;
  readonly name: string;
  readonly value: string;
  readonly level: Level;
  readonly group: string;
}

interface Entry {
  readonly level: Level;
  readonly group: string;
}

export interface Axis {
  readonly name: string;
  readonly values: Readonly<Record<string, Entry>>;
}

export function axis(name: string, values: Readonly<Record<string, Entry>>): Axis {
  return { name, values };
}

function entryOf(axisOrTable: Readonly<Record<string, Entry>>, value: ParamValue, name: string): Entry {
  const entry = axisOrTable[String(value)];
  if (entry === undefined) throw new RangeError(`No ${name} value ${String(value)}`);
  return entry;
}

export function axisContribution(from: Axis, value: ParamValue): Contribution {
  return { source: 'axis', name: from.name, value: String(value), ...entryOf(from.values, value, from.name) };
}

/** The family itself: its own level and the base group the type falls back to. */
export function familyContribution(family: string, level: Level, group: string = family): Contribution {
  return { source: 'family', name: 'family', value: family, level, group };
}

/** Numeric values of an axis, e.g. the step sizes a family allows. */
export function numericValues(from: Axis): readonly number[] {
  return Object.keys(from.values).map(Number);
}

// ——— Families ———

/** Each family's own level and base group; the type falls back to the group when no axis or carrier is above it. */
export const FAMILIES = {
  constant: familyContribution('constant', 1),
  latin: familyContribution('latin', 2),
  distributeThree: familyContribution('distributeThree', 4),
  allDifferent: familyContribution('allDifferent', 9, 'wholeMatrix'),
  progression: familyContribution('progression', 1),
  variableStep: familyContribution('variableStep', 7),
  stepByLine: familyContribution('stepByLine', 5),
  sequence: familyContribution('sequence', 9),
  linear: familyContribution('linear', 5, 'arithmetic'),
  absoluteDifference: familyContribution('absoluteDifference', 5, 'arithmetic'),
  constantSum: familyContribution('constantSum', 5, 'arithmetic'),
  symmetryStep: familyContribution('symmetryStep', 2, 'symmetry'),
  inversion: familyContribution('inversion', 2),
  /** The operation and the post-processing set the level; the family alone is level I. */
  setOperation: familyContribution('setOperation', 1),
  symbolSum: familyContribution('symbolSum', 9, 'symbolArithmetic'),
  symbolDifference: familyContribution('symbolDifference', 9, 'symbolArithmetic'),
  sideSum: familyContribution('sideSum', 8, 'sideAsSign'),
  sideDifference: familyContribution('sideDifference', 8, 'sideAsSign'),
} as const;

// ——— Progression ———

/** Both directions (start follows from row and column) is level I; a free start per line is level IV. */
export const PROGRESSION_START = axis('start', {
  both: { level: 1, group: 'progression' },
  free: { level: 4, group: 'freeStart' },
});

/** Size of the step; the sign does not matter for the level. */
export const PROGRESSION_STEP = axis('step', {
  1: { level: 1, group: 'progression' },
  2: { level: 5, group: 'stepTwo' },
  3: { level: 6, group: 'stepThree' },
});

export const MAX_STEP = Math.max(...numericValues(PROGRESSION_STEP));

// ——— Set operations ———

const SET_GROUPS = {
  simple: { level: 5, group: 'simpleSet' },
  xorDifference: { level: 6, group: 'xorDifference' },
  nor: { level: 7, group: 'nor' },
  xnor: { level: 8, group: 'xnor' },
  /** Operations that are never the intended rule: they only serve as counter-rules (level X). */
  exotic: { level: 10, group: 'exoticSet' },
} as const;

export const SET_OPERATION_ENTRIES: Readonly<Record<string, Entry>> = {
  empty: SET_GROUPS.exotic,
  nor: SET_GROUPS.nor,
  secondMinusFirst: SET_GROUPS.xorDifference,
  notFirst: SET_GROUPS.exotic,
  firstMinusSecond: SET_GROUPS.xorDifference,
  notSecond: SET_GROUPS.exotic,
  xor: SET_GROUPS.xorDifference,
  nand: SET_GROUPS.exotic,
  and: SET_GROUPS.simple,
  xnor: SET_GROUPS.xnor,
  second: SET_GROUPS.exotic,
  firstImpliesSecond: SET_GROUPS.exotic,
  first: SET_GROUPS.exotic,
  secondImpliesFirst: SET_GROUPS.exotic,
  or: SET_GROUPS.simple,
  full: SET_GROUPS.exotic,
};

export const SET_OPERATION = axis('op', SET_OPERATION_ENTRIES);

/** Applying a step after the operation, e.g. mirroring; any transform counts alike. */
export const POST_PROCESSING = axis('post', {
  none: { level: 1, group: 'postProcessing' },
  some: { level: 7, group: 'postProcessing' },
});

export function postContribution(post: string | null): Contribution {
  return axisContribution(POST_PROCESSING, post === null ? 'none' : 'some');
}

// ——— Carriers ———

/**
 * Carriers on which a family appears later than its own level says. Progression ±1 in both directions is
 * level I, but on the number of corners of a shape it is level II.
 */
const CARRIER_ENTRIES: Readonly<Record<string, Readonly<Record<string, Entry>>>> = {
  corners: { progression: { level: 2, group: 'corners' } },
  /** The angle of a single shape: rotation is level II. */
  rotation: { progression: { level: 2, group: 'rotation' } },
  /** The position of one of two moving elements: movement is level IV. */
  movement: { progression: { level: 4, group: 'movement' } },
  /** Strokes of a spiral end: step ±1 is level II; free start and step ±2 are already raised by their axes. */
  spiral: { progression: { level: 2, group: 'spiral' } },
};

/** A nominal feature with `empty` as one of its three values: Latin and Distribute Three are level V. */
const EMPTY_VALUE_ENTRIES: Readonly<Record<string, Entry>> = {
  latin: { level: 5, group: 'emptyValue' },
  distributeThree: { level: 5, group: 'emptyValue' },
};

function carrierContribution(name: string, entry: Entry): Contribution {
  return { source: 'carrier', name: 'carrier', value: name, ...entry };
}

/** What the carrier of a feature adds to the rule of this family on it; nothing for most. */
export function carrierContributions(family: string, kind: FeatureKind, attribute: string | null): readonly Contribution[] {
  const found: Contribution[] = [];
  const entry = attribute === null ? undefined : CARRIER_ENTRIES[attribute]?.[family];
  if (attribute !== null && entry !== undefined) found.push(carrierContribution(attribute, entry));
  const usesEmpty = kind.type === 'nominal' && kind.values.includes(EMPTY_VALUE) && kind.usesEmpty !== false;
  const emptyEntry = usesEmpty ? EMPTY_VALUE_ENTRIES[family] : undefined;
  if (emptyEntry !== undefined) found.push(carrierContribution(EMPTY_VALUE, emptyEntry));
  return found;
}

// ——— Scope ———

/** Rules along diagonals are "rules over the whole matrix" (level IX). */
const SCOPE_ENTRIES: Readonly<Record<RuleScope, Entry>> = {
  row: { level: 1, group: 'row' },
  column: { level: 1, group: 'column' },
  diagonal: { level: 9, group: 'wholeMatrix' },
  antiDiagonal: { level: 9, group: 'wholeMatrix' },
  matrix: { level: 1, group: 'matrix' },
};

export function scopeContribution(scope: RuleScope): Contribution {
  return { source: 'scope', name: 'scope', value: scope, ...SCOPE_ENTRIES[scope] };
}

// ——— Deriving level and type ———

/** Contributions in declared order: family, axes, carrier, scope. */
export function inDeclaredOrder(contributions: readonly Contribution[]): readonly Contribution[] {
  return [...contributions].sort((a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source));
}

/** The winner is the first contribution with the largest level; with no contributions at all, level I. */
export function winnerOf(contributions: readonly Contribution[]): Contribution | undefined {
  return contributions.reduce<Contribution | undefined>((best, next) => (best === undefined || next.level > best.level ? next : best), undefined);
}

export function deriveLevelAndType(contributions: readonly Contribution[]): { readonly level: Level; readonly type: string } {
  const winner = winnerOf(contributions);
  return { level: levelFrom(winner?.level ?? 1), type: winner?.group ?? 'unknown' };
}
