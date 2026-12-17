/** `gauntlet render [<puzzle.json>]`: the matrix and the options of a puzzle definition as SVG, printed and written. */

import { join } from 'node:path';
import { readDefinition } from './definition.ts';
import type { Io } from './io.ts';
import { renderPuzzle, type RenderedPuzzle } from './render/renderPuzzle.ts';
import type { ExitCode } from './report.ts';

const USAGE = [
  'Usage: node gauntlet.mjs render [<puzzle.json>]',
  '  without a file: the puzzle generate printed last',
  '  prints {"matrix": {file, svg}, "options": [{letter, file, svg}, …]}; the files are for preview only',
].join('\n');

const FAILURE: ExitCode = 1;

export function renderCommand(argv: readonly string[], io: Io): ExitCode {
  if (argv.length > 1 || argv.some((argument) => argument.startsWith('--'))) {
    io.print(USAGE);
    return FAILURE;
  }
  const file = argv[0] ?? io.puzzleFile;
  let text: string;
  try {
    text = io.readFile(file);
  } catch {
    io.print(`Cannot read ${file}: run generate first, or name a puzzle file`);
    return FAILURE;
  }
  const definition = readDefinition(text);
  if (typeof definition === 'string') {
    io.print(definition);
    return FAILURE;
  }
  let rendered: RenderedPuzzle;
  try {
    rendered = renderPuzzle(definition);
  } catch (error) {
    // Elements are checked as they are drawn; a stored definition may hold one this version cannot draw.
    io.print(error instanceof Error ? error.message : String(error));
    return FAILURE;
  }
  const matrix = { file: join(io.svgFolder, 'matrix.svg'), svg: rendered.matrix };
  const options = rendered.options.map(({ letter, svg }) => ({ letter, file: join(io.svgFolder, `option-${letter}.svg`), svg }));
  for (const { file: path, svg } of [matrix, ...options]) io.writeFile(path, svg);
  io.print(JSON.stringify({ matrix, options }, null, 2));
  return 0;
}
