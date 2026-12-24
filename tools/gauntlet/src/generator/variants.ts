/**
 * The draw among the variants of one family and carrier. Where they come in two kinds, the kind is drawn first:
 * otherwise the kind with more variants would win most draws.
 */

import type { RuleId } from '../rules/id.ts';
import type { Random } from './random.ts';

/** How often a rule with a post-processing step is drawn where a plain one fits too. */
export const POST_PROCESSED_CHANCE = 0.25;
/** How often an arithmetic rule without an offset is drawn: an offset is much harder to spot. */
export const ZERO_OFFSET_CHANCE = 0.5;

export interface Variant {
  readonly rule: { readonly id: Pick<RuleId, 'params'> };
}

interface Kind {
  readonly chance: number;
  holds(variant: Variant): boolean;
}

const POST_PROCESSED: Kind = { chance: POST_PROCESSED_CHANCE, holds: ({ rule }) => rule.id.params['post'] !== undefined };

/** Rules without an offset are all of one kind, so they draw no chance. */
const ZERO_OFFSET: Kind = { chance: ZERO_OFFSET_CHANCE, holds: ({ rule }) => rule.id.params['offset'] === 0 };

const KINDS: readonly Kind[] = [POST_PROCESSED, ZERO_OFFSET];

/** The variants of the drawn kind; all of them, and no chance drawn, where they are of one kind only. */
function ofDrawnKind<T extends Variant>(random: Random, variants: readonly T[], kind: Kind): readonly T[] {
  const of = variants.filter((variant) => kind.holds(variant));
  const others = variants.filter((variant) => !kind.holds(variant));
  if (of.length === 0 || others.length === 0) return variants;
  return random.chance(kind.chance) ? of : others;
}

export function pickVariant<T extends Variant>(random: Random, variants: readonly T[]): T {
  return random.pick(KINDS.reduce((left, kind) => ofDrawnKind(random, left, kind), variants));
}
