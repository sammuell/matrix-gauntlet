/** #2 The intended rule holds, gives exactly the solution, and its parameters are allowed by the skill. */

import { formatRuleId, type ParamValue } from '../rules/id.ts';
import { ruleHolds, type Rule } from '../rules/types.ts';
import { MAX_SPIRAL_STEP } from '../rules/descriptionLength.ts';
import { solveRule } from '../solve.ts';
import type { Feature } from '../model.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

const STEP_PARAMS = ['step', 'across', 'down'] as const;
/** A progression with step ±n over three fields needs 2n + 1 grades. */
const GRADES_PER_STEP = 2;
/** Size has 4 grades, so a progression on it steps ±1 (docs/drawing.md, "Size"). */
const MAX_SIZE_STEP = 1;
/** Sizes are seen as areas, so the skill puts no arithmetic on size (docs/rules.md, card "Arithmetic"). */
const ARITHMETIC_FAMILIES: readonly string[] = ['linear', 'absoluteDifference', 'constantSum'];
/** Attributes that carry no arithmetic: size, and the number of corners of a single shape. */
const NO_ARITHMETIC: readonly string[] = ['size', 'corners'];

function stepsOf(rule: Rule): readonly number[] {
  return STEP_PARAMS.map((key) => rule.id.params[key]).filter((value: ParamValue | undefined): value is number => typeof value === 'number');
}

function parameterProblems(feature: Feature, rule: Rule): readonly string[] {
  const kind = feature.kind;
  const attribute = feature.attribute;
  const arithmetic = attribute !== null && NO_ARITHMETIC.includes(attribute) && ARITHMETIC_FAMILIES.includes(rule.id.family) ? [`${attribute} carries no arithmetic`] : [];
  return [...arithmetic, ...stepProblems(feature, rule, kind)];
}

function stepProblems(feature: Feature, rule: Rule, kind: Feature['kind']): readonly string[] {
  return stepsOf(rule).flatMap((step) => {
    const size = Math.abs(step);
    if (kind.type === 'cyclic' && size * 2 === kind.size) return ['a step of half a cycle cannot tell forward from backward'];
    if (kind.type !== 'ordinal') return [];
    const needed = GRADES_PER_STEP * size + 1;
    const problems: string[] = [];
    if (kind.max - kind.min + 1 < needed) problems.push(`a step of ±${size} needs at least ${needed} grades`);
    if (feature.attribute === 'size' && size > MAX_SIZE_STEP) problems.push(`size has 4 grades and carries no ±${size}`);
    if (feature.attribute === 'spiral' && size > MAX_SPIRAL_STEP) problems.push(`a spiral steps at most ±${MAX_SPIRAL_STEP} per end`);
    return problems;
  });
}

function constantProblems(feature: Feature): readonly string[] {
  if (feature.role !== 'constant') return [];
  return new Set(feature.values.flat()).size === 1 ? [] : ['a constant feature has the same value in all nine fields'];
}

function checkFeature(context: CheckContext, feature: Feature): readonly Finding[] {
  if (feature.rule === null) return [];
  const rule = context.intendedRule(feature);
  const key = formatRuleId(feature.rule);
  if (rule === undefined) return [finding('intendedRule', 'unsupported', feature.name, `${key} is not supported; check it by hand`)];
  const problems = [...constantProblems(feature), ...parameterProblems(feature, rule)];
  if (!ruleHolds(rule, feature.values)) problems.push(`${key} does not hold in the full matrix`);
  else {
    const solutions = solveRule(context.puzzle, context.baseView(feature), rule, { meter: context.meter });
    const count = solutions?.size ?? 0;
    if (count > 1) problems.push(`${key} leaves ${count} values for the "?"`);
  }
  return problems.map((problem) => finding('intendedRule', 'error', feature.name, problem));
}

export const intendedRule: Check = {
  name: 'intendedRule',
  dependsOn: 'matrix',
  run: (context) => context.ruled.flatMap((feature) => checkFeature(context, feature)),
};
