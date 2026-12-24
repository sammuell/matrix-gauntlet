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

export function alternativesFor(context: CheckContext, feature: Feature, intendedKey: string, budget: number): readonly Alternative[] {
  return alternativesOn(context, context.viewsOfFeature(feature), { intendedKey, budget });
}

interface Bounds {
  /** The rule that is no alternative on a view that is the feature itself. */
  readonly intendedKey: string | null;
  readonly budget: number;
}

/** Cheapest alternative per view and wrong value. */
function alternativesOn(context: CheckContext, views: readonly View[], { intendedKey, budget }: Bounds): readonly Alternative[] {
  const found = new Map<string, Alternative>();
  for (const view of views) {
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

/**
 * A view that reads two layers is no feature with a rule of its own: only a rule that leads to an option counts.
 * That holds for the strokes between two ends and for the sum of a stroke overlay.
 */
function checkShared(context: CheckContext, views: readonly View[]): readonly Finding[] {
  return views.flatMap((view) => {
    const lengths = context.layers.filter((layer) => view.sources.includes(layer.name)).map((layer) => context.intendedRule(layer)?.descriptionLength ?? 0);
    const budget = Math.max(...lengths) + context.margin;
    return alternativesOn(context, [view], { intendedKey: null, budget }).map((alternative) => report(context, alternative, budget)).filter((found) => found.severity === 'error');
  });
}

/** The layers of a stroke overlay cannot be seen apart, so alternatives run on their sum alone. */
function run(context: CheckContext): readonly Finding[] {
  const union = context.unionViews();
  if (union.length > 0) return checkShared(context, union);
  return [...context.ruled.flatMap((feature) => checkFeature(context, feature)), ...checkShared(context, context.endViews())];
}

export const uniqueSolution: Check = {
  name: 'uniqueSolution',
  dependsOn: 'options',
  run,
};
