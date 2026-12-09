/** All checks, in the order of the skill's verification list. */

import { bounds } from './bounds.ts';
import { distractors } from './distractors.ts';
import { everyRuleNeeded } from './everyRuleNeeded.ts';
import { hiddenCells } from './hiddenCells.ts';
import { history } from './history.ts';
import { intendedRule } from './intendedRule.ts';
import { levelConformance } from './levelConformance.ts';
import { noCenter } from './noCenter.ts';
import { noMajority } from './noMajority.ts';
import { noise } from './noise.ts';
import { options } from './options.ts';
import { questionPosition } from './questionPosition.ts';
import { realWork } from './realWork.ts';
import { shortcut } from './shortcut.ts';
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
  hiddenCells,
  realWork,
  noise,
  levelConformance,
  history,
  distractors,
  shortcut,
];
