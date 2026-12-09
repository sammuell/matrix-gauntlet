/** Rules for every kind of feature: constant, latin, distribute three, all different. */

import { lineValues, linesOf, type Grid, type LineScope } from '../grid.ts';
import { BASIC } from './costs.ts';
import { inEveryScope, LINE_SCOPES, matrixRule, type Rule } from './types.ts';

const SHIFTS = [1, 2] as const;

export function basicRules(): readonly Rule[] {
  return [
    ...inEveryScope({ family: 'constant', ...BASIC.constant }, (a, b, c) => a === b && b === c, (_a, b) => b),
    ...LINE_SCOPES.map((scope) => matrixRule({ family: 'latin', ...BASIC.latin }, scope, true, (grid) => isLatin(grid, scope))),
    ...LINE_SCOPES.flatMap((scope) =>
      SHIFTS.map((shift) =>
        matrixRule({ family: 'distributeThree', params: { shift }, ...BASIC.distributeThree }, scope, true, (grid) =>
          isDistributed(grid, scope, shift),
        ),
      ),
    ),
    matrixRule({ family: 'allDifferent', ...BASIC.allDifferent }, 'matrix', true, (grid) => new Set(grid.flat()).size === 9),
  ];
}

function valuesOfLines(grid: Grid<number>, scope: LineScope): readonly (readonly [number, number, number])[] {
  return linesOf(scope).map((line) => lineValues(grid, line));
}

function sameSet(a: readonly number[], b: readonly number[]): boolean {
  return [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
}

function isLatin(grid: Grid<number>, scope: LineScope): boolean {
  const [first, ...rest] = valuesOfLines(grid, scope);
  if (first === undefined || new Set(first).size !== 3) return false;
  return rest.every((line) => sameSet(line, first));
}

/** next[i] = previous[i - shift]: each line is the previous one, moved shift places to the right. */
function shifted(line: readonly [number, number, number], shift: number): readonly number[] {
  return [0, 1, 2].map((index) => line[(index - shift + 3) % 3] ?? Number.NaN);
}

function isDistributed(grid: Grid<number>, scope: LineScope, shift: number): boolean {
  if (!isLatin(grid, scope)) return false;
  const lines = valuesOfLines(grid, scope);
  return lines.slice(1).every((line, index) => {
    const previous = lines[index];
    return previous !== undefined && shifted(previous, shift).join() === line.join();
  });
}
