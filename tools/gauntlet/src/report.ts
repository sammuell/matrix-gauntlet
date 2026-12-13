/** The verdict: exit code, and the findings as text or JSON, sorted the same way every time. */

import { CHECK_NAMES, type Finding, type Severity } from './checks/types.ts';

export type ExitCode = 0 | 1 | 2;

const SEVERITY_ORDER: readonly Severity[] = ['error', 'unsupported', 'warning', 'info'];
const SEVERITY_WIDTH = 12;
const CHECK_WIDTH = 17;

export function exitCodeOf(findings: readonly Finding[]): ExitCode {
  if (findings.some((item) => item.severity === 'error')) return 1;
  if (findings.some((item) => item.severity === 'unsupported')) return 2;
  return 0;
}

function sorted(findings: readonly Finding[]): readonly Finding[] {
  return [...findings].sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) ||
      CHECK_NAMES.indexOf(a.check) - CHECK_NAMES.indexOf(b.check) ||
      a.message.localeCompare(b.message),
  );
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 || word === 'unsupported' ? '' : 's'}`;
}

function headline(findings: readonly Finding[]): string {
  const count = (severity: Severity): number => findings.filter((item) => item.severity === severity).length;
  const parts = [
    plural(count('error'), 'error'),
    plural(count('unsupported'), 'unsupported'),
    plural(count('warning'), 'warning'),
  ].filter((part) => !part.startsWith('0 '));
  switch (exitCodeOf(findings)) {
    case 0:
      return parts.length === 0 ? 'Puzzle passed all checks' : `Puzzle passed all checks, ${parts.join(', ')}`;
    case 2:
      return `Puzzle passed the supported checks; check the unsupported rules by hand (${parts.join(', ')})`;
    case 1:
      return parts.join(', ');
  }
}

export function formatText(findings: readonly Finding[]): string {
  const lines = sorted(findings).map((item) => `${item.severity.padEnd(SEVERITY_WIDTH)}${item.check.padEnd(CHECK_WIDTH)}${item.message}`);
  return [headline(findings), '', ...lines].join('\n').trimEnd();
}

export function formatJson(findings: readonly Finding[]): string {
  return JSON.stringify({ exitCode: exitCodeOf(findings), findings: sorted(findings) }, null, 2);
}
