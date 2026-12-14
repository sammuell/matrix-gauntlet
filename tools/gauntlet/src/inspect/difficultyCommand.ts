/** `gauntlet difficulty <puzzle.json>`: the parts and the sum of a puzzle's difficulty. */

import { puzzleDifficulty } from '../difficulty.ts';
import type { Io } from '../io.ts';
import { readPuzzle } from '../readPuzzle.ts';
import type { ExitCode } from '../report.ts';
import { columns } from './format.ts';

export function difficultyCommand(argv: readonly string[], io: Io): ExitCode {
  const file = argv[0];
  if (file === undefined) {
    io.print('Usage: node gauntlet.mjs difficulty <puzzle.json>');
    return 1;
  }
  const puzzle = readPuzzle(io, file);
  if (typeof puzzle === 'string') {
    io.print(puzzle);
    return 1;
  }
  const { parts, total, unsupported } = puzzleDifficulty(puzzle);
  if (unsupported.length > 0) {
    io.print(`The rule of ${unsupported.join(', ')} is not supported; no difficulty computed`);
    return 2;
  }
  io.print(columns([...parts.map((part) => [part.name, String(part.value)]), ['Total', String(total)]]));
  return 0;
}
