/** Two rules that compute the same third field for every pair are one rule in two notations. */

import { domainOf, type FeatureKind } from '../features.ts';
import type { Rule } from './types.ts';

/** Larger domains are not compared: the pairs would cost more than they save. */
const MAX_COMPARED_DOMAIN = 512;

export function sameFunction(kind: FeatureKind, first: Rule, second: Rule): boolean {
  if (first.form !== 'line' || second.form !== 'line' || first.scope !== second.scope) return false;
  const computeFirst = first.third;
  const computeSecond = second.third;
  if (computeFirst === null || computeSecond === null) return false;
  const domain = domainOf(kind);
  if (domain.length > MAX_COMPARED_DOMAIN) return false;
  return domain.every((a) => domain.every((b) => computeFirst(a, b) === computeSecond(a, b)));
}
