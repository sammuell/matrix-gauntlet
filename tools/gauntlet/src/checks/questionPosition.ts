/** #8 The "?" sits on a field every operation can compute: field 3, or any field for an invertible one. */

import { positionInLine } from '../matrix.ts';
import type { Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

const LAST_FIELD = 2;

function operationProblem(context: CheckContext, layer: Feature): readonly Finding[] {
  const rule = context.intendedRule(layer);
  if (rule === undefined || rule.form !== 'line' || rule.operation === 'none') return [];
  if (positionInLine(rule.scope, context.puzzle.question) === LAST_FIELD) return [];
  if (rule.operation === 'forwardOnly') {
    return [finding('questionPosition', 'error', layer.name, `${rule.key} cannot be computed backward, so the "?" must be on field 3`)];
  }
  return [];
}

export const questionPosition: Check = {
  name: 'questionPosition',
  dependsOn: 'matrix',
  run: (context) => context.layers.flatMap((layer) => operationProblem(context, layer)),
};
