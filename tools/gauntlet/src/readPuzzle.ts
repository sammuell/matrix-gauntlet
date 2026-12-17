/** Reads a puzzle file for a command: the puzzle, or a message saying what is wrong. */

import { formatProblem } from './definition.ts';
import type { Io } from './io.ts';
import { loadPuzzle, PuzzleFormatError, type Puzzle } from './model.ts';

export function readPuzzle(io: Io, file: string): Puzzle | string {
  return readWith(io, file, (parsed) => loadPuzzle(parsed));
}

/** A puzzle file that names its format, as `generate` writes it; verify reads only these (V2). */
export function readVersionedPuzzle(io: Io, file: string): Puzzle | string {
  return readWith(io, file, (parsed) => {
    const problem = formatProblem(typeof parsed === 'object' && parsed !== null ? (parsed as { format?: unknown }).format : undefined);
    return problem ?? loadPuzzle(parsed);
  });
}

function readWith(io: Io, file: string, load: (parsed: unknown) => Puzzle | string): Puzzle | string {
  try {
    return load(JSON.parse(io.readFile(file)));
  } catch (error) {
    if (error instanceof PuzzleFormatError) return error.message;
    return `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`;
  }
}
