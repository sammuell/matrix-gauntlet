/**
 * #14 Every wrong value of a layer stands for a typical mistake: a rule that a confused solver could
 * apply to the line of the "?", or a value one step off.
 */

import { distance, domainOf, formatValue } from '../features.ts';
import { popcount } from '../bits.ts';
import { isStrokeFeature, isStrokeOverlay, TOGGLED_STROKES } from '../strokeFigures.ts';
import { isOnLine, lineValues, linesOf, valueAt } from '../matrix.ts';
import { optionValue, type Feature } from '../model.ts';
import { rulesFor } from '../rules/index.ts';
import type { LineRule, Rule } from '../rules/types.ts';
import { questionLineValues } from '../solve.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

/** Mistakes may be a little less obvious than the intended rule. */
const MISTAKE_DESCRIPTION_LENGTH_SLACK = 2;
/** Rules whose parameter can be fitted to any value explain nothing unless a visible line suggests it. */
const FITTED_FAMILIES = ['constantSum'];

/** A fitted parameter must come from a line the solver can see completely. */
function suggestedByVisibleLine(context: CheckContext, layer: Feature, rule: LineRule): boolean {
  if (!FITTED_FAMILIES.includes(rule.id.family)) return true;
  const { hidden, question } = context.puzzle;
  return linesOf(rule.scope).some(
    (line) => !isOnLine(line, question) && !hidden.some((position) => isOnLine(line, position)) && rule.holds(...lineValues(layer.values, line)),
  );
}

/** The values a confused solver could get on the line of the "?", each with the cheapest rule that explains it. */
function explanations(context: CheckContext, layer: Feature, budget: number): ReadonlyMap<number, LineRule> {
  return context.shared(`explanations:${layer.name}:${budget}`, () => explainValues(context, layer, budget));
}

function explainValues(context: CheckContext, layer: Feature, budget: number): ReadonlyMap<number, LineRule> {
  const view = context.baseView(layer);
  const lineRules = rulesFor(layer.kind, layer.attribute)
    .filter((rule): rule is LineRule => rule.form === 'line' && rule.descriptionLength <= budget)
    .sort((a, b) => a.descriptionLength - b.descriptionLength);
  const found = new Map<number, LineRule>();
  for (const rule of lineRules) {
    if (!suggestedByVisibleLine(context, layer, rule)) continue;
    const values = questionLineValues({ puzzle: context.puzzle, view, rule }, { meter: context.meter }) ?? [];
    for (const value of values) if (!found.has(value)) found.set(value, rule);
  }
  return found;
}

/** How far a wrong value may be from the intended rule's description length and still count as a mistake. */
function mistakeBudget(context: CheckContext, intended: Rule): number {
  return intended.descriptionLength + context.margin + MISTAKE_DESCRIPTION_LENGTH_SLACK;
}

/** Whether a value of the layer is one thing a player can pick by mistake: a name, or a figure of a stroke overlay. */
function showsValuesAsWholes(context: CheckContext, layer: Feature): boolean {
  return layer.kind.type === 'nominal' || isStrokeOverlay(context.puzzle.features);
}

/** Every wrong value that passes for a typical mistake: explained by a rule, another value of the matrix, or one step off. */
export function plausibleWrongValues(context: CheckContext, layer: Feature, intended: Rule): readonly number[] {
  const solution = context.solutionValue(layer);
  const explained = [...explanations(context, layer, mistakeBudget(context, intended)).keys()];
  const domain = domainOf(layer.kind);
  const step = domain.filter((value) => distance(layer.kind, value, solution) === 1);
  const others = [...(showsValuesAsWholes(context, layer) ? layer.values.flat() : []), ...(layer.kind.type === 'nominal' ? [] : step)];
  return [...new Set([...explained, ...others])].filter((value) => value !== solution && domain.includes(value));
}

/** The values another set operation gives on the line of the "?": the strokes such a mistake gets wrong. */
export function otherOperationValues(context: CheckContext, layer: Feature, intended: Rule): readonly number[] {
  const found = [...explanations(context, layer, mistakeBudget(context, intended))];
  return found.flatMap(([value, rule]) => (rule.id.family === 'setOperation' && value !== context.solutionValue(layer) ? [value] : []));
}

function explain(context: CheckContext, layer: Feature, value: number, found: ReadonlyMap<number, LineRule>): Finding {
  const shown = formatValue(layer.kind, value);
  const rule = found.get(value);
  if (rule !== undefined) return finding('distractors', 'info', layer.name, `${shown} comes from ${rule.key}`);
  if (showsValuesAsWholes(context, layer) && layer.values.flat().includes(value)) {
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
  const found = explanations(context, layer, mistakeBudget(context, intended));
  const solution = valueAt(layer.values, context.puzzle.question);
  const wrong = [...new Set(context.puzzle.options.map((option) => optionValue(option, layer.name)))].filter((value) => value !== solution);
  // Options of a stroke figure are all ways of getting the same few strokes wrong, typical as a set (research §6).
  const toggled = wrong.reduce((strokes, value) => strokes | (value ^ solution), 0);
  if (isStrokeFeature(layer.kind) && popcount(toggled) <= TOGGLED_STROKES) {
    return wrong.map((value) => finding('distractors', 'info', layer.name, `${formatValue(layer.kind, value)} gets some of ${TOGGLED_STROKES} strokes wrong`));
  }
  return wrong.map((value) => explain(context, layer, value, found));
}

export const distractors: Check = {
  name: 'distractors',
  dependsOn: 'options',
  run: (context) => context.layers.flatMap((layer) => checkLayer(context, layer)),
};
