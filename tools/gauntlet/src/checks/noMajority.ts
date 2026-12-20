/** #6 The solution value of a layer is not more frequent among the options than the most frequent wrong value. */

import { optionValue } from '../model.ts';
import { finding, type Check } from './types.ts';

export const noMajority: Check = {
  name: 'noMajority',
  dependsOn: 'options',
  run: (context) =>
    context.layers.flatMap((layer) => {
      const counts = new Map<number, number>();
      for (const option of context.puzzle.options) {
        const value = optionValue(option, layer.name);
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
      const solution = context.solutionValue(layer);
      const solutionCount = counts.get(solution) ?? 0;
      const wrongCounts = [...counts].filter(([value]) => value !== solution).map(([, count]) => count);
      const mostWrong = Math.max(0, ...wrongCounts);
      if (solutionCount <= mostWrong) return [];
      const message = `the solution value appears ${solutionCount} times, the most frequent wrong value ${mostWrong} times`;
      return [finding('noMajority', 'error', layer.name, message)];
    }),
};
