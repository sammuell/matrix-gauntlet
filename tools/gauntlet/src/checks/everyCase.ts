/**
 * #16 Every case of an operation per place is visible. Side as sign: elements cancel in a full line.
 * Arithmetic with symbol values: the full lines show every case of the table (1 + 1, 1 + 2, 2 + 2),
 * and no table per place that fits them, in any direction and after any symmetry, gives the "?"
 * another value that an option shows. Each table is one of the 3^9 functions from two symbols to one;
 * the check never lists them, it only asks whether the full lines leave a table entry open.
 */

import { formatValue } from '../features.ts';
import { lineValues, linesOf, samePosition, type Line, type LineScope, type Position } from '../matrix.ts';
import { layoutOf } from '../layouts.ts';
import { optionValue, type Feature } from '../model.ts';
import type { ParamValue } from '../rules/id.ts';
import { SearchTooLargeError, unknownPositions } from '../solve.ts';
import { SYMBOL_BASE, toDigits } from '../symbols.ts';
import type { CheckContext } from './context.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';

const SYMBOL_FAMILIES = ['symbolSum', 'symbolDifference'];
const SIDE_FAMILIES = ['sideSum', 'sideDifference'];
const DIRECTIONS: readonly LineScope[] = ['row', 'column'];
const MAX_COMPLETIONS = 2_000_000;
const REQUIRED_CASES: readonly (readonly string[])[] = [['11'], ['12', '21'], ['22']];

interface Arrangement {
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

function isFull(line: Line, unknown: readonly Position[]): boolean {
  return !line.some((position) => unknown.some((other) => samePosition(other, position)));
}

/** All values of the "?" that some table fitting the full lines allows, or null if no table fits. */
function questionValues(context: CheckContext, feature: Feature, size: number, arrangement: Arrangement): ReadonlySet<number> | null {
  const { puzzle } = context;
  const digitsOf = (values: readonly number[]) => values.map((value) => toDigits(value, size));
  const unknown = unknownPositions(puzzle);
  const lines = linesOf(arrangement.scope);
  const table: Table = new Map();
  for (const line of lines.filter((candidate) => isFull(candidate, unknown))) {
    if (!fits(table, digitsOf(lineValues(feature.values, line)), arrangement)) return null;
  }
  const questionLine = lines.find((line) => line.some((position) => samePosition(position, puzzle.question)));
  if (questionLine === undefined) return null;
  return completions(context, feature, questionLine, unknown, size, table, arrangement);
}

function completions(context: CheckContext, feature: Feature, line: Line, unknown: readonly Position[], size: number, table: Table, arrangement: Arrangement): ReadonlySet<number> {
  const open = line.flatMap((position, step) => (unknown.some((other) => samePosition(other, position)) ? [step] : []));
  const domain = SYMBOL_BASE ** size;
  const total = domain ** open.length;
  if (total > MAX_COMPLETIONS) throw new SearchTooLargeError(feature.name, 'everyCase', total);
  const questionStep = line.findIndex((position) => samePosition(position, context.puzzle.question));
  const found = new Set<number>();
  const values = [...lineValues(feature.values, line)];
  for (let index = 0; index < total; index++) {
    open.forEach((step, slot) => (values[step] = Math.floor(index / domain ** slot) % domain));
    if (fits(new Map(table), values.map((value) => toDigits(value, size)), arrangement)) found.add(values[questionStep] ?? 0);
  }
  return found;
}

/** Options that show this value here and the solution in every other layer. */
function optionsShowing(context: CheckContext, feature: Feature, value: number): readonly number[] {
  const others = context.layers.filter((layer) => layer.name !== feature.name);
  return context.puzzle.options.flatMap((option, index) =>
    index !== context.puzzle.answer &&
    optionValue(option, feature.name) === value &&
    others.every((layer) => optionValue(option, layer.name) === context.solutionValue(layer))
      ? [index]
      : [],
  );
}

function missingCases(context: CheckContext, feature: Feature, scope: LineScope, size: number): readonly Finding[] {
  const unknown = unknownPositions(context.puzzle);
  const pairs = new Set<string>();
  for (const line of linesOf(scope).filter((candidate) => isFull(candidate, unknown))) {
    const [first, second] = lineValues(feature.values, line).map((value) => toDigits(value, size));
    first?.forEach((digit, place) => pairs.add(`${digit}${second?.[place] ?? 0}`));
  }
  return REQUIRED_CASES.filter((alternatives) => !alternatives.some((pair) => pairs.has(pair))).map((alternatives) => {
    const [a, b] = [...(alternatives[0] ?? '')];
    return finding('everyCase', 'error', feature.name, `the full ${scope}s never show ${a} + ${b}`);
  });
}

function arrangementsOf(feature: Feature, intendedScope: LineScope): readonly Arrangement[] {
  if (feature.kind.type !== 'symbols') return [];
  const symmetries = layoutOf(feature.kind.layout).symmetries;
  const scopes = DIRECTIONS.includes(intendedScope) ? DIRECTIONS : [...DIRECTIONS, intendedScope];
  return scopes.flatMap((scope) => [{ scope, symmetry: null }, ...symmetries.map((symmetry) => ({ scope, symmetry }))]);
}

/** The symmetry an intended post-processing applies; swapping symbols is a table of its own, no symmetry. */
function symmetryOfPost(post: ParamValue | undefined): string | undefined {
  return post === undefined || post === 'swap' ? undefined : String(post);
}

function describe(arrangement: Arrangement): string {
  return `${arrangement.scope}s${arrangement.symmetry === null ? '' : `, then ${arrangement.symmetry.name}`}`;
}

/** Side as sign: some full line loses elements, i.e. equal elements on different sides cancel. */
function sideCases(context: CheckContext, feature: Feature): readonly Finding[] {
  const intended = context.intendedRule(feature);
  if (feature.kind.type !== 'sides' || intended === undefined || intended.form !== 'line') return [];
  if (!SIDE_FAMILIES.includes(intended.id.family)) return [];
  const unknown = unknownPositions(context.puzzle);
  const cancels = linesOf(intended.scope)
    .filter((line) => isFull(line, unknown))
    .some((line) => {
      const [first = 0, second = 0, third = 0] = lineValues(feature.values, line);
      return Math.abs(third) < Math.abs(first) + Math.abs(second);
    });
  return cancels ? [] : [finding('everyCase', 'error', feature.name, `the full ${intended.scope}s never show elements canceling`)];
}

function checkFeature(context: CheckContext, feature: Feature): readonly Finding[] {
  const intended = context.intendedRule(feature);
  if (feature.kind.type === 'sides') return sideCases(context, feature);
  if (feature.kind.type !== 'symbols' || intended === undefined || intended.form !== 'line') return [];
  if (!SYMBOL_FAMILIES.includes(intended.id.family)) return [];
  const size = layoutOf(feature.kind.layout).size;
  const truth = context.solutionValue(feature);
  const post = intended.id.params['post'];
  const findings: Finding[] = [...missingCases(context, feature, intended.scope, size)];
  for (const arrangement of arrangementsOf(feature, intended.scope)) {
    const values = questionValues(context, feature, size, arrangement);
    if (values === null) continue;
    const isIntended = arrangement.scope === intended.scope && arrangement.symmetry?.name === symmetryOfPost(post);
    for (const value of values) {
      if (value === truth) continue;
      const reached = optionsShowing(context, feature, value);
      const shown = reached.length === 0 ? '' : ` (option ${reached.map(optionLetter).join(', ')})`;
      if (isIntended) findings.push(finding('everyCase', 'error', feature.name, `the full ${describe(arrangement)} leave a case open: the "?" could also be ${formatValue(feature.kind, value)}${shown}`));
      else if (reached.length > 0) findings.push(finding('everyCase', 'error', feature.name, `a table per place fitting the full ${describe(arrangement)} leads to ${formatValue(feature.kind, value)}${shown}`));
    }
  }
  return findings;
}

export const everyCase: Check = {
  name: 'everyCase',
  // It reads the options, but a table entry the full lines leave open stays open whatever the options show.
  dependsOn: 'matrix',
  run: (context) => context.layers.flatMap((feature) => checkFeature(context, feature)),
};
