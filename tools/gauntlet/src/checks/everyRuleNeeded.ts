/** #5 For every layer there is an option that misses only this layer, so every rule must be solved. */

import { optionValue } from '../model.ts';
import { finding, type Check } from './types.ts';

export const everyRuleNeeded: Check = {
  name: 'everyRuleNeeded',
  dependsOn: 'options',
  run: (context) =>
    context.layers.flatMap((layer) => {
      const missesOnlyLayer = context.puzzle.options.some((option) =>
        context.layers.every((other) => (optionValue(option, other.name) === context.solutionValue(other)) !== (other === layer)),
      );
      return missesOnlyLayer ? [] : [finding('everyRuleNeeded', 'error', null, `no option misses only ${layer.name}`)];
    }),
};
