/** A stored puzzle's explanation, written each time it is shown: nothing is stored, so a wording fix reaches every puzzle. */

import { explanationOf, type SolutionBlock } from 'matrix-gauntlet-tools';

export function puzzleExplanation({ solution }: { readonly solution: string }): string {
  return explanationOf(JSON.parse(solution) as SolutionBlock);
}
