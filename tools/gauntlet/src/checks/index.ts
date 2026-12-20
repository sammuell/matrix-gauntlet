/** All checks, in the order of the skill's verification list. */

import { bounds } from './bounds.ts';
import { decomposition } from './decomposition.ts';
import { distractors } from './distractors.ts';
import { everyRuleNeeded } from './everyRuleNeeded.ts';
import { hiddenFields } from './hiddenFields.ts';
import { history } from './history.ts';
import { intendedRule } from './intendedRule.ts';
import { legibility } from './legibility.ts';
import { noCenter } from './noCenter.ts';
import { noMajority } from './noMajority.ts';
import { noise } from './noise.ts';
import { options } from './options.ts';
import { questionPosition } from './questionPosition.ts';
import { realWork } from './realWork.ts';
import { shortcut } from './shortcut.ts';
import { everyCase } from './everyCase.ts';
import { tableCounterRule } from './tableCounterRule.ts';
import type { Puzzle } from '../model.ts';
import { SearchTooLargeError } from '../solve.ts';
import { createContext, type CheckContext } from './context.ts';
import { finding, type Check, type CheckName, type Finding } from './types.ts';
import { uniqueSolution } from './uniqueSolution.ts';

export type { CheckName } from './types.ts';

export const CHECKS: readonly Check[] = [
  bounds,
  legibility,
  intendedRule,
  uniqueSolution,
  options,
  decomposition,
  everyRuleNeeded,
  noMajority,
  noCenter,
  questionPosition,
  hiddenFields,
  realWork,
  noise,
  history,
  distractors,
  shortcut,
  everyCase,
  tableCounterRule,
];

/** Checks whose failure no other options can fix: the generator draws new values instead. */
export const MATRIX_DEPENDENT: ReadonlySet<CheckName> = new Set(CHECKS.filter((check) => check.dependsOn === 'matrix').map((check) => check.name));

/** Runs every check on a puzzle file; a search that grows too large becomes an error of that check. */
export function runChecks(puzzle: Puzzle, margin: number): readonly Finding[] {
  return runChecksIn(createContext(puzzle, margin));
}

/**
 * Runs every check. A check that depends only on the matrix runs once per draft: its findings are shared by every
 * option attempt. The end of the work budget or the cutoff is never kept; it ends the run.
 */
export function runChecksIn(context: CheckContext): readonly Finding[] {
  return CHECKS.flatMap((check) => findingsOf(check, context));
}

function findingsOf(check: Check, context: CheckContext): readonly Finding[] {
  if (check.dependsOn !== 'matrix') return run(check, context);
  return context.shared(`check:${check.name}`, () => run(check, context));
}

/** A search that grows too large becomes an error of the check. */
function run(check: Check, context: CheckContext): readonly Finding[] {
  try {
    return check.run(context);
  } catch (error) {
    if (error instanceof SearchTooLargeError) return [finding(check.name, 'error', null, error.message)];
    throw error;
  }
}
