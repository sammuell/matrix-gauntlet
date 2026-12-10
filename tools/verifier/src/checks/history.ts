/** #13 The puzzle differs from the previous one: field of the "?", rule combination, anchor. */

import { samePosition } from '../matrix.ts';
import { fieldClassesAt, type Level } from '../levels.ts';
import { formatRuleId, parseRuleId } from '../rules/id.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

function normalized(rule: string): string {
  try {
    return formatRuleId(parseRuleId(rule));
  } catch {
    return rule;
  }
}

/** Levels whose only field with a weight is A (bottom right): the "?" cannot move, so the skill drops the rule. */
function hasSingleField(level: Level): boolean {
  const classes = fieldClassesAt(level);
  return classes.length === 1 && classes[0] === 'A';
}

function sameRules(context: CheckContext, previous: readonly string[]): boolean {
  const current = context.ruled.flatMap((feature) => (feature.rule === null ? [] : [formatRuleId(feature.rule)])).sort();
  const before = previous.map(normalized).sort();
  return current.length === before.length && current.every((rule, index) => rule === before[index]);
}

export const history: Check = {
  name: 'history',
  run: (context) => {
    const previous = context.puzzle.history;
    if (previous === null) return [];
    const findings: Finding[] = [];
    if (!hasSingleField(context.puzzle.level) && samePosition(previous.question, context.puzzle.question)) {
      findings.push(finding('history', 'error', null, 'the "?" is on the same field as in the previous puzzle'));
    }
    if (sameRules(context, previous.rules)) findings.push(finding('history', 'error', null, 'same rule combination as the previous puzzle'));
    if (previous.anchor === context.puzzle.anchor) findings.push(finding('history', 'error', null, 'same anchor as the previous puzzle'));
    return findings;
  },
};
