/** Reads a puzzle file for a command: the puzzle, or a message saying what is wrong. */

import type { Io } from './io.ts';
import { loadPuzzle, PuzzleFormatError, type Puzzle } from './model.ts';

export function readPuzzle(io: Io, file: string): Puzzle | string {
  try {
    return loadPuzzle(JSON.parse(io.readFile(file)));
  } catch (error) {
    if (error instanceof PuzzleFormatError) return error.message;
    return `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`;
  }
}
