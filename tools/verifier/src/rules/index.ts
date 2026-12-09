/** The rule catalogue: every candidate rule for a kind of feature. */

import type { FeatureKind } from '../features.ts';
import { arithmeticRules } from './arithmetic.ts';
import { basicRules } from './basic.ts';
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

export function rulesFor(kind: FeatureKind): readonly Rule[] {
  const key = JSON.stringify(kind);
  const cached = catalogue.get(key);
  if (cached !== undefined) return cached;
  const rules = buildRules(kind);
  catalogue.set(key, rules);
  return rules;
}

export function findRule(kind: FeatureKind, id: RuleId | string): Rule | undefined {
  const key = typeof id === 'string' ? formatRuleId(parseRuleId(id)) : formatRuleId(id);
  return rulesFor(kind).find((rule) => rule.key === key);
}
