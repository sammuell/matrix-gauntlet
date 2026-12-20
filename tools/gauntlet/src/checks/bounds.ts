/** #1 Every value lies on its scale, and the solution option shows the "?" field. */

import { describeDomain, formatValue, isInDomain } from '../features.ts';
import { ALL_POSITIONS, valueAt } from '../matrix.ts';
import { optionValue, type Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, optionLetter, type Check, type Finding } from './types.ts';

function fieldsOutside(feature: Feature): readonly Finding[] {
  return ALL_POSITIONS.flatMap((position) => {
    const value = valueAt(feature.values, position);
    if (isInDomain(feature.kind, value)) return [];
    const where = `field ${position.row + 1},${position.column + 1}`;
    return [finding('bounds', 'error', feature.name, `${where} has ${formatValue(feature.kind, value)}, outside ${describeDomain(feature.kind)}`)];
  });
}

function optionsOutside(context: CheckContext, feature: Feature): readonly Finding[] {
  return context.puzzle.options.flatMap((option, index) => {
    const value = optionValue(option, feature.name);
    if (isInDomain(feature.kind, value)) return [];
    const message = `option ${optionLetter(index)} has ${formatValue(feature.kind, value)}, outside ${describeDomain(feature.kind)}`;
    return [finding('bounds', 'error', feature.name, message)];
  });
}

function solutionMismatch(context: CheckContext): readonly Finding[] {
  const differing = context.ruled.filter((feature) => context.solutionValue(feature) !== valueAt(feature.values, context.puzzle.question));
  if (differing.length === 0) return [];
  const names = differing.map((feature) => feature.name).join(', ');
  return [finding('bounds', 'error', null, `option ${optionLetter(context.puzzle.answer)} differs from the "?" field in ${names}`)];
}

export const bounds: Check = {
  name: 'bounds',
  dependsOn: 'options',
  run: (context) => [
    ...context.puzzle.features.flatMap((feature) => [...fieldsOutside(feature), ...optionsOutside(context, feature)]),
    ...solutionMismatch(context),
  ],
};
