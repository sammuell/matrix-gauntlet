/** Dispatches the command line to the subcommands. */

import type { Io } from './io.ts';
import type { ExitCode } from './report.ts';
import { verifyCommand } from './verifyCommand.ts';

type Command = (argv: readonly string[], io: Io) => ExitCode;

const COMMANDS: Readonly<Record<string, { readonly summary: string; readonly run: Command }>> = {
  verify: { summary: 'verify <puzzle.json>   check a puzzle for a unique solution, counter-rules and design rules', run: verifyCommand },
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
