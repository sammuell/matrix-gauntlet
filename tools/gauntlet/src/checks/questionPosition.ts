/** #8 The "?" sits on a field the level uses, and on a field every operation can compute. */

import { fieldClass, positionInLine } from '../matrix.ts';
import { fieldClassesAt, INVERSE_PROBLEMS_FROM_LEVEL, toRoman } from '../levels.ts';
import type { Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

const LAST_FIELD = 2;

function classProblem(context: CheckContext): readonly Finding[] {
  const { level, question } = context.puzzle;
  const fieldClassOfQuestion = fieldClass(question);
  if (fieldClassesAt(level).includes(fieldClassOfQuestion)) return [];
  return [finding('questionPosition', 'error', null, `class ${fieldClassOfQuestion} is not used on level ${toRoman(level)}`)];
}

function operationProblem(context: CheckContext, layer: Feature): readonly Finding[] {
  const rule = context.intendedRule(layer);
  if (rule === undefined || rule.form !== 'line' || rule.operation === 'none') return [];
  if (positionInLine(rule.scope, context.puzzle.question) === LAST_FIELD) return [];
  if (rule.operation === 'forwardOnly') {
    return [finding('questionPosition', 'error', layer.name, `${rule.key} cannot be computed backward, so the "?" must be on field 3`)];
  }
  if (context.puzzle.level < INVERSE_PROBLEMS_FROM_LEVEL) {
    return [finding('questionPosition', 'error', layer.name, `inverse problems start at level ${toRoman(INVERSE_PROBLEMS_FROM_LEVEL)}`)];
  }
  return [];
}

export const questionPosition: Check = {
  name: 'questionPosition',
  run: (context) => [...classProblem(context), ...context.layers.flatMap((layer) => operationProblem(context, layer))],
};
