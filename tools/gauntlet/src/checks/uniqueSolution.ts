/**
 * #3 No alternative rule as obvious as the intended one (description length up to the intended one plus the margin)
 * gives a different solution, neither on the feature itself nor on a view derived from it.
 */

import type { View } from '../derived.ts';
import { formatValue } from '../features.ts';
import { optionValue, type Feature } from '../model.ts';
import type { Candidate } from '../solve.ts';
import type { CheckContext } from './context.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';

export interface Alternative {
  readonly view: View;
  readonly value: number;
  readonly candidate: Candidate;
}

/** Cheapest alternative per view and wrong value. */
export function alternativesFor(context: CheckContext, feature: Feature, intendedKey: string, budget: number): readonly Alternative[] {
  const found = new Map<string, Alternative>();
  for (const view of context.viewsOfFeature(feature)) {
    const truth = context.truthOf(view);
    for (const candidate of context.candidatesOf(view)) {
      const isIntended = view.extraDescriptionLength === 0 && candidate.rule.key === intendedKey;
      if (isIntended || candidate.descriptionLength > budget) continue;
      for (const value of candidate.solutions) {
        const key = `${view.name}=${value}`;
        const known = found.get(key);
        if (value !== truth && (known === undefined || candidate.descriptionLength < known.candidate.descriptionLength)) found.set(key, { view, value, candidate });
      }
    }
  }
  return [...found.values()];
}

/** Options a solver following the alternative would pick: its value here, the solution everywhere else. */
function optionsReached(context: CheckContext, alternative: Alternative): readonly number[] {
  const others = context.layers.filter((layer) => !alternative.view.sources.includes(layer.name));
  return context.puzzle.options.flatMap((option, index) => {
    if (index === context.puzzle.answer || alternative.view.valueOfOption(option) !== alternative.value) return [];
    return others.every((layer) => optionValue(option, layer.name) === context.solutionValue(layer)) ? [index] : [];
  });
}

function report(context: CheckContext, alternative: Alternative, budget: number): Finding {
  const { view, value, candidate } = alternative;
  const reached = optionsReached(context, alternative);
  const gives = `${candidate.rule.key} gives ${formatValue(view.kind, value)} instead of ${formatValue(view.kind, context.truthOf(view))}`;
  const length = `description length ${candidate.descriptionLength}, budget ${budget}`;
  if (reached.length === 0) return finding('uniqueSolution', 'warning', view.name, `${gives} (${length}); no option shows it`);
  return finding('uniqueSolution', 'error', view.name, `${gives} (${length}) and leads to option ${reached.map(optionLetter).join(', ')}`);
}

function checkFeature(context: CheckContext, feature: Feature): readonly Finding[] {
  const intended = context.intendedRule(feature);
  if (intended === undefined) return [];
  const budget = intended.descriptionLength + context.margin;
  return alternativesFor(context, feature, intended.key, budget).map((alternative) => report(context, alternative, budget));
}

export const uniqueSolution: Check = {
  name: 'uniqueSolution',
  dependsOn: 'options',
  run: (context) => context.ruled.flatMap((feature) => checkFeature(context, feature)),
};
