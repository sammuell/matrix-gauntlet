/** Every rule the generator may draw on a level, with the carrier it runs on. */

import type { LayoutName } from '../layouts.ts';
import type { Level } from '../level.ts';
import { layoutTakes } from '../strokeFigures.ts';
import { PROGRESSION_STEP, numericValues } from '../rules/axes.ts';
import { rulesFor } from '../rules/index.ts';
import type { Rule } from '../rules/types.ts';
import { CARRIERS, layoutsOf, type Carrier } from './carriers.ts';
import type { FeatureKind } from '../features.ts';

export interface Candidate {
  readonly carrier: Carrier;
  /** The layout of the places; null for carriers without places. */
  readonly layout: LayoutName | null;
  /** One of the three values is an empty field. */
  readonly withEmpty: boolean;
  readonly rule: Rule;
}

/** Level X draws no rule of its own level: its novelty is a rule of level VII–IX. */
const MAX_DRAWN_RULE_LEVEL: Level = 9;

const EMPTY_FAMILIES = ['latin', 'distributeThree'];

/**
 * The coefficients of fields 1 and 2 in the linear rules that are drawn: the sum and both differences. The others
 * (one field alone, both subtracted) stay in the catalog, so the verifier still finds them as counter-rules.
 */
const DRAWN_COEFFICIENTS: readonly (readonly [number, number])[] = [[1, 1], [1, -1], [-1, 1]];

function isDrawnForm(rule: Rule): boolean {
  if (rule.id.family !== 'linear') return true;
  return DRAWN_COEFFICIENTS.some(([a, b]) => rule.id.params['a'] === a && rule.id.params['b'] === b);
}

/** The size of the largest step a rule takes, for the limit of its carrier; 0 for rules without steps. */
export function stepSize(rule: Rule): number {
  const { family, params } = rule.id;
  const sizes = (keys: readonly string[]): number[] => keys.map((key) => params[key]).filter((value): value is number => typeof value === 'number').map(Math.abs);
  if (family === 'progression' || family === 'sequence') return Math.max(0, ...sizes(['step', 'across', 'down']));
  const { first, change } = params;
  if (typeof first !== 'number' || typeof change !== 'number') return 0;
  if (family === 'variableStep') return Math.max(Math.abs(first), Math.abs(first + change));
  if (family === 'stepByLine') return Math.max(Math.abs(first), Math.abs(first + change), Math.abs(first + 2 * change));
  return 0;
}

/** A step group is a ceiling: stepTwo allows steps up to 2, stepThree up to 3. Other groups have none. */
export function stepCeiling(group: string): number | undefined {
  const ceilings = numericValues(PROGRESSION_STEP).filter((size) => PROGRESSION_STEP.values[String(size)]?.group === group);
  return ceilings[0];
}

/** Whether a rule is in the pool of a group at a level: the rules of that type, and the smaller steps of a step group. */
export function inGroup(rule: Rule, group: string): boolean {
  if (rule.type === group) return true;
  const ceiling = stepCeiling(group);
  return ceiling !== undefined && rule.id.family === 'progression' && stepSize(rule) <= ceiling;
}

function variantsOf(carrier: Carrier): readonly { readonly layout: LayoutName | null; readonly withEmpty: boolean }[] {
  const layouts = layoutsOf(carrier);
  const empties = carrier.canBeEmpty ? [false, true] : [false];
  return layouts.flatMap((layout) => empties.map((withEmpty) => ({ layout, withEmpty })));
}

/** A step of s over three fields needs 2s + 1 grades of an ordered scale, e.g. ±2 and ±3 never fit a count of 1–4. */
function fitsScale(rule: Rule, kind: FeatureKind): boolean {
  return kind.type !== 'ordinal' || 2 * stepSize(rule) + 1 <= kind.max - kind.min + 1;
}

const cache = new Map<string, readonly Candidate[]>();
const groupCache = new Map<string, readonly Candidate[]>();

/** The candidates of a level that are in a group; cached because every layer draw asks for it. */
export function candidatesInGroup(level: Level, lineStyles: readonly string[], group: string): readonly Candidate[] {
  const key = `${level}:${lineStyles.length}:${group}`;
  const known = groupCache.get(key);
  if (known !== undefined) return known;
  const found = candidatesAt(level, lineStyles).filter((candidate) => inGroup(candidate.rule, group));
  groupCache.set(key, found);
  return found;
}

/** All candidates of a level with the line styles it allows. */
export function candidatesAt(level: Level, lineStyles: readonly string[]): readonly Candidate[] {
  const key = `${level}:${lineStyles.length}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const found = CARRIERS.filter((carrier) => lineStyles.length >= carrier.minLineStyles).flatMap((carrier) =>
    variantsOf(carrier).flatMap(({ layout, withEmpty }) => {
      const kind = carrier.kindOf({ lineStyles, layout, withEmpty });
      return rulesFor(kind, carrier.attribute)
        .filter((rule) => rule.toolkit && rule.level <= Math.min(level, MAX_DRAWN_RULE_LEVEL))
        .filter(isDrawnForm)
        .filter((rule) => carrier.families.includes(rule.id.family) && stepSize(rule) <= carrier.maxStep && fitsScale(rule, kind))
        .filter((rule) => !withEmpty || EMPTY_FAMILIES.includes(rule.id.family))
        .filter((rule) => carrier.name !== 'places' || layoutTakes(layout, rule))
        .map((rule): Candidate => ({ carrier, layout, withEmpty, rule }));
    }),
  );
  cache.set(key, found);
  return found;
}
