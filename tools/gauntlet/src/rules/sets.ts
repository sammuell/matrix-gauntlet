/** Rules on place sets: all sixteen boolean functions per place, symmetries and complements. */

import { complement, fullMask, permute } from '../bits.ts';
import { layoutOf, type LayoutName, type Symmetry } from '../layouts.ts';
import { axisContribution, FAMILIES, postContributions, SET_OPERATION } from './axes.ts';
import { SET_RULES } from './descriptionLength.ts';
import { inEveryScope, type LineRule, type OperationKind } from './types.ts';

/**
 * Operations by truth table: bit (2 * x + y) of the table is the result for a place that is
 * occupied (1) or empty (0) in field 1 (x) and field 2 (y).
 */
export const SET_OPERATIONS = [
  { name: 'empty', table: 0b0000, descriptionLength: 6 },
  { name: 'nor', table: 0b0001, descriptionLength: 3 },
  { name: 'secondErasedByFirst', table: 0b0010, descriptionLength: 3 },
  { name: 'notFirst', table: 0b0011, descriptionLength: 5 },
  { name: 'firstErasedBySecond', table: 0b0100, descriptionLength: 2 },
  { name: 'notSecond', table: 0b0101, descriptionLength: 5 },
  { name: 'xor', table: 0b0110, descriptionLength: 2 },
  { name: 'nand', table: 0b0111, descriptionLength: 4 },
  { name: 'and', table: 0b1000, descriptionLength: 1 },
  { name: 'xnor', table: 0b1001, descriptionLength: 3 },
  { name: 'second', table: 0b1010, descriptionLength: 5 },
  { name: 'firstImpliesSecond', table: 0b1011, descriptionLength: 5 },
  { name: 'first', table: 0b1100, descriptionLength: 5 },
  { name: 'secondImpliesFirst', table: 0b1101, descriptionLength: 5 },
  { name: 'or', table: 0b1110, descriptionLength: 1 },
  { name: 'full', table: 0b1111, descriptionLength: 6 },
] as const satisfies readonly { name: string; table: number; descriptionLength: number }[];

export type SetOperationName = (typeof SET_OPERATIONS)[number]['name'];
type SetOperation = (typeof SET_OPERATIONS)[number];

/** A post-processing step: a symmetry of the layout, or swapping occupied and empty places. */
interface Transform {
  readonly name: string;
  apply(mask: number): number;
  /** Where each place moves to: the identity for the complement. */
  readonly target: readonly number[];
  /** True for the complement, which swaps occupied and empty instead of moving places. */
  readonly inverts: boolean;
}

const SET_BASE = 2;

function tableBit(table: number, first: boolean, second: boolean): boolean {
  return ((table >> ((first ? 2 : 0) + (second ? 1 : 0))) & 1) === 1;
}

/** True when the operation fills places that are empty in both fields, so all places must be visible. */
export function fillsEmptyPlaces(name: string): boolean {
  const operation = SET_OPERATIONS.find((candidate) => candidate.name === name);
  return operation !== undefined && tableBit(operation.table, false, false);
}

export function applySetOperation(name: SetOperationName, first: number, second: number, size: number): number {
  const operation = SET_OPERATIONS.find((candidate) => candidate.name === name);
  if (operation === undefined) throw new RangeError(`Unknown set operation ${name}`);
  return applyTable(operation.table, first, second, size);
}

/** The table has one bit per combination of "in first" and "in second"; this runs once per tried case, so no allocation. */
function applyTable(table: number, first: number, second: number, size: number): number {
  const notFirst = complement(first, size);
  const notSecond = complement(second, size);
  let mask = 0;
  if ((table & 1) === 1) mask |= notFirst & notSecond;
  if ((table & 2) === 2) mask |= notFirst & second;
  if ((table & 4) === 4) mask |= first & notSecond;
  if ((table & 8) === 8) mask |= first & second;
  return mask & fullMask(size);
}

/** Field 1 follows from fields 2 and 3 when, for each value of field 2, flipping field 1 flips the result. */
function operationKind(table: number): OperationKind {
  const flipsWith = (second: boolean): boolean => tableBit(table, false, second) !== tableBit(table, true, second);
  const flipsWithSecond = (first: boolean): boolean => tableBit(table, first, false) !== tableBit(table, first, true);
  const invertible = flipsWith(false) && flipsWith(true) && flipsWithSecond(false) && flipsWithSecond(true);
  return invertible ? 'invertible' : 'forwardOnly';
}

function transformsOf(layout: LayoutName): readonly Transform[] {
  const size = layoutOf(layout).size;
  const symmetries = layoutOf(layout).symmetries.map((symmetry: Symmetry): Transform => ({
    name: symmetry.name,
    apply: (mask) => permute(mask, symmetry.permutation),
    target: symmetry.permutation,
    inverts: false,
  }));
  const identity = Array.from({ length: size }, (_unused, place) => place);
  return [...symmetries, { name: 'complement', apply: (mask) => complement(mask, size), target: identity, inverts: true }];
}

/** Place s of fields 1 and 2 decides place target[s] of field 3. */
function operationGroups(size: number, post: Transform | null): readonly (readonly [number, number, number])[] {
  return Array.from({ length: size }, (_unused, place) => [place, place, post?.target[place] ?? place] as const);
}

/** Place s of field 1 moves to target[s] in field 2 and on to target[target[s]] in field 3. */
function stepGroups(transform: Transform): readonly (readonly [number, number, number])[] {
  return transform.target.map((place, start) => [start, place, transform.target[place] ?? place] as const);
}

export function setRules(layout: LayoutName): readonly LineRule[] {
  const size = layoutOf(layout).size;
  const transforms = transformsOf(layout);
  return [
    ...SET_OPERATIONS.flatMap((operation) => setOperation(operation, size, null)),
    ...SET_OPERATIONS.flatMap((operation) => transforms.flatMap((post) => setOperation(operation, size, post))),
    ...transforms.flatMap(transformStep),
  ];
}

function setOperation(operation: SetOperation, size: number, post: Transform | null): readonly LineRule[] {
  const compute = (first: number, second: number): number => {
    const result = applyTable(operation.table, first, second, size);
    return post === null ? result : post.apply(result);
  };
  const spec = {
    family: 'setOperation',
    params: post === null ? { op: operation.name } : { op: operation.name, post: post.name },
    descriptionLength: operation.descriptionLength + (post === null ? 0 : SET_RULES.postProcessing.descriptionLength),
    contributions: [axisContribution(SET_OPERATION, operation.name), ...postContributions(post?.name ?? null)],
    operation: operationKind(operation.table),
  };
  const inverts = post?.inverts ?? false;
  const placeWise = {
    base: SET_BASE,
    places: size,
    groups: operationGroups(size, post),
    holdsAt: (first: number, second: number, third: number) => tableBit(operation.table, first === 1, second === 1) !== inverts === (third === 1),
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute, placeWise });
}

/** Every field is the previous one transformed: turned, mirrored or inverted. */
function transformStep(transform: Transform): readonly LineRule[] {
  const spec =
    transform.name === 'complement'
      ? { family: 'inversion', ...SET_RULES.inversion, contributions: [FAMILIES.inversion] }
      : { family: 'symmetryStep', params: { by: transform.name }, ...SET_RULES.symmetryStep, contributions: [FAMILIES.symmetryStep] };
  const step = (digit: number): number => (transform.inverts ? 1 - digit : digit);
  const placeWise = {
    base: SET_BASE,
    places: transform.target.length,
    groups: stepGroups(transform),
    holdsAt: (first: number, second: number, third: number) => step(first) === second && step(second) === third,
  };
  return inEveryScope(spec, {
    holds: (a, b, c) => transform.apply(a) === b && transform.apply(b) === c,
    third: (_a, b) => transform.apply(b),
    placeWise,
  });
}
