/** Findings and the shape of a check. */

import type { CheckContext } from './context.ts';

export const CHECK_NAMES = [
  'bounds',
  'legibility',
  'intendedRule',
  'uniqueSolution',
  'options',
  'decomposition',
  'everyRuleNeeded',
  'noMajority',
  'noCenter',
  'questionPosition',
  'hiddenFields',
  'realWork',
  'noise',
  'history',
  'distractors',
  'shortcut',
  'everyCase',
] as const;

export type CheckName = (typeof CHECK_NAMES)[number];

/** unsupported: the verifier cannot judge this part, so it must be checked by hand. */
export type Severity = 'error' | 'warning' | 'info' | 'unsupported';

export interface Finding {
  readonly check: CheckName;
  readonly severity: Severity;
  /** The feature or view the finding is about, or null for the whole puzzle. */
  readonly subject: string | null;
  readonly message: string;
}

export interface Check {
  readonly name: CheckName;
  run(context: CheckContext): readonly Finding[];
}

export function finding(check: CheckName, severity: Severity, subject: string | null, message: string): Finding {
  return { check, severity, subject, message: subject === null ? message : `${subject}: ${message}` };
}

export function optionLetter(index: number): string {
  return String.fromCharCode('A'.charCodeAt(0) + index);
}
