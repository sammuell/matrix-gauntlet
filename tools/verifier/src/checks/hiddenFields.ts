/** #9 Presence of the hidden field per level, and enough visible lines for operations. */

import { isOnLine, linesOf, scopeWord, type Line } from '../matrix.ts';
import { maxHiddenAt, minHiddenAt, toRoman } from '../levels.ts';
import type { Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

function countProblems(context: CheckContext): readonly Finding[] {
  const { level, hidden } = context.puzzle;
  if (hidden.length > 1) {
    return [finding('hiddenFields', 'error', null, `a puzzle has at most one hidden field, found ${hidden.length}`)];
  }
  if (hidden.length > maxHiddenAt(level)) {
    return [finding('hiddenFields', 'error', null, `level ${toRoman(level)} allows no hidden field, found ${hidden.length}`)];
  }
  if (hidden.length < minHiddenAt(level)) {
    return [finding('hiddenFields', 'error', null, `level ${toRoman(level)} needs a hidden field`)];
  }
  return [];
}

/**
 * Where the hidden field sits relative to the "?": on levels VI–VII it shares its row or column (one extra
 * incomplete line), on level X never (two extra), on levels VIII–IX anywhere. Levels V–VI have no hidden field
 * before VI (see countProblems).
 */
function positionProblems(context: CheckContext): readonly Finding[] {
  const { level, hidden, question } = context.puzzle;
  if (hidden.length === 0) return [];
  const [position] = hidden;
  if (position === undefined) return [];
  const sharesLine = position.row === question.row || position.column === question.column;
  if ((level === 6 || level === 7) && !sharesLine) {
    return [finding('hiddenFields', 'error', null, `level ${toRoman(level)} puts the hidden field in the row or column of the "?"`)];
  }
  if (level === 10 && sharesLine) {
    return [finding('hiddenFields', 'error', null, 'level X puts the hidden field neither in the row nor in the column of the "?"')];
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
  run: (context) => [
    ...countProblems(context),
    ...positionProblems(context),
    ...context.layers.flatMap((layer) => operationProblems(context, layer)),
  ],
};
