/** Command line: node verify.mjs <puzzle.json> [--margin n] [--json] [--widget-out <file>]. */

import { runChecks } from './checks/index.ts';
import { loadPuzzle, PuzzleFormatError } from './model.ts';
import { exitCodeOf, formatJson, formatText, type ExitCode } from './report.ts';
import { widgetData } from './widget.ts';

export interface Io {
  readFile(path: string): string;
  writeFile(path: string, content: string): void;
  print(text: string): void;
}

interface Arguments {
  readonly file: string;
  readonly margin: number;
  readonly json: boolean;
  readonly widgetOut: string | null;
}

const DEFAULT_MARGIN = 1;
const FAILURE: ExitCode = 1;

const USAGE = [
  'Usage: node verify.mjs <puzzle.json> [--margin n] [--json] [--widget-out <file>]',
  '  --margin n         how much more an alternative rule may cost and still count (default 1)',
  '  --json             print the findings as JSON',
  '  --widget-out file  write the data for the widget, without the hidden field and the solution, if no check fails',
  'Exit code: 0 passed, 1 a check failed, 2 a rule is not supported and must be checked by hand.',
].join('\n');

/** Parses the arguments, or returns a message explaining what is wrong. */
function parseArguments(argv: readonly string[]): Arguments | string {
  let file: string | null = null;
  let margin = DEFAULT_MARGIN;
  let json = false;
  let widgetOut: string | null = null;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === '--json') json = true;
    else if (argument === '--margin') {
      margin = Number(argv[++index]);
      if (!Number.isInteger(margin) || margin < 0) return '--margin needs a whole number of at least 0';
    } else if (argument === '--widget-out') {
      widgetOut = argv[++index] ?? null;
      if (widgetOut === null) return '--widget-out needs a file name';
    } else if (argument !== undefined && !argument.startsWith('--') && file === null) file = argument;
    else return `Unknown argument ${String(argument)}`;
  }
  return file === null ? 'Missing puzzle file' : { file, margin, json, widgetOut };
}

function load(io: Io, file: string): ReturnType<typeof loadPuzzle> | string {
  try {
    return loadPuzzle(JSON.parse(io.readFile(file)));
  } catch (error) {
    if (error instanceof PuzzleFormatError) return error.message;
    return `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`;
  }
}

export function main(argv: readonly string[], io: Io): ExitCode {
  const parsed = parseArguments(argv);
  if (typeof parsed === 'string') {
    io.print(`${parsed}\n\n${USAGE}`);
    return FAILURE;
  }
  const puzzle = load(io, parsed.file);
  if (typeof puzzle === 'string') {
    io.print(puzzle);
    return FAILURE;
  }
  const findings = runChecks(puzzle, parsed.margin);
  const exitCode = exitCodeOf(findings);
  io.print(parsed.json ? formatJson(findings) : formatText(findings));
  if (parsed.widgetOut !== null && exitCode !== FAILURE) io.writeFile(parsed.widgetOut, `${JSON.stringify(widgetData(puzzle), null, 2)}\n`);
  return exitCode;
}
