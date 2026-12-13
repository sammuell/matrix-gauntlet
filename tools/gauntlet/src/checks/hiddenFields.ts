/** #9 At most one hidden field, and enough visible lines for operations. */

import { isOnLine, linesOf, scopeWord, type Line } from '../matrix.ts';
import type { Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

function countProblems(context: CheckContext): readonly Finding[] {
  const { hidden } = context.puzzle;
  return hidden.length > 1 ? [finding('hiddenFields', 'error', null, `a puzzle has at most one hidden field, found ${hidden.length}`)] : [];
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
  run: (context) => [
    ...countProblems(context),
    ...context.layers.flatMap((layer) => operationProblems(context, layer)),
  ],
};
