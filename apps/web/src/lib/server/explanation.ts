/** A stored puzzle's explanation, written each time it is shown: nothing is stored, so a wording fix reaches every puzzle. */

import { explanationOf, layerMatricesOf, type SolutionBlock } from 'matrix-gauntlet-tools';
import type { Unfolded } from '../explanationBlocks.ts';

export function puzzleExplanation({ solution }: { readonly solution: string }): Unfolded {
  const block = JSON.parse(solution) as SolutionBlock;
  return { text: explanationOf(block), layerMatrices: layerMatricesOf(block) };
}
