/** Rules for every kind of feature: constant, Latin, Distribute Three, all different. */

import { ALL_POSITIONS, lineValues, linesOf, toIndex, valueAt, type LineScope, type Matrix, type Position } from '../matrix.ts';
import { FAMILIES } from './axes.ts';
import { BASIC } from './descriptionLength.ts';
import { inEveryScope, LINE_SCOPES, matrixRule, type Rule } from './types.ts';

/** Which way the stripes of equal values run in a Latin square: rising like "/", falling like "\". */
const ORIENTATIONS = ['rising', 'falling'] as const;
type Orientation = (typeof ORIENTATIONS)[number];

export function basicRules(): readonly Rule[] {
  return [
    ...inEveryScope({ family: 'constant', ...BASIC.constant, contributions: [FAMILIES.constant] }, { holds: (a, b, c) => a === b && b === c, third: (_a, b) => b }),
    ...ORIENTATIONS.map((orientation) =>
      matrixRule({ family: 'latin', params: { orientation }, ...BASIC.latin, contributions: [FAMILIES.latin] }, 'matrix', true, (matrix) => isLatin(matrix, orientation)),
    ),
    ...LINE_SCOPES.map((scope) =>
      matrixRule({ family: 'distributeThree', ...BASIC.distributeThree, contributions: [FAMILIES.distributeThree] }, scope, true, (matrix) => isDistributed(matrix, scope)),
    ),
    matrixRule({ family: 'allDifferent', ...BASIC.allDifferent, contributions: [FAMILIES.allDifferent] }, 'matrix', true, (matrix) => new Set(matrix.flat()).size === 9),
  ];
}

/** The field of the first row that lies on the same stripe as `position`. */
function stripeStart(position: Position, orientation: Orientation): Position {
  const { row, column } = position;
  return { row: 0, column: toIndex(orientation === 'rising' ? column + row : column - row) };
}

/** Every row and every column holds the three values once: each value repeats along its stripe. */
function isLatin(matrix: Matrix<number>, orientation: Orientation): boolean {
  if (new Set(matrix[0]).size !== 3) return false;
  return ALL_POSITIONS.every((position) => valueAt(matrix, position) === valueAt(matrix, stripeStart(position, orientation)));
}

function sameSet(a: readonly number[], b: readonly number[]): boolean {
  return [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
}

/** Every line of the scope holds the same three values once. */
function isDistributed(matrix: Matrix<number>, scope: LineScope): boolean {
  const [first, ...rest] = linesOf(scope).map((line) => lineValues(matrix, line));
  if (first === undefined || new Set(first).size !== 3) return false;
  return rest.every((line) => sameSet(line, first));
}
