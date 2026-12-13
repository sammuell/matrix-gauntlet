/**
 * #14 Every wrong value of a layer stands for a typical mistake: a rule that a confused solver could
 * apply to the line of the "?", or a value one step off. The explanations feed the solution text.
 */

import { distance, formatValue } from '../features.ts';
import { ALL_POSITIONS, isOnLine, lineValues, linesOf, valueAt, type Line } from '../matrix.ts';
import { optionValue, type Feature } from '../model.ts';
import { rulesFor } from '../rules/index.ts';
import type { LineRule } from '../rules/types.ts';
import { solveRule } from '../solve.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

/** Mistakes may be a little less obvious than the intended rule. */
const MISTAKE_DESCRIPTION_LENGTH_SLACK = 2;
/** Rules whose parameter can be fitted to any value explain nothing unless a visible line suggests it. */
const FITTED_FAMILIES = ['constantSum'];

function questionLine(context: CheckContext, rule: LineRule): Line | undefined {
  return linesOf(rule.scope).find((line) => isOnLine(line, context.puzzle.question));
}

/** A fitted parameter must come from a line the solver can see completely. */
function suggestedByVisibleLine(context: CheckContext, layer: Feature, rule: LineRule): boolean {
  if (!FITTED_FAMILIES.includes(rule.id.family)) return true;
  const { hidden, question } = context.puzzle;
  return linesOf(rule.scope).some(
    (line) => !isOnLine(line, question) && !hidden.some((position) => isOnLine(line, position)) && rule.holds(...lineValues(layer.values, line)),
  );
}

function explainingRule(context: CheckContext, layer: Feature, value: number, budget: number): LineRule | undefined {
  const view = context.baseView(layer);
  const lineRules = rulesFor(layer.kind, layer.attribute)
    .filter((rule): rule is LineRule => rule.form === 'line' && rule.descriptionLength <= budget)
    .sort((a, b) => a.descriptionLength - b.descriptionLength);
  return lineRules.find((rule) => {
    const line = questionLine(context, rule);
    if (line === undefined || !suggestedByVisibleLine(context, layer, rule)) return false;
    const unknown = ALL_POSITIONS.filter((position) => !isOnLine(line, position));
    return solveRule(context.puzzle, view, rule, { unknown })?.has(value) ?? false;
  });
}

function explain(context: CheckContext, layer: Feature, value: number, budget: number): Finding {
  const shown = formatValue(layer.kind, value);
  const rule = explainingRule(context, layer, value, budget);
  if (rule !== undefined) return finding('distractors', 'info', layer.name, `${shown} comes from ${rule.key}`);
  if (layer.kind.type === 'nominal' && layer.values.flat().includes(value)) {
    return finding('distractors', 'info', layer.name, `${shown} is another value of the matrix`);
  }
  if (layer.kind.type !== 'nominal' && distance(layer.kind, value, context.solutionValue(layer)) === 1) {
    return finding('distractors', 'info', layer.name, `${shown} is one step off the solution`);
  }
  return finding('distractors', 'warning', layer.name, `${shown} is no typical mistake`);
}

function checkLayer(context: CheckContext, layer: Feature): readonly Finding[] {
  const intended = context.intendedRule(layer);
  if (intended === undefined) return [];
  const budget = intended.descriptionLength + context.margin + MISTAKE_DESCRIPTION_LENGTH_SLACK;
  const solution = valueAt(layer.values, context.puzzle.question);
  const wrong = [...new Set(context.puzzle.options.map((option) => optionValue(option, layer.name)))].filter((value) => value !== solution);
  return wrong.map((value) => explain(context, layer, value, budget));
}

export const distractors: Check = {
  name: 'distractors',
  run: (context) => context.layers.flatMap((layer) => checkLayer(context, layer)),
};
