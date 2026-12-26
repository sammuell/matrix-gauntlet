/**
 * What makes a rule easy or hard to meet, as data: every family, axis value, carrier and scope has a level
 * (the first level on which it may appear), a group (the named kind of novelty it belongs to) and a difficulty.
 *
 * The rule level is the largest level over all contributions of a rule; the rule type is the group of the
 * contribution that wins it; the rule difficulty is the sum of the difficulties. All three are derived in
 * `summarize`. A carrier may weigh a value of an axis differently (`axisDifficulties`); there are no other
 * combination overrides.
 *
 * Levels are only an indication of approximate difficulty. The difficulties are hand-tuned guesses, not derived
 * from the levels, and are meant to replace the levels later.
 */

import { levelFrom, type Level } from '../level.ts';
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
  readonly difficulty: number;
  /** False for a rule that is never the intended one: it only serves as a counter-rule, never as a shortcut. */
  readonly toolkit: boolean;
}

interface Entry {
  readonly level: Level;
  readonly group: string;
  readonly difficulty: number;
  readonly toolkit?: false;
}

/** A carrier's entry for a family; on it, a value of an axis may weigh differently, keyed "axis=value". */
interface CarrierEntry extends Entry {
  readonly axisDifficulties?: Readonly<Record<string, number>>;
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
  return { source: 'axis', name: from.name, value: String(value), ...withToolkit(entryOf(from.values, value, from.name)) };
}

function withToolkit(entry: Entry): Omit<Contribution, 'source' | 'name' | 'value'> {
  return { level: entry.level, group: entry.group, difficulty: entry.difficulty, toolkit: entry.toolkit !== false };
}

/** The family itself: its own level, difficulty and the base group the type falls back to. */
export function familyContribution(family: string, level: Level, difficulty: number, group: string = family): Contribution {
  return { source: 'family', name: 'family', value: family, level, group, difficulty, toolkit: true };
}

/** Numeric values of an axis, e.g. the step sizes a family allows. */
export function numericValues(from: Axis): readonly number[] {
  return Object.keys(from.values).map(Number);
}

// ——— Families ———

/** Each family's own level and base group; the type falls back to the group when no axis or carrier is above it. */
export const FAMILIES = {
  constant: familyContribution('constant', 1, 1),
  latin: familyContribution('latin', 2, 2),
  distributeThree: familyContribution('distributeThree', 4, 4),
  allDifferent: familyContribution('allDifferent', 9, 9, 'wholeMatrix'),
  progression: familyContribution('progression', 1, 1),
  variableStep: familyContribution('variableStep', 7, 7),
  stepByLine: familyContribution('stepByLine', 5, 5),
  sequence: familyContribution('sequence', 9, 9),
  linear: familyContribution('linear', 5, 5, 'arithmetic'),
  absoluteDifference: familyContribution('absoluteDifference', 5, 5, 'arithmetic'),
  constantSum: familyContribution('constantSum', 5, 5, 'arithmetic'),
  symmetryStep: familyContribution('symmetryStep', 2, 2, 'symmetry'),
  inversion: familyContribution('inversion', 2, 2),
  symbolSum: familyContribution('symbolSum', 9, 8, 'symbolArithmetic'),
  symbolDifference: familyContribution('symbolDifference', 9, 9, 'symbolArithmetic'),
  sideSum: familyContribution('sideSum', 8, 7, 'sideAsSign'),
  sideDifference: familyContribution('sideDifference', 8, 8, 'sideAsSign'),
} as const;

// ——— Progression ———

/** Both directions (start follows from row and column) is level I; a free start per line is level IV. */
export const PROGRESSION_START = axis('start', {
  both: { level: 1, group: 'progression', difficulty: 0 },
  free: { level: 4, group: 'freeStart', difficulty: 3 },
});

/** Size of the step; the sign does not matter for the level. */
export const PROGRESSION_STEP = axis('step', {
  1: { level: 1, group: 'progression', difficulty: 0 },
  2: { level: 5, group: 'stepTwo', difficulty: 3 },
  3: { level: 6, group: 'stepThree', difficulty: 5 },
});

export const MAX_STEP = Math.max(...numericValues(PROGRESSION_STEP));

// ——— Set operations ———

const SET_GROUPS = {
  simple: { level: 5, group: 'simpleSet', difficulty: 4 },
  xorErasure: { level: 6, group: 'xorErasure', difficulty: 6 },
  nor: { level: 7, group: 'nor', difficulty: 7 },
  xnor: { level: 8, group: 'xnor', difficulty: 8 },
  /** NOT of one field: part of the toolkit, but only ever a counter-rule in practice. */
  notOperand: { level: 10, group: 'notOperand', difficulty: 10 },
  /** Operations that are never the intended rule: they only serve as counter-rules. */
  exotic: { level: 10, group: 'exoticSet', difficulty: 13, toolkit: false },
} as const satisfies Record<string, Entry>;

export const SET_OPERATION_ENTRIES: Readonly<Record<string, Entry>> = {
  empty: SET_GROUPS.exotic,
  nor: SET_GROUPS.nor,
  secondErasedByFirst: SET_GROUPS.xorErasure,
  notFirst: SET_GROUPS.notOperand,
  firstErasedBySecond: SET_GROUPS.xorErasure,
  notSecond: SET_GROUPS.notOperand,
  xor: SET_GROUPS.xorErasure,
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
  any: { level: 7, group: 'postProcessing', difficulty: 3 },
});

/** No contribution without a post-processing step; with one, its name is the value. */
export function postContributions(post: string | null): readonly Contribution[] {
  return post === null ? [] : [{ ...axisContribution(POST_PROCESSING, 'any'), value: post }];
}

// ——— Carriers ———

/**
 * Carriers on which a family appears later than its own level says. Progression ±1 in both directions is
 * level I, but on the number of corners of a shape it is level II.
 */
const CARRIER_ENTRIES: Readonly<Record<string, Readonly<Record<string, CarrierEntry>>>> = {
  corners: { progression: { level: 2, group: 'corners', difficulty: 1 } },
  /** The angle of a single shape: rotation is level II. */
  rotation: { progression: { level: 2, group: 'rotation', difficulty: 1 } },
  /** The position of one of two moving elements: movement is level IV. */
  movement: { progression: { level: 4, group: 'movement', difficulty: 3 } },
  /**
   * Strokes of a spiral end: step ±1 is level II; free start and step ±2 are already raised by their axes. An end is
   * read off one line, so both add less difficulty than on other features.
   */
  spiral: { progression: { level: 2, group: 'spiral', difficulty: 1, axisDifficulties: { 'start=free': 1, 'step=2': 1 } } },
  /** The first filled piece of a sector fill: a fill that turns is a rotation, level II. */
  sectorStart: { progression: { level: 2, group: 'rotation', difficulty: 1 } },
  /** The start ray of counted rays: rays that rotate, like a rotating sector fill. */
  rayStart: { progression: { level: 2, group: 'rotation', difficulty: 1 } },
};

/** A nominal feature with `empty` as one of its three values: Latin and Distribute Three are level V. */
const EMPTY_VALUE_ENTRIES: Readonly<Record<string, Entry>> = {
  latin: { level: 5, group: 'emptyValue', difficulty: 3 },
  distributeThree: { level: 5, group: 'emptyValue', difficulty: 3 },
};



function carrierContribution(name: string, entry: Entry): Contribution {
  return { source: 'carrier', name: 'carrier', value: name, ...withToolkit(entry) };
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

const axisKey = (contribution: Contribution): string => `${contribution.name}=${contribution.value}`;

/** The contributions of a rule with the difficulties its carrier gives the values of its axes. */
export function weighedOnCarrier(contributions: readonly Contribution[], family: string, attribute: string | null): readonly Contribution[] {
  const weights = attribute === null ? undefined : CARRIER_ENTRIES[attribute]?.[family]?.axisDifficulties;
  if (weights === undefined) return contributions;
  return contributions.map((contribution) => {
    const difficulty = contribution.source === 'axis' ? weights[axisKey(contribution)] : undefined;
    return difficulty === undefined ? contribution : { ...contribution, difficulty };
  });
}

// ——— Scope ———

/** Rules along diagonals are "rules over the whole matrix" (level IX). */
const SCOPE_ENTRIES: Readonly<Record<RuleScope, Entry>> = {
  row: { level: 1, group: 'row', difficulty: 0 },
  column: { level: 1, group: 'column', difficulty: 0 },
  diagonal: { level: 9, group: 'wholeMatrix', difficulty: 6 },
  antiDiagonal: { level: 9, group: 'wholeMatrix', difficulty: 6 },
  matrix: { level: 1, group: 'matrix', difficulty: 0 },
};

export function scopeContribution(scope: RuleScope): Contribution {
  return { source: 'scope', name: 'scope', value: scope, ...withToolkit(SCOPE_ENTRIES[scope]) };
}

// ——— Deriving level, type and difficulty ———

/** Contributions in declared order: family, axes, carrier, scope. */
export function inDeclaredOrder(contributions: readonly Contribution[]): readonly Contribution[] {
  return [...contributions].sort((a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source));
}

/** The winner is the first contribution with the largest level; with no contributions at all, level I. */
export function winnerOf(contributions: readonly Contribution[]): Contribution | undefined {
  return contributions.reduce<Contribution | undefined>((best, next) => (best === undefined || next.level > best.level ? next : best), undefined);
}

export interface Summary {
  readonly level: Level;
  readonly type: string;
  readonly difficulty: number;
  readonly toolkit: boolean;
}

export function summarize(contributions: readonly Contribution[]): Summary {
  const winner = winnerOf(contributions);
  return {
    level: levelFrom(winner?.level ?? 1),
    type: winner?.group ?? 'unknown',
    difficulty: contributions.reduce((sum, entry) => sum + entry.difficulty, 0),
    toolkit: contributions.every((entry) => entry.toolkit),
  };
}

// ——— Listing ———

/** One row of the table of weights: a contribution and what it applies to. */
export interface Row {
  readonly contribution: Contribution;
  /** The family a carrier applies to; null for everything else. */
  readonly appliesTo: string | null;
}

/** Every contribution the specs know, in declared order: families, axes, carriers, scopes. */
export function allRows(): readonly Row[] {
  const plain = (contribution: Contribution): Row => ({ contribution, appliesTo: null });
  const axes = [PROGRESSION_START, PROGRESSION_STEP, SET_OPERATION, POST_PROCESSING];
  const reweighed = Object.entries(CARRIER_ENTRIES).flatMap(([attribute, byFamily]) =>
    Object.keys(byFamily).flatMap((family) => {
      const listed = axes.flatMap((from) => Object.keys(from.values).map((value) => axisContribution(from, value)));
      const changed = weighedOnCarrier(listed, family, attribute).filter((contribution, index) => contribution !== listed[index]);
      return changed.map((contribution) => ({ contribution, appliesTo: `${family} on ${attribute}` }));
    }),
  );
  const carriers = [
    ...Object.entries(CARRIER_ENTRIES).flatMap(([attribute, byFamily]) =>
      Object.entries(byFamily).map(([family, entry]) => ({ contribution: carrierContribution(attribute, entry), appliesTo: family })),
    ),
    ...Object.entries(EMPTY_VALUE_ENTRIES).map(([family, entry]) => ({ contribution: carrierContribution(EMPTY_VALUE, entry), appliesTo: family })),
  ];
  return [
    ...Object.values(FAMILIES).map(plain),
    ...axes.flatMap((from) => Object.keys(from.values).map((value) => plain(axisContribution(from, value)))),
    ...reweighed,
    ...carriers,
    ...(Object.keys(SCOPE_ENTRIES) as RuleScope[]).map((scope) => plain(scopeContribution(scope))),
  ];
}
