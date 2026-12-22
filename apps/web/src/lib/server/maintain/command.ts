/** The maintainer's command line (contracts/maintainer-commands.md): one command per job, its arguments checked. */

import type { Day } from '../clock.ts';

export type Command =
  | { readonly name: 'migrate' }
  | { readonly name: 'renew-pool' }
  | { readonly name: 'import'; readonly file: string }
  | { readonly name: 'schedule'; readonly from: Day; readonly days: number }
  | { readonly name: 'explanations'; readonly file: string }
  | { readonly name: 'stats'; readonly from: Day; readonly to: Day };

export type Refusal = { readonly error: string };

export const USAGE = 'Usage: maintain migrate | import <file> | schedule --from <YYYY-MM-DD> --days <n> | explanations <file> | stats --from <YYYY-MM-DD> --to <YYYY-MM-DD> | renew-pool';

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseCommand(argv: readonly string[]): Command | Refusal {
  const [name, ...rest] = argv;
  switch (name) {
    case 'migrate':
    case 'renew-pool':
      return { name };
    case 'import':
    case 'explanations':
      return rest[0] === undefined ? { error: `${name} needs a file. ${USAGE}` } : { name, file: rest[0] };
    case 'schedule': {
      const from = dayOption(rest, '--from');
      const days = Number(option(rest, '--days'));
      if (from === undefined) return { error: `schedule needs --from <YYYY-MM-DD>. ${USAGE}` };
      if (!Number.isInteger(days) || days < 1) return { error: `schedule needs --days with a whole number of at least 1. ${USAGE}` };
      return { name, from, days };
    }
    case 'stats': {
      const from = dayOption(rest, '--from');
      const to = dayOption(rest, '--to');
      if (from === undefined || to === undefined) return { error: `stats needs --from and --to as <YYYY-MM-DD>. ${USAGE}` };
      return { name, from, to };
    }
    default:
      return { error: name === undefined ? USAGE : `Unknown command ${name}. ${USAGE}` };
  }
}

function option(args: readonly string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index < 0 ? undefined : args[index + 1];
}

function dayOption(args: readonly string[], flag: string): Day | undefined {
  const value = option(args, flag);
  return value !== undefined && DAY_PATTERN.test(value) ? value : undefined;
}
