/** All checks, in the order of the skill's verification list. */

import { bounds } from './bounds.ts';
import { everyRuleNeeded } from './everyRuleNeeded.ts';
import { intendedRule } from './intendedRule.ts';
import { noCenter } from './noCenter.ts';
import { noMajority } from './noMajority.ts';
import { options } from './options.ts';
import { questionPosition } from './questionPosition.ts';
import type { Check } from './types.ts';
import { uniqueSolution } from './uniqueSolution.ts';

export type { CheckName } from './types.ts';

export const CHECKS: readonly Check[] = [
  bounds,
  intendedRule,
  uniqueSolution,
  options,
  everyRuleNeeded,
  noMajority,
  noCenter,
  questionPosition,
];
