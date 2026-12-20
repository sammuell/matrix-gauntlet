/**
 * #16 Every case of an operation per place is visible. Side as sign: elements cancel in a full line.
 * Arithmetic with symbol values: the full lines show every case of the table (1 + 1, 1 + 2, 2 + 2),
 * and the full lines of the intended arrangement leave no table entry open that gives the "?" another value.
 * Another arrangement's table leading to an option is `tableCounterRule`: that one reads the options.
 */

import { formatValue } from '../features.ts';
import { lineValues, linesOf, type LineScope } from '../matrix.ts';
import type { Feature } from '../model.ts';
import { unknownPositions } from '../solve.ts';
import { toDigits } from '../symbols.ts';
import type { CheckContext } from './context.ts';
import { arrangementsOf, describeArrangement, intendedSymbolRule, isFull, isIntendedArrangement, placesOf, questionValues } from './tables.ts';
import { finding, type Check, type Finding } from './types.ts';

const SIDE_FAMILIES = ['sideSum', 'sideDifference'];
const REQUIRED_CASES: readonly (readonly string[])[] = [['11'], ['12', '21'], ['22']];

function missingCases(context: CheckContext, feature: Feature, scope: LineScope): readonly Finding[] {
  const size = placesOf(feature);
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

function openCases(context: CheckContext, feature: Feature): readonly Finding[] {
  const intended = intendedSymbolRule(context, feature);
  if (intended === undefined) return [];
  const truth = context.solutionValue(feature);
  const arrangement = arrangementsOf(feature, intended.scope).find((candidate) => isIntendedArrangement(intended, candidate));
  const values = arrangement === undefined ? null : questionValues(context, feature, arrangement);
  if (arrangement === undefined || values === null) return [];
  return [...values]
    .filter((value) => value !== truth)
    .map((value) => finding('everyCase', 'error', feature.name, `the full ${describeArrangement(arrangement)} leave a case open: the "?" could also be ${formatValue(feature.kind, value)}`));
}

function checkFeature(context: CheckContext, feature: Feature): readonly Finding[] {
  if (feature.kind.type === 'sides') return sideCases(context, feature);
  const intended = intendedSymbolRule(context, feature);
  if (intended === undefined) return [];
  return [...missingCases(context, feature, intended.scope), ...openCases(context, feature)];
}

export const everyCase: Check = {
  name: 'everyCase',
  dependsOn: 'matrix',
  run: (context) => context.layers.flatMap((feature) => checkFeature(context, feature)),
};
