/** #7 The solution is not the only option closest to all others, overall and within each layer. */

import { distance } from '../features.ts';
import { optionValue, type Feature, type Option } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

/** Fewer distinct values cannot have a single center. */
const MIN_VALUES_FOR_CENTER = 3;

function isOnlyMinimum(sums: readonly number[], index: number): boolean {
  const own = sums[index];
  return own !== undefined && sums.every((sum, other) => other === index || sum > own);
}

function optionDistance(layers: readonly Feature[], a: Option, b: Option): number {
  return layers.reduce((sum, layer) => sum + distance(layer.kind, optionValue(a, layer.name), optionValue(b, layer.name)), 0);
}

function overall(context: CheckContext): readonly Finding[] {
  const { options, answer } = context.puzzle;
  const sums = options.map((option) => options.reduce((sum, other) => sum + optionDistance(context.layers, option, other), 0));
  return isOnlyMinimum(sums, answer) ? [finding('noCenter', 'error', null, 'the solution is the only option closest to all others')] : [];
}

function withinLayer(context: CheckContext, layer: Feature): readonly Finding[] {
  const values = [...new Set(context.puzzle.options.map((option) => optionValue(option, layer.name)))];
  if (values.length < MIN_VALUES_FOR_CENTER) return [];
  const sums = values.map((value) => values.reduce((sum, other) => sum + distance(layer.kind, value, other), 0));
  const index = values.indexOf(context.solutionValue(layer));
  return isOnlyMinimum(sums, index)
    ? [finding('noCenter', 'error', layer.name, 'the solution value is the only one closest to the other values')]
    : [];
}

export const noCenter: Check = {
  name: 'noCenter',
  dependsOn: 'options',
  run: (context) => [...overall(context), ...context.layers.flatMap((layer) => withinLayer(context, layer))],
};
