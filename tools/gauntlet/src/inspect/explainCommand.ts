/** `gauntlet explain <rule id> [--carrier name]`: why a rule has its level, type and difficulty. */

import { winnerOf } from '../rules/axes.ts';
import type { FeatureKind } from '../features.ts';
import type { Io } from '../io.ts';
import { toRoman } from '../level.ts';
import { EMPTY_VALUE } from '../rules/descriptionLength.ts';
import { findRule } from '../rules/index.ts';
import type { Rule } from '../rules/types.ts';
import type { ExitCode } from '../report.ts';
import { columns } from './format.ts';

/** One kind per type of feature; the first that has the rule answers. */
const REPRESENTATIVE_KINDS: readonly FeatureKind[] = [
  { type: 'ordinal', min: 1, max: 5 },
  { type: 'cyclic', size: 8 },
  { type: 'placeset', layout: 'corners4' },
  { type: 'symbols', layout: 'corners4' },
  { type: 'sides', capacity: 2 },
];

/** The empty value is a carrier of its own: a nominal feature that shows an empty field. */
const NOMINAL_WITH_EMPTY: FeatureKind = { type: 'nominal', values: ['a', 'b', EMPTY_VALUE] };

function findAnywhere(id: string, carrier: string | null): Rule | undefined {
  if (carrier === EMPTY_VALUE) return findRule(NOMINAL_WITH_EMPTY, id);
  return REPRESENTATIVE_KINDS.map((kind) => findRule(kind, id, carrier)).find((rule) => rule !== undefined);
}

function parseArguments(argv: readonly string[]): { readonly id: string; readonly carrier: string | null } | string {
  let id: string | null = null;
  let carrier: string | null = null;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === '--carrier') {
      carrier = argv[++index] ?? null;
      if (carrier === null || carrier.startsWith('--')) return '--carrier needs a name';
    } else if (argument !== undefined && !argument.startsWith('--') && id === null) id = argument;
    else return `Unknown argument ${String(argument)}`;
  }
  return id === null ? 'Usage: node gauntlet.mjs explain <rule id> [--carrier name]' : { id, carrier };
}

export function explainCommand(argv: readonly string[], io: Io): ExitCode {
  const parsed = parseArguments(argv);
  if (typeof parsed === 'string') {
    io.print(parsed);
    return 1;
  }
  let rule: Rule | undefined;
  try {
    rule = findAnywhere(parsed.id, parsed.carrier);
  } catch (error) {
    io.print(error instanceof Error ? error.message : String(error));
    return 1;
  }
  if (rule === undefined) {
    io.print(`No rule ${parsed.id}${parsed.carrier === null ? '' : ` on carrier ${parsed.carrier}`}`);
    return 1;
  }
  const winner = winnerOf(rule.contributions);
  const rows = rule.contributions.map((entry) => [
    entry.source,
    `${entry.name} = ${entry.value}`,
    `level ${toRoman(entry.level)}`,
    `group ${entry.group}`,
    `difficulty ${entry.difficulty}`,
    entry.toolkit ? '' : 'outside the toolkit',
  ]);
  io.print(
    [
      rule.key,
      columns(rows),
      `Winner: ${winner === undefined ? 'none' : `${winner.source} ${winner.name} = ${winner.value} (level ${toRoman(winner.level)})`}`,
      `Rule level: ${toRoman(rule.level)}`,
      `Rule type: ${rule.type}`,
      `Difficulty: ${rule.difficulty}`,
      `Description length: ${rule.descriptionLength}`,
    ].join('\n'),
  );
  return 0;
}
