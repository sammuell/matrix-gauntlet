/**
 * #10 The hidden field makes the solver work: some obvious alternative rule fits a fully visible line and
 * fails only on a partly hidden one.
 */

import { ALL_POSITIONS, isOnLine, linesOf, type Line, type LineScope } from '../matrix.ts';
import type { Feature } from '../model.ts';
import { rulesFor } from '../rules/index.ts';
import type { Rule } from '../rules/types.ts';
import { solveRule } from '../solve.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check } from './types.ts';

const VISIBLE_LINE_SCOPES: readonly LineScope[] = ['row', 'column'];

function fullyVisibleLines(context: CheckContext, scope: LineScope): readonly Line[] {
  const { hidden, question } = context.puzzle;
  return linesOf(scope).filter((line) => !isOnLine(line, question) && !hidden.some((position) => isOnLine(line, position)));
}

/** Line rules and symbolic matrix rules; other matrix rules say nothing about a single line. */
function judgesSingleLines(rule: Rule): rule is Rule & { readonly id: { readonly scope: LineScope } } {
  const scope = rule.id.scope;
  return VISIBLE_LINE_SCOPES.some((candidate) => candidate === scope) && (rule.form === 'line' || rule.symbolic);
}

function excludedByPartlyHiddenLine(context: CheckContext, layer: Feature): boolean {
  const intended = context.intendedRule(layer);
  if (intended === undefined) return true;
  const view = context.baseView(layer);
  const budget = intended.descriptionLength + context.margin;
  const consistent = new Set(context.candidatesOf(view).map((candidate) => candidate.rule.key));
  return rulesFor(layer.kind, layer.attribute).some((rule) => {
    if (rule.key === intended.key || rule.descriptionLength > budget || consistent.has(rule.key) || !judgesSingleLines(rule)) return false;
    const scope = VISIBLE_LINE_SCOPES.find((candidate) => candidate === rule.id.scope) ?? 'row';
    return fullyVisibleLines(context, scope).some((line) => {
      const unknown = ALL_POSITIONS.filter((position) => !isOnLine(line, position));
      return solveRule(context.puzzle, view, rule, { unknown, firstOnly: true, meter: context.meter }) !== null;
    });
  });
}

export const realWork: Check = {
  name: 'realWork',
  dependsOn: 'matrix',
  run: (context) => {
    if (context.puzzle.hidden.length === 0) return [];
    if (context.layers.some((layer) => excludedByPartlyHiddenLine(context, layer))) return [];
    const message = 'no obvious alternative rule fits a fully visible line and fails only on a partly hidden one';
    return [finding('realWork', 'error', null, message)];
  },
};
