/** Running checks in tests. */

import { CHECKS, type CheckName } from '../src/checks/index.ts';
import { createContext } from '../src/checks/context.ts';
import type { Finding, Severity } from '../src/checks/types.ts';
import { build, type RawPuzzle } from './helpers.ts';

export function runCheck(name: CheckName, raw: RawPuzzle, margin = 1): readonly Finding[] {
  const check = CHECKS.find((candidate) => candidate.name === name);
  if (check === undefined) throw new Error(`No check ${name}`);
  return check.run(createContext(build(raw), margin));
}

export function severities(findings: readonly Finding[]): readonly Severity[] {
  return findings.map((finding) => finding.severity);
}

export function errors(findings: readonly Finding[]): readonly Finding[] {
  return findings.filter((finding) => finding.severity === 'error');
}

/** Names of the checks that report an error on the puzzle. */
export function failingChecks(raw: RawPuzzle, margin = 1): readonly CheckName[] {
  const context = createContext(build(raw), margin);
  return CHECKS.filter((check) => errors(check.run(context)).length > 0).map((check) => check.name);
}

export function messages(findings: readonly Finding[]): string {
  return findings.map((finding) => `${finding.severity}: ${finding.message}`).join('\n');
}
