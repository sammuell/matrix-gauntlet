/** #12 The puzzle fits its level: layers, rule levels, noise, the hidden field, line styles, visible places. */

import { formatValue } from '../features.ts';
import { layoutOf } from '../layouts.ts';
import {
  isLevel,
  layersAt,
  lineStylesAt,
  MAX_LAYERS,
  MAX_NOISE_FEATURES,
  NOISE_FROM_LEVEL,
  NOISE_OR_HIDDEN_UNTIL_LEVEL,
  ruleLevelsNamedAt,
  toRoman,
  type Level,
} from '../levels.ts';
import { optionValue, type Feature } from '../model.ts';
import type { RuleId } from '../rules/id.ts';
import { fillsEmptyPlaces } from '../rules/sets.ts';
import type { CheckContext } from './context.ts';
import { finding, type Check, type Finding } from './types.ts';

/** Inverting places without visible places starts at level III (references/rules.md, card "Inversion"). */
const INVERSION_WITHOUT_GRID_FROM_LEVEL: Level = 3;
/** The level on which layers in different directions are new. */
const DIRECTIONS_LEVEL: Level = 4;
const ALL_LEVELS: readonly Level[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function layerCount(context: CheckContext): readonly Finding[] {
  const count = context.layers.length;
  if (count > MAX_LAYERS) return [finding('levelConformance', 'error', null, `at most ${MAX_LAYERS} layers, found ${count}`)];
  const level = context.puzzle.level;
  const expected = layersAt(level);
  if (expected === count) return [];
  const message = `level ${toRoman(level)} uses ${expected} layer${expected === 1 ? '' : 's'}, found ${count}`;
  return [finding('levelConformance', 'error', null, message)];
}

function ruleLevels(context: CheckContext): readonly Finding[] {
  const level = context.puzzle.level;
  const above = context.ruled.flatMap((feature) => {
    const rule = context.intendedRule(feature);
    if (rule === undefined || rule.level <= level) return [];
    const message = `${rule.key} belongs to level ${toRoman(rule.level)}, above level ${toRoman(level)}`;
    return [finding('levelConformance', 'error', feature.name, message)];
  });
  const levels = context.layers.map((layer) => context.intendedRule(layer)?.level);
  const allKnown = levels.every((ruleLevel) => ruleLevel !== undefined);
  const named = ruleLevelsNamedAt(level);
  const current = allKnown && context.layers.length > 0 && !hasOpposedDirections(context) && !levels.some((ruleLevel) => ruleLevel !== undefined && named.includes(ruleLevel))
    ? [finding('levelConformance', 'error', null, `no layer uses a rule of level ${toRoman(level)}`)]
    : [];
  return [...above, ...current];
}

type Direction = 'row' | 'column' | 'both';

/** Latin holds in every row and every column at once, so it runs in another direction than any layer by row or by column. */
const BOTH_DIRECTIONS_FAMILIES: readonly string[] = ['latin'];

function directionOf(rule: RuleId | null): Direction | null {
  if (rule === null) return null;
  if (BOTH_DIRECTIONS_FAMILIES.includes(rule.family)) return 'both';
  return rule.scope === 'row' || rule.scope === 'column' ? rule.scope : null;
}

/** On level IV, two layers in different directions are the novelty of the level (SKILL.md, "Earlier rules stay allowed"). */
function hasOpposedDirections(context: CheckContext): boolean {
  if (context.puzzle.level !== DIRECTIONS_LEVEL) return false;
  const directions = new Set(context.layers.map((layer) => directionOf(layer.rule)).filter((direction) => direction !== null));
  return directions.size > 1;
}

function noiseRules(context: CheckContext): readonly Finding[] {
  const { level, hidden } = context.puzzle;
  const noiseCount = context.puzzle.features.filter((feature) => feature.role === 'noise').length;
  if (noiseCount === 0) return [];
  const problems: string[] = [];
  if (level < NOISE_FROM_LEVEL) problems.push(`noise starts at level ${toRoman(NOISE_FROM_LEVEL)}`);
  if (noiseCount > MAX_NOISE_FEATURES) problems.push(`at most ${MAX_NOISE_FEATURES} noise feature, found ${noiseCount}`);
  if (level >= NOISE_FROM_LEVEL && level <= NOISE_OR_HIDDEN_UNTIL_LEVEL && hidden.length > 0) {
    problems.push('levels VI and VII use noise or a hidden field, not both');
  }
  return problems.map((problem) => finding('levelConformance', 'error', null, problem));
}

function usedValues(context: CheckContext, feature: Feature): ReadonlySet<number> {
  return new Set([...feature.values.flat(), ...context.puzzle.options.map((option) => optionValue(option, feature.name))]);
}

function firstLevelWith(style: string): Level | undefined {
  return ALL_LEVELS.find((level) => isLevel(level) && lineStylesAt(level).includes(style));
}

function lineStyles(context: CheckContext): readonly Finding[] {
  const level = context.puzzle.level;
  return context.puzzle.features
    .filter((feature) => feature.attribute === 'lineStyle')
    .flatMap((feature) =>
      [...usedValues(context, feature)].flatMap((value) => {
        const style = formatValue(feature.kind, value);
        if (lineStylesAt(level).includes(style)) return [];
        const first = firstLevelWith(style);
        const when = first === undefined ? 'not a line style of the skill' : `not used before level ${toRoman(first)}`;
        return [finding('levelConformance', 'error', feature.name, `line style ${style} is ${when}`)];
      }),
    );
}

function fillsEmpty(feature: Feature, level: Level): string | null {
  const rule = feature.rule;
  if (rule === null) return null;
  const op = rule.params['op'];
  if (rule.family === 'setOperation' && typeof op === 'string' && fillsEmptyPlaces(op)) return op;
  if (rule.params['post'] === 'complement') return 'complement';
  if (rule.family === 'inversion' && level < INVERSION_WITHOUT_GRID_FROM_LEVEL) return 'inversion';
  return null;
}

function visiblePlaces(context: CheckContext): readonly Finding[] {
  return context.layers.flatMap((layer) => {
    if (layer.kind.type !== 'placeset' || layoutOf(layer.kind.layout).placesVisible) return [];
    const operation = fillsEmpty(layer, context.puzzle.level);
    return operation === null ? [] : [finding('levelConformance', 'error', layer.name, `${operation} needs visible places (a grid anchor)`)];
  });
}

export const levelConformance: Check = {
  name: 'levelConformance',
  run: (context) => [
    ...layerCount(context),
    ...ruleLevels(context),
    ...noiseRules(context),
    ...lineStyles(context),
    ...visiblePlaces(context),
  ],
};
