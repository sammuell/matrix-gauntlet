/**
 * A counter-rule of arithmetic with symbol values: a table per place that fits the full lines of another
 * arrangement (the other direction, or after a symmetry) gives the "?" a value an option shows.
 * The tables come from the matrix alone and are shared with `everyCase`; only the options are read here.
 */

import { formatValue } from '../features.ts';
import { optionValue, type Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { arrangementsOf, describeArrangement, intendedSymbolRule, isIntendedArrangement, questionValues } from './tables.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';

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

function checkFeature(context: CheckContext, feature: Feature): readonly Finding[] {
  const intended = intendedSymbolRule(context, feature);
  if (intended === undefined) return [];
  const truth = context.solutionValue(feature);
  const findings: Finding[] = [];
  for (const arrangement of arrangementsOf(feature, intended.scope)) {
    if (isIntendedArrangement(intended, arrangement)) continue;
    for (const value of questionValues(context, feature, arrangement) ?? []) {
      const reached = value === truth ? [] : optionsShowing(context, feature, value);
      if (reached.length === 0) continue;
      const letters = reached.map(optionLetter).join(', ');
      findings.push(finding('tableCounterRule', 'error', feature.name, `a table per place fitting the full ${describeArrangement(arrangement)} leads to ${formatValue(feature.kind, value)} (option ${letters})`));
    }
  }
  return findings;
}

export const tableCounterRule: Check = {
  name: 'tableCounterRule',
  dependsOn: 'options',
  run: (context) => context.layers.flatMap((feature) => checkFeature(context, feature)),
};
