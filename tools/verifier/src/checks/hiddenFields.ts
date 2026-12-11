/** #9 Number of hidden fields per level, and enough visible lines for operations. */

import { isOnLine, linesOf, scopeWord, type Line } from '../matrix.ts';
import { maxHiddenAt, minHiddenAt, toRoman } from '../levels.ts';
import type { Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

function countProblems(context: CheckContext): readonly Finding[] {
  const { level, hidden } = context.puzzle;
  const max = maxHiddenAt(level);
  const min = minHiddenAt(level);
  if (hidden.length > max) {
    return [finding('hiddenFields', 'error', null, `level ${toRoman(level)} allows at most ${max} hidden field${max === 1 ? '' : 's'}, found ${hidden.length}`)];
  }
  if (hidden.length < min) {
    return [finding('hiddenFields', 'error', null, `level ${toRoman(level)} needs at least ${min} hidden field${min === 1 ? '' : 's'}`)];
  }
  return [];
}

function hasHidden(context: CheckContext, line: Line): boolean {
  return context.puzzle.hidden.some((position) => isOnLine(line, position));
}

/** Operations need a fully visible line, and the line of the "?" may hide nothing else. */
function operationProblems(context: CheckContext, layer: Feature): readonly Finding[] {
  const rule = context.intendedRule(layer);
  if (rule === undefined || rule.form !== 'line' || rule.operation === 'none' || context.puzzle.hidden.length === 0) return [];
  const lines = linesOf(rule.scope);
  const question = context.puzzle.question;
  const word = scopeWord(rule.scope);
  const problems: string[] = [];
  if (!lines.some((line) => !hasHidden(context, line) && !isOnLine(line, question))) problems.push(`${rule.key} needs a fully visible ${word}`);
  if (lines.some((line) => isOnLine(line, question) && hasHidden(context, line))) problems.push(`the ${word} with the "?" has another hidden field`);
  return problems.map((problem) => finding('hiddenFields', 'error', layer.name, problem));
}

export const hiddenFields: Check = {
  name: 'hiddenFields',
  run: (context) => [...countProblems(context), ...context.layers.flatMap((layer) => operationProblems(context, layer))],
};
