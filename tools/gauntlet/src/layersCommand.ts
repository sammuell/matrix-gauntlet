/** `gauntlet layers`: the small matrices of the last puzzle's stroke layers, one SVG per line; only after the answer. */

import type { SolutionBlock } from './generator/solution.ts';
import type { Io } from './io.ts';
import { layerMatricesOf } from './render/layerMatrices.ts';
import type { ExitCode } from './report.ts';

const USAGE = 'Usage: node gauntlet.mjs layers';
const FAILURE: ExitCode = 1;

export function layersCommand(argv: readonly string[], io: Io): ExitCode {
  if (argv.length > 0) {
    io.print(USAGE);
    return FAILURE;
  }
  let block: SolutionBlock;
  try {
    block = (JSON.parse(io.readFile(io.puzzleFile)) as { readonly solution: SolutionBlock }).solution;
  } catch {
    io.print(`Cannot read ${io.puzzleFile}: run generate first`);
    return FAILURE;
  }
  for (const svg of layerMatricesOf(block)) io.print(svg);
  return 0;
}
