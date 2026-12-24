/** #4 The options: count, no duplicates, complete option combinations, and who gets the 4 values. */

import { domainOf } from '../features.ts';
import { valueAt } from '../matrix.ts';
import { optionValue, type Feature, type Option } from '../model.ts';
import { isStrokeFeature, STROKE_FIGURE_OPTIONS } from '../strokeFigures.ts';
import type { CheckContext } from './context.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';

const OPTIONS_FOR_ONE_LAYER = 4;
const OPTIONS_FOR_MORE_LAYERS = 8;
const WIDE_LAYER_VALUES = 4;

function signature(option: Option, features: readonly Feature[]): string {
  return features.map((feature) => optionValue(option, feature.name)).join('|');
}

function countProblems(context: CheckContext): readonly Finding[] {
  const layers = context.layers.length;
  const forOne = context.layers.some((layer) => isStrokeFeature(layer.kind)) ? STROKE_FIGURE_OPTIONS : OPTIONS_FOR_ONE_LAYER;
  const expected = layers <= 1 ? forOne : OPTIONS_FOR_MORE_LAYERS;
  const found = context.puzzle.options.length;
  if (found === expected) return [];
  const needs = layers === 1 ? '1 layer needs' : `${layers} layers need`;
  return [finding('options', 'error', null, `${needs} ${expected} options, found ${found}`)];
}

function duplicates(context: CheckContext): readonly Finding[] {
  const seen = new Map<string, number>();
  return context.puzzle.options.flatMap((option, index) => {
    const key = signature(option, context.ruled);
    const first = seen.get(key);
    if (first === undefined) {
      seen.set(key, index);
      return [];
    }
    return [finding('options', 'error', null, `options ${optionLetter(first)} and ${optionLetter(index)} are equal`)];
  });
}

function matchesOfQuestion(context: CheckContext): readonly Finding[] {
  const matching = context.puzzle.options.filter((option) =>
    context.layers.every((layer) => optionValue(option, layer.name) === valueAt(layer.values, context.puzzle.question)),
  );
  return matching.length === 1 ? [] : [finding('options', 'error', null, `${matching.length} options match the "?" field, expected exactly 1`)];
}

function valuesOf(context: CheckContext, feature: Feature): ReadonlySet<number> {
  return new Set(context.puzzle.options.map((option) => optionValue(option, feature.name)));
}

function completeness(context: CheckContext): readonly Finding[] {
  const combinations = context.layers.reduce((product, layer) => product * valuesOf(context, layer).size, 1);
  const distinct = new Set(context.puzzle.options.map((option) => signature(option, context.layers))).size;
  if (combinations === distinct && distinct === context.puzzle.options.length) return [];
  return [finding('options', 'error', null, 'not every combination of the layer values appears exactly once')];
}

/** With two layers, the one with the higher rule difficulty gets 4 values, unless it has fewer than 4. */
function wideLayer(context: CheckContext): readonly Finding[] {
  const [first, second] = context.layers;
  if (context.layers.length !== 2 || first === undefined || second === undefined) return [];
  const [wide, narrow] = valuesOf(context, first).size >= valuesOf(context, second).size ? [first, second] : [second, first];
  const wideDifficulty = context.intendedRule(wide)?.difficulty;
  const narrowDifficulty = context.intendedRule(narrow)?.difficulty;
  if (wideDifficulty === undefined || narrowDifficulty === undefined || narrowDifficulty <= wideDifficulty) return [];
  if ((narrow.variants ?? domainOf(narrow.kind).length) < WIDE_LAYER_VALUES) return [];
  return [finding('options', 'error', null, `${narrow.name} has the higher rule difficulty and should get the ${WIDE_LAYER_VALUES} values`)];
}

function constants(context: CheckContext): readonly Finding[] {
  return context.puzzle.features
    .filter((feature) => feature.role === 'constant')
    .filter((feature) => valuesOf(context, feature).size > 1)
    .map((feature) => finding('options', 'error', feature.name, 'a constant feature has the same value in every option'));
}

export const options: Check = {
  name: 'options',
  dependsOn: 'options',
  run: (context) => [
    ...countProblems(context),
    ...duplicates(context),
    ...matchesOfQuestion(context),
    ...completeness(context),
    ...wideLayer(context),
    ...constants(context),
  ],
};
