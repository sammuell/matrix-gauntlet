/** Hand-built solution block facts for the template tests. */

import type { LayerFacts, SolutionBlock } from '../../src/generator/solution.ts';

export function layerFacts(change: Partial<LayerFacts> = {}): LayerFacts {
  return {
    feature: 'count', carrier: 'count', rule: 'progression(start=free,step=1)/row', type: 'progression', direction: 'row',
    figure: { region: 'whole', shape: 'circle', size: 2, dots: false }, layout: 'grid3x3', sectors: null, solutionLine: ['3', '4', '5'], ...change,
  };
}

export function blockOf(change: Partial<SolutionBlock> = {}): SolutionBlock {
  return {
    version: 1, arrangement: 'single', regions: null, division: null, layers: [layerFacts()], noise: null, hidden: null, options: [],
    difficulty: { parts: [], total: 4, unsupported: [] }, ...change,
  };
}
