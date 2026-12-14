/** `gauntlet level N` and `gauntlet diff A B`: what a level allows, from the specs and the level parameters. */

import type { Io } from '../io.ts';
import { isLevel, toRoman, type Level } from '../level.ts';
import { levelDraw } from '../generator/levels.ts';
import type { ExitCode } from '../report.ts';
import { earlierGroups, newGroups } from '../generator/groups.ts';

function levelLabel(level: Level): string {
  return `Level ${toRoman(level)}`;
}

function parseLevel(text: string | undefined): Level | string {
  const value = Number(text);
  return isLevel(value) ? value : `Not a level: ${String(text)}; expected a number from 1 to 10`;
}

const HIDDEN_FIELD_TEXT = { never: 'none', maybe: 'at most 1', always: 'always' } as const;

/** The parameters of a level as labeled values, in the order they are printed. */
function parameters(level: Level): readonly (readonly [string, string])[] {
  const draw = levelDraw(level);
  return [
    ['Layers', String(draw.layers)],
    ['Field classes', draw.fieldClasses.join(', ')],
    ['Line styles', draw.lineStyles.join(', ')],
    ['Hidden field', HIDDEN_FIELD_TEXT[draw.hidden]],
    ['Noise', draw.noise ? 'up to 1' : 'none'],
  ];
}

export function levelCommand(argv: readonly string[], io: Io): ExitCode {
  const level = parseLevel(argv[0]);
  if (typeof level === 'string') {
    io.print(level);
    return 1;
  }
  const lines = [
    levelLabel(level),
    ...parameters(level).map(([label, value]) => `${label}: ${value}`),
    `New: ${newGroups(level).join(', ')}`,
    `Earlier: ${earlierGroups(level).join(', ') || '–'}`,
  ];
  io.print(lines.join('\n'));
  return 0;
}

export function diffCommand(argv: readonly string[], io: Io): ExitCode {
  const [from, to] = [parseLevel(argv[0]), parseLevel(argv[1])];
  if (typeof from === 'string' || typeof to === 'string') {
    io.print(typeof from === 'string' ? from : String(to));
    return 1;
  }
  const changed = parameters(from).flatMap(([label, before], index) => {
    const after = parameters(to)[index]?.[1];
    return after === undefined || after === before ? [] : [`${label}: ${before} → ${after}`];
  });
  const known = new Set([...newGroups(from), ...earlierGroups(from)]);
  const gained = [...newGroups(to), ...earlierGroups(to)].filter((group) => !known.has(group));
  io.print([`${levelLabel(from)} → ${levelLabel(to)}`, ...changed, `New: ${gained.join(', ') || '–'}`].join('\n'));
  return 0;
}
