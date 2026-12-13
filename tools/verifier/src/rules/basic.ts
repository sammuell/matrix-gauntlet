/** Rules for every kind of feature: constant, Latin, Distribute Three, all different. */

import { lineValues, linesOf, type LineScope, type Matrix } from '../matrix.ts';
import { BASIC } from './descriptionLength.ts';
import { inEveryScope, LINE_SCOPES, matrixRule, type Rule } from './types.ts';

const SHIFTS = [1, 2] as const;

export function basicRules(): readonly Rule[] {
  return [
    ...inEveryScope({ family: 'constant', ...BASIC.constant }, (a, b, c) => a === b && b === c, (_a, b) => b),
    ...LINE_SCOPES.map((scope) => matrixRule({ family: 'latin', ...BASIC.latin }, scope, true, (matrix) => isLatin(matrix, scope))),
    ...LINE_SCOPES.flatMap((scope) =>
      SHIFTS.map((shift) =>
        matrixRule({ family: 'distributeThree', params: { shift }, ...BASIC.distributeThree }, scope, true, (matrix) =>
          isDistributed(matrix, scope, shift),
        ),
      ),
    ),
    matrixRule({ family: 'allDifferent', ...BASIC.allDifferent }, 'matrix', true, (matrix) => new Set(matrix.flat()).size === 9),
  ];
}

function valuesOfLines(matrix: Matrix<number>, scope: LineScope): readonly (readonly [number, number, number])[] {
  return linesOf(scope).map((line) => lineValues(matrix, line));
}

function sameSet(a: readonly number[], b: readonly number[]): boolean {
  return [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
}

function isLatin(matrix: Matrix<number>, scope: LineScope): boolean {
  const [first, ...rest] = valuesOfLines(matrix, scope);
  if (first === undefined || new Set(first).size !== 3) return false;
  return rest.every((line) => sameSet(line, first));
}

/** next[i] = previous[i - shift]: each line is the previous one, moved shift places to the right. */
function shifted(line: readonly [number, number, number], shift: number): readonly number[] {
  return [0, 1, 2].map((index) => line[(index - shift + 3) % 3] ?? Number.NaN);
}

function isDistributed(matrix: Matrix<number>, scope: LineScope, shift: number): boolean {
  if (!isLatin(matrix, scope)) return false;
  const lines = valuesOfLines(matrix, scope);
  return lines.slice(1).every((line, index) => {
    const previous = lines[index];
    return previous !== undefined && shifted(previous, shift).join() === line.join();
  });
}
