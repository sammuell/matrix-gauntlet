/**
 * Tables per place for arithmetic with symbol values: which values of the "?" a table that fits the full lines
 * allows, in every arrangement of rows, columns and symmetries. Each table is one of the 3^9 functions from two
 * symbols to one; the search never lists them, it only asks whether the full lines leave a table entry open.
 * `everyCase` and `tableCounterRule` share the result per draft of the matrix.
 */

import { lineValues, linesOf, samePosition, type Line, type LineScope, type Position } from '../matrix.ts';
import { layoutOf } from '../layouts.ts';
import type { Feature } from '../model.ts';
import type { ParamValue } from '../rules/id.ts';
import type { LineRule } from '../rules/types.ts';
import { limitSearch, unknownPositions } from '../solve.ts';
import { SYMBOL_BASE, toDigits } from '../symbols.ts';
import type { CheckContext } from './context.ts';

const SYMBOL_FAMILIES = ['symbolSum', 'symbolDifference'];
const DIRECTIONS: readonly LineScope[] = ['row', 'column'];

export interface Arrangement {
  readonly scope: LineScope;
  /** null for no symmetry; otherwise its name and where each place moves to. */
  readonly symmetry: { readonly name: string; readonly permutation: readonly number[] } | null;
}

type Table = Map<string, number>;

/** Adds a line to the table; false when it contradicts an entry. */
function fits(table: Table, digits: readonly (readonly number[])[], arrangement: Arrangement): boolean {
  const [first, second, third] = digits;
  if (first === undefined || second === undefined || third === undefined) return false;
  for (let place = 0; place < first.length; place++) {
    const target = arrangement.symmetry === null ? place : (arrangement.symmetry.permutation[place] ?? place);
    const pair = `${first[place]}${second[place]}`;
    const known = table.get(pair);
    if (known === undefined) table.set(pair, third[target] ?? 0);
    else if (known !== third[target]) return false;
  }
  return true;
}

export function isFull(line: Line, unknown: readonly Position[]): boolean {
  return !line.some((position) => unknown.some((other) => samePosition(other, position)));
}

/** The intended rule of a symbol layer whose cases the checks look at, or undefined. */
export function intendedSymbolRule(context: CheckContext, feature: Feature): LineRule | undefined {
  const intended = context.intendedRule(feature);
  if (feature.kind.type !== 'symbols' || intended === undefined || intended.form !== 'line') return undefined;
  return SYMBOL_FAMILIES.includes(intended.id.family) ? intended : undefined;
}

export function placesOf(feature: Feature): number {
  return feature.kind.type === 'symbols' ? layoutOf(feature.kind.layout).size : 0;
}

export function arrangementsOf(feature: Feature, intendedScope: LineScope): readonly Arrangement[] {
  if (feature.kind.type !== 'symbols') return [];
  const symmetries = layoutOf(feature.kind.layout).symmetries;
  const scopes = DIRECTIONS.includes(intendedScope) ? DIRECTIONS : [...DIRECTIONS, intendedScope];
  return scopes.flatMap((scope) => [{ scope, symmetry: null }, ...symmetries.map((symmetry) => ({ scope, symmetry }))]);
}

/** The symmetry an intended post-processing applies; swapping symbols is a table of its own, no symmetry. */
function symmetryOfPost(post: ParamValue | undefined): string | undefined {
  return post === undefined || post === 'swap' ? undefined : String(post);
}

export function isIntendedArrangement(rule: LineRule, arrangement: Arrangement): boolean {
  return arrangement.scope === rule.scope && arrangement.symmetry?.name === symmetryOfPost(rule.id.params['post']);
}

export function describeArrangement(arrangement: Arrangement): string {
  return `${arrangement.scope}s${arrangement.symmetry === null ? '' : `, then ${arrangement.symmetry.name}`}`;
}

/** All values of the "?" that some table fitting the full lines allows, or null if no table fits; once per draft. */
export function questionValues(context: CheckContext, feature: Feature, arrangement: Arrangement): ReadonlySet<number> | null {
  const key = `everyCase:questionValues:${feature.name}:${describeArrangement(arrangement)}`;
  return context.shared(key, () => searchQuestionValues(context, feature, arrangement));
}

function searchQuestionValues(context: CheckContext, feature: Feature, arrangement: Arrangement): ReadonlySet<number> | null {
  const { puzzle } = context;
  const size = placesOf(feature);
  const digitsOf = (values: readonly number[]) => values.map((value) => toDigits(value, size));
  const unknown = unknownPositions(puzzle);
  const lines = linesOf(arrangement.scope);
  const table: Table = new Map();
  for (const line of lines.filter((candidate) => isFull(candidate, unknown))) {
    if (!fits(table, digitsOf(lineValues(feature.values, line)), arrangement)) return null;
  }
  const questionLine = lines.find((line) => line.some((position) => samePosition(position, puzzle.question)));
  if (questionLine === undefined) return null;
  return completions(context, feature, questionLine, table, arrangement);
}

function completions(context: CheckContext, feature: Feature, line: Line, table: Table, arrangement: Arrangement): ReadonlySet<number> {
  const unknown = unknownPositions(context.puzzle);
  const size = placesOf(feature);
  const open = line.flatMap((position, step) => (unknown.some((other) => samePosition(other, position)) ? [step] : []));
  const domain = SYMBOL_BASE ** size;
  const total = domain ** open.length;
  // Each case adds one line to a table, about the cost of a line assignment.
  limitSearch('line', total, { view: feature.name, rule: 'everyCase' });
  const questionStep = line.findIndex((position) => samePosition(position, context.puzzle.question));
  const found = new Set<number>();
  const values = [...lineValues(feature.values, line)];
  for (let index = 0; index < total; index++) {
    open.forEach((step, slot) => (values[step] = Math.floor(index / domain ** slot) % domain));
    if (fits(new Map(table), values.map((value) => toDigits(value, size)), arrangement)) found.add(values[questionStep] ?? 0);
  }
  return found;
}
