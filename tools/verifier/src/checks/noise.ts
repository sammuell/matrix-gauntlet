/**
 * #11 Noise looks random: it forms no rule in any line or across the matrix, it does not single out
 * the solution, and it does not hide a rotation behind rotation noise.
 */

import { lineValues, linesOf, scopeWord, type LineScope } from '../matrix.ts';
import { formatValue } from '../features.ts';
import { optionValue, type Feature } from '../model.ts';
import { MAX_STEP } from '../rules/descriptionLength.ts';
import { rulesFor } from '../rules/index.ts';
import { wrapFor } from '../rules/scale.ts';
import { LINE_SCOPES, ruleHolds } from '../rules/types.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

const MATRIX_PATTERNS = ['latin', 'distributeThree'];
const TURNING_FAMILIES = ['symmetryStep'];

function linePattern(feature: Feature, values: readonly [number, number, number]): string | null {
  const [a, b, c] = values;
  if (a === b && b === c) return 'constant';
  if (feature.kind.type !== 'ordinal' && feature.kind.type !== 'cyclic') return null;
  const wrap = wrapFor(feature.kind);
  for (let step = -MAX_STEP; step <= MAX_STEP; step++) {
    if (step !== 0 && wrap(a + step) === b && wrap(b + step) === c) return 'a progression';
  }
  return null;
}

function linePatterns(feature: Feature): readonly Finding[] {
  return LINE_SCOPES.flatMap((scope: LineScope) =>
    linesOf(scope).flatMap((line, index) => {
      const pattern = linePattern(feature, lineValues(feature.values, line));
      return pattern === null ? [] : [finding('noise', 'error', feature.name, `noise forms ${pattern} in ${scopeWord(scope)} ${index + 1}`)];
    }),
  );
}

function matrixPatterns(feature: Feature): readonly Finding[] {
  return rulesFor(feature.kind, feature.attribute)
    .filter((rule) => MATRIX_PATTERNS.includes(rule.id.family) && ruleHolds(rule, feature.values))
    .map((rule) => finding('noise', 'error', feature.name, `noise forms ${rule.key}`));
}

function extremeSolution(context: CheckContext, feature: Feature): readonly Finding[] {
  const values = context.puzzle.options.map((option) => optionValue(option, feature.name));
  const solution = values[context.puzzle.answer];
  if (solution === undefined) return [];
  const others = values.filter((_value, index) => index !== context.puzzle.answer);
  if (feature.kind.type === 'ordinal' || feature.kind.type === 'cyclic') {
    if (others.every((value) => value < solution)) return [finding('noise', 'error', feature.name, 'the solution has the only largest value')];
    if (others.every((value) => value > solution)) return [finding('noise', 'error', feature.name, 'the solution has the only smallest value')];
    return [];
  }
  return others.includes(solution) ? [] : [finding('noise', 'error', feature.name, `the solution alone has ${formatValue(feature.kind, solution)}`)];
}

function hidesTurning(context: CheckContext, feature: Feature): readonly Finding[] {
  if (feature.attribute !== 'rotation') return [];
  const turning = context.layers.some((layer) => {
    const rule = layer.rule;
    if (rule === null) return false;
    if (layer.attribute === 'rotation') return true;
    const post = rule.params['post'];
    return TURNING_FAMILIES.includes(rule.family) || (typeof post === 'string' && post !== 'complement');
  });
  return turning ? [finding('noise', 'error', feature.name, 'rotation noise next to a turning or mirroring rule')] : [];
}

export const noise: Check = {
  name: 'noise',
  run: (context) =>
    context.puzzle.features
      .filter((feature) => feature.role === 'noise')
      .flatMap((feature) => [
        ...linePatterns(feature),
        ...matrixPatterns(feature),
        ...extremeSolution(context, feature),
        ...hidesTurning(context, feature),
      ]),
};
