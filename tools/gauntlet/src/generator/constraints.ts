/** Where the "?" and the hidden field may sit, and which rules need their places shown. */

import { fillsEmptyPlaces } from '../rules/sets.ts';
import { ALL_POSITIONS, isOnLine, lineAt, positionInLine, samePosition, type Index, type Line, type LineScope, type Position } from '../matrix.ts';
import type { Level } from '../level.ts';
import type { Rule } from '../rules/types.ts';
import type { RuleId } from '../rules/id.ts';
import type { HiddenPlacement } from './levels.ts';

/** From this level an invertible operation may have the "?" on field 1 or 2 (an inverse problem). */
export const INVERSE_PROBLEMS_FROM_LEVEL: Level = 7;

/** Field 3 of a line: where an operation is computed forward. */
const LAST_STEP = 2;

/** A rule that computes field 3 from fields 1 and 2 only allows the "?" where that can be solved. */
export function allowsQuestionAt(rule: Rule, position: Position, level: Level): boolean {
  if (rule.form === 'matrix' || rule.operation === 'none') return true;
  if (positionInLine(rule.scope, position) === LAST_STEP) return true;
  return rule.operation === 'invertible' && level >= INVERSE_PROBLEMS_FROM_LEVEL;
}

export function questionPositions(rules: readonly Rule[], level: Level): readonly Position[] {
  return ALL_POSITIONS.filter((position) => rules.every((rule) => allowsQuestionAt(rule, position, level)));
}

/**
 * Rules that need the whole line of the "?" visible: operations, whose line must stay complete, and Distribute Three,
 * which with a second unknown field on that line leaves two values for the "?".
 */
function operationLines(rules: readonly Rule[], question: Position): readonly Line[] {
  return rules.flatMap((rule) => {
    const needsLine = rule.form === 'line' ? rule.operation !== 'none' : rule.id.family === 'distributeThree';
    if (!needsLine || rule.id.scope === 'matrix') return [];
    return [lineAt(rule.id.scope, positionOnLine(rule.id.scope, question))];
  });
}

/** The line of the scope that holds the "?"; a diagonal is its only line. */
function positionOnLine(scope: LineScope, question: Position): Index {
  if (scope === 'row') return question.row;
  if (scope === 'column') return question.column;
  return 0;
}

/** The fields where a hidden field may sit (docs/rules.md, "Incomplete information"). */
export function hiddenPositions(rules: readonly Rule[], question: Position, placement: HiddenPlacement): readonly Position[] {
  const blocked = operationLines(rules, question);
  return ALL_POSITIONS.filter((position) => {
    if (samePosition(position, question)) return false;
    if (blocked.some((line) => isOnLine(line, position))) return false;
    const sharesLine = position.row === question.row || position.column === question.column;
    if (placement === 'sharesLine') return sharesLine;
    if (placement === 'offLine') return !sharesLine;
    return true;
  });
}

/** True when the rule computes onto places that are empty in both fields, so the places must show. */
export function needsVisiblePlaces(id: RuleId): boolean {
  // A complement fills exactly the places that were empty: without them shown, it cannot be seen.
  if (id.family === 'inversion') return true;
  if (id.family !== 'setOperation') return false;
  const { op, post } = id.params;
  return (typeof op === 'string' && fillsEmptyPlaces(op)) || post === 'complement';
}

