/** The feature kinds and attributes whose rule sets the golden test pins. */

import type { FeatureKind } from '../src/features.ts';
import { PLACE_LAYOUT_NAMES } from '../src/layouts.ts';
import { rulesFor } from '../src/rules/index.ts';
import { createHash } from 'node:crypto';

export interface RuleSetCase {
  readonly name: string;
  readonly kind: FeatureKind;
  readonly attribute: string | null;
}

const ORDINAL: FeatureKind = { type: 'ordinal', min: 1, max: 5 };

export const RULE_SET_CASES: readonly RuleSetCase[] = [
  { name: 'nominal', kind: { type: 'nominal', values: ['a', 'b', 'c'] }, attribute: null },
  { name: 'nominal with empty', kind: { type: 'nominal', values: ['a', 'b', 'empty'] }, attribute: null },
  { name: 'nominal with unused empty', kind: { type: 'nominal', values: ['a', 'b', 'empty'], usesEmpty: false }, attribute: null },
  { name: 'ordinal', kind: ORDINAL, attribute: null },
  ...['corners', 'rotation', 'movement', 'spiral'].map((attribute) => ({ name: `ordinal ${attribute}`, kind: ORDINAL, attribute })),
  { name: 'cyclic', kind: { type: 'cyclic', size: 8 }, attribute: null },
  ...['corners', 'rotation', 'movement', 'spiral'].map((attribute) => ({ name: `cyclic ${attribute}`, kind: { type: 'cyclic', size: 8 } as FeatureKind, attribute })),
  ...PLACE_LAYOUT_NAMES.map((layout) => ({ name: `placeset ${layout}`, kind: { type: 'placeset', layout } as FeatureKind, attribute: null })),
  ...PLACE_LAYOUT_NAMES.map((layout) => ({ name: `symbols ${layout}`, kind: { type: 'symbols', layout } as FeatureKind, attribute: null })),
  { name: 'sides', kind: { type: 'sides', capacity: 3 }, attribute: null },
];

/** One line per rule: key, level, description length; sorted so the order of enumeration does not matter. */
export function ruleSetFingerprint(entry: RuleSetCase): { readonly count: number; readonly hash: string } {
  const lines = rulesFor(entry.kind, entry.attribute)
    .map((rule) => `${rule.key} L${rule.level} D${rule.descriptionLength}`)
    .sort();
  return { count: lines.length, hash: createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 16) };
}
