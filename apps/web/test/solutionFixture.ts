/** A stored solution block and the explanation the templates write from it. */

import { SOLUTION_BLOCK_VERSION, type SolutionBlock } from 'matrix-gauntlet-tools';

const BLOCK: SolutionBlock = {
  version: SOLUTION_BLOCK_VERSION, arrangement: 'single', regions: null, division: null,
  layers: [{
    feature: 'count', carrier: 'count', rule: 'progression(start=free,step=1)/row', type: 'progression', direction: 'row',
    figure: { region: 'whole', shape: 'circle', size: 2, dots: false }, layout: 'grid3x3', sectors: null, solutionLine: ['3', '4', '5'],
  }],
  noise: null, hidden: null, options: [], difficulty: { parts: [], total: 4, unsupported: [] },
};

export const SOLUTION_JSON = JSON.stringify(BLOCK);
export const EXPLANATION = '- **Number of elements:** It **goes up by 1** from field to field in each **row**. In the row with the "?": 3, 4, 5.\nDifficulty: 4';
