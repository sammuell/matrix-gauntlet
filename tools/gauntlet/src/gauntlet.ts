/** Dispatches the command line to the subcommands. */

import type { Io } from './io.ts';
import type { ExitCode } from './report.ts';
import { difficultyCommand } from './inspect/difficultyCommand.ts';
import { explainCommand } from './inspect/explainCommand.ts';
import { diffCommand, levelCommand } from './inspect/levelCommand.ts';
import { matrixCommand } from './inspect/matrixCommand.ts';
import { exportCommand } from './exportCommand.ts';
import { generateCommand } from './generateCommand.ts';
import { layersCommand } from './layersCommand.ts';
import { renderCommand } from './renderCommand.ts';
import { tryCommand } from './tryCommand.ts';
import { verifyCommand } from './verifyCommand.ts';

type Command = (argv: readonly string[], io: Io) => ExitCode;

const COMMANDS: Readonly<Record<string, { readonly summary: string; readonly run: Command }>> = {
  verify: { summary: 'verify <puzzle.json>              check a puzzle for a unique solution, counter-rules and design rules', run: verifyCommand },
  level: { summary: 'level <N>                        what level N allows and names as new', run: levelCommand },
  diff: { summary: 'diff <A> <B>                     what changes from level A to level B', run: diffCommand },
  explain: { summary: 'explain <rule id> [--carrier x]  contributions, level, type and difficulty of a rule', run: explainCommand },
  matrix: { summary: 'matrix                           every weight of the rule specs and of the puzzle', run: matrixCommand },
  generate: { summary: 'generate --level N [--after wrong]  one complete puzzle: scene, solution block, difficulty', run: generateCommand },
  render: { summary: 'render [<puzzle.json>]           the matrix and the options of a puzzle as SVG', run: renderCommand },
  layers: { summary: 'layers                           the layers of a stroke overlay as small matrices, after the answer', run: layersCommand },
  try: { summary: 'try <rule id>@<feature>          would this idea have solved the previous puzzle?', run: tryCommand },
  difficulty: { summary: 'difficulty <puzzle.json>         the parts and the sum of a puzzle\'s difficulty', run: difficultyCommand },
  export: { summary: 'export --levels 1-10 --count N    a stock of verified puzzles as pool records, one JSON line each', run: exportCommand },
};

const USAGE = [
  'Usage: node gauntlet.mjs <command> [arguments]',
  'Commands:',
  ...Object.values(COMMANDS).map((command) => `  ${command.summary}`),
].join('\n');

export function run(argv: readonly string[], io: Io): ExitCode {
  const [name, ...rest] = argv;
  const command = name === undefined ? undefined : COMMANDS[name];
  if (command === undefined) {
    io.print(USAGE);
    return 1;
  }
  return command.run(rest, io);
}
