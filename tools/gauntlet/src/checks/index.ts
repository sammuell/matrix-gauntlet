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
import { strokeReadings } from './strokeReadings.ts';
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
  strokeReadings,
];

/**
 * The same checks in the order the generator runs them, to reject a doomed draft early: first the checks of the
 * matrix, which run before any option is drawn, then the others, cheapest and most often blocking first.
 * Measured on levels V–X: `shortcut` blocks most option attempts at little cost, `decomposition` costs most and
 * rarely blocks.
 */
export const GENERATOR_ORDER: readonly CheckName[] = [
  'history',
  'hiddenFields',
  'questionPosition',
  'everyCase',
  'intendedRule',
  'realWork',
  'strokeReadings',
  'shortcut',
  'bounds',
  'options',
  'noMajority',
  'noise',
  'everyRuleNeeded',
  'noCenter',
  'tableCounterRule',
  'uniqueSolution',
  'distractors',
  'legibility',
  'decomposition',
];

const IN_GENERATOR_ORDER: readonly Check[] = GENERATOR_ORDER.flatMap((name) => CHECKS.filter((check) => check.name === name));
const MATRIX_CHECKS: readonly Check[] = IN_GENERATOR_ORDER.filter((check) => check.dependsOn === 'matrix');

/** An error, or a part the verifier cannot judge: either keeps the generator from accepting the puzzle. */
export function isBlocking(found: Finding): boolean {
  return found.severity === 'error' || found.severity === 'unsupported';
}

/** The findings of the first check, in generator order, that blocks the puzzle; empty when none does. */
export function firstBlockingFindings(context: CheckContext): readonly Finding[] {
  const found = untilBlocking(IN_GENERATOR_ORDER, context);
  const last = found.at(-1);
  return last !== undefined && last.some(isBlocking) ? last : [];
}

/** Runs the checks of the matrix on a draft before any option is drawn, up to the first that blocks; kept per draft. */
export function runMatrixChecks(context: CheckContext): readonly Finding[] {
  return untilBlocking(MATRIX_CHECKS, context).flat();
}

/** The findings of each check run, in order, up to and including the first that blocks. */
function untilBlocking(checks: readonly Check[], context: CheckContext): readonly (readonly Finding[])[] {
  const found: (readonly Finding[])[] = [];
  for (const check of checks) {
    const findings = findingsOf(check, context);
    found.push(findings);
    if (findings.some(isBlocking)) break;
  }
  return found;
}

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
