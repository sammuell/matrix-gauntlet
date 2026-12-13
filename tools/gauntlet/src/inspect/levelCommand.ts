/** `gauntlet level N` and `gauntlet diff A B`: what a level allows, from the specs and the level parameters. */

import type { Io } from '../io.ts';
import {
  fieldClassesAt,
  isLevel,
  layersAt,
  lineStylesAt,
  maxHiddenAt,
  minHiddenAt,
  MAX_NOISE_FEATURES,
  NOISE_FROM_LEVEL,
  toRoman,
  type Level,
} from '../levels.ts';
import type { ExitCode } from '../report.ts';
import { earlierGroups, newGroups } from '../rules/groups.ts';

function levelLabel(level: Level): string {
  return `Level ${toRoman(level)}`;
}

function parseLevel(text: string | undefined): Level | string {
  const value = Number(text);
  return isLevel(value) ? value : `Not a level: ${String(text)}; expected a number from 1 to 10`;
}

function hiddenField(level: Level): string {
  if (minHiddenAt(level) > 0) return 'always';
  return maxHiddenAt(level) > 0 ? 'at most 1' : 'none';
}

function noise(level: Level): string {
  return level >= NOISE_FROM_LEVEL ? `up to ${MAX_NOISE_FEATURES}` : 'none';
}

/** The parameters of a level as labeled values, in the order they are printed. */
function parameters(level: Level): readonly (readonly [string, string])[] {
  return [
    ['Layers', String(layersAt(level))],
    ['Field classes', fieldClassesAt(level).join(', ')],
    ['Line styles', lineStylesAt(level).join(', ')],
    ['Hidden field', hiddenField(level)],
    ['Noise', noise(level)],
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
