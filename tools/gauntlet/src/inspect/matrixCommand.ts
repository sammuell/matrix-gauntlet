/** `gauntlet matrix`: every weight of the rule specs and of the puzzle, for review. */

import type { Io } from '../io.ts';
import { toRoman } from '../level.ts';
import { FIELD_CLASS_DIFFICULTY, HIDDEN_FIELD_DIFFICULTY, HIDDEN_FIELD_OPERATION_DIFFICULTY, NOISE_FEATURE_DIFFICULTY, TRIANGLE_DIRECTION_DIFFICULTY } from '../difficulty.ts';
import { allRows } from '../rules/axes.ts';
import type { ExitCode } from '../report.ts';
import { markdownTable } from './format.ts';

const HEADER = ['source', 'value', 'level', 'group', 'difficulty', 'toolkit'];

function specRows(): readonly (readonly string[])[] {
  return allRows().map(({ contribution, appliesTo }) => [
    contribution.source,
    `${contribution.name} = ${contribution.value}${appliesTo === null ? '' : ` (${appliesTo})`}`,
    toRoman(contribution.level),
    contribution.group,
    String(contribution.difficulty),
    contribution.toolkit ? 'yes' : 'no',
  ]);
}

function puzzleRows(): readonly (readonly string[])[] {
  const part = (name: string, value: number): readonly string[] => ['puzzle', name, '', '', String(value), ''];
  return [
    ...Object.entries(FIELD_CLASS_DIFFICULTY).map(([fieldClass, value]) => part(`field class ${fieldClass}`, value)),
    part('hidden field', HIDDEN_FIELD_DIFFICULTY),
    part('hidden field with an operation', HIDDEN_FIELD_OPERATION_DIFFICULTY),
    part('noise feature', NOISE_FEATURE_DIFFICULTY),
    part('triangle direction', TRIANGLE_DIRECTION_DIFFICULTY),
  ];
}

export function matrixTable(): string {
  return markdownTable(HEADER, [...specRows(), ...puzzleRows()]);
}

export function matrixCommand(_argv: readonly string[], io: Io): ExitCode {
  io.print(matrixTable());
  return 0;
}
