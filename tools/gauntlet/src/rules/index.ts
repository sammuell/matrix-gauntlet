/** The rule catalogue: every candidate rule for a kind of feature. */

import type { FeatureKind } from '../features.ts';
import { arithmeticRules } from './arithmetic.ts';
import { basicRules } from './basic.ts';
import { levelOnAttribute, levelOnKind } from './descriptionLength.ts';
import { formatRuleId, parseRuleId, type RuleId } from './id.ts';
import { progressionRules } from './progression.ts';
import { setRules } from './sets.ts';
import { sideRules } from './sides.ts';
import { symbolRules } from './symbols.ts';
import type { Rule } from './types.ts';

const catalogue = new Map<string, readonly Rule[]>();

function buildRules(kind: FeatureKind): readonly Rule[] {
  switch (kind.type) {
    case 'nominal':
      return basicRules();
    case 'ordinal':
      return [...basicRules(), ...progressionRules(kind), ...arithmeticRules(kind)];
    case 'cyclic':
      return [...basicRules(), ...progressionRules(kind)];
    case 'placeset':
      return [...basicRules(), ...setRules(kind.layout)];
    case 'symbols':
      return [...basicRules(), ...symbolRules(kind.layout)];
    case 'sides':
      return [...basicRules(), ...sideRules()];
  }
}

/** Raises the level of the rules that appear later on this feature (see ATTRIBUTE_MIN_LEVEL and EMPTY_VALUE_MIN_LEVEL). */
function onFeature(rules: readonly Rule[], kind: FeatureKind, attribute: string | null): readonly Rule[] {
  return rules.map((rule) => {
    const level = levelOnKind(rule.id.family, levelOnAttribute(rule.id, rule.level, attribute), kind);
    return level === rule.level ? rule : { ...rule, level };
  });
}

/** Every candidate rule for a kind of feature; the attribute (e.g. corners) and an empty value can raise their levels. */
export function rulesFor(kind: FeatureKind, attribute: string | null = null): readonly Rule[] {
  const key = JSON.stringify({ kind, attribute });
  const cached = catalogue.get(key);
  if (cached !== undefined) return cached;
  const rules = onFeature(buildRules(kind), kind, attribute);
  catalogue.set(key, rules);
  return rules;
}

export function findRule(kind: FeatureKind, id: RuleId | string, attribute: string | null = null): Rule | undefined {
  const key = typeof id === 'string' ? formatRuleId(parseRuleId(id)) : formatRuleId(id);
  return rulesFor(kind, attribute).find((rule) => rule.key === key);
}
