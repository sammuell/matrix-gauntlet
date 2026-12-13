/** Geometry of the 3×3 matrix: positions, lines and field classes. */

export type Index = 0 | 1 | 2;

export interface Position {
  readonly row: Index;
  readonly column: Index;
}

/** A 3×3 matrix of values, indexed [row][column]. */
export type Matrix<T> = readonly [readonly [T, T, T], readonly [T, T, T], readonly [T, T, T]];

/** Lines that a rule runs along. Diagonals wrap around, so every scope covers all nine fields once. */
export type LineScope = 'row' | 'column' | 'diagonal' | 'antiDiagonal';

/** The three fields of a line, in the order the rule reads them (field 1, 2, 3). */
export type Line = readonly [Position, Position, Position];

export type FieldClass = 'A' | 'B' | 'C' | 'D' | 'E';

export const INDICES: readonly Index[] = [0, 1, 2];

export const ALL_POSITIONS: readonly Position[] = INDICES.flatMap((row) => INDICES.map((column) => ({ row, column })));

/** Classes by row + column: the top left is computed backward (hardest), the bottom right forward. */
const CLASS_BY_DIAGONAL: readonly FieldClass[] = ['E', 'D', 'C', 'B', 'A'];

export function toIndex(value: number): Index {
  const wrapped = ((value % 3) + 3) % 3;
  if (wrapped === 0 || wrapped === 1 || wrapped === 2) return wrapped;
  throw new RangeError(`Not an index: ${value}`);
}

function positionAt(scope: LineScope, line: Index, step: Index): Position {
  switch (scope) {
    case 'row':
      return { row: line, column: step };
    case 'column':
      return { row: step, column: line };
    case 'diagonal':
      return { row: step, column: toIndex(line + step) };
    case 'antiDiagonal':
      return { row: step, column: toIndex(2 - line - step) };
  }
}

export function lineAt(scope: LineScope, line: Index): Line {
  return [positionAt(scope, line, 0), positionAt(scope, line, 1), positionAt(scope, line, 2)];
}

export function linesOf(scope: LineScope): readonly Line[] {
  return INDICES.map((line) => lineAt(scope, line));
}

export function samePosition(a: Position, b: Position): boolean {
  return a.row === b.row && a.column === b.column;
}

function locate(scope: LineScope, position: Position): { readonly line: Index; readonly step: Index } {
  for (const line of INDICES) {
    const step = lineAt(scope, line).findIndex((candidate) => samePosition(candidate, position));
    if (step >= 0) return { line, step: toIndex(step) };
  }
  throw new RangeError(`Position ${position.row},${position.column} lies on no ${scope}`);
}

export function lineIndexOf(scope: LineScope, position: Position): Index {
  return locate(scope, position).line;
}

export function positionInLine(scope: LineScope, position: Position): Index {
  return locate(scope, position).step;
}

export function fieldClass(position: Position): FieldClass {
  const fieldClassValue = CLASS_BY_DIAGONAL[position.row + position.column];
  if (fieldClassValue === undefined) throw new RangeError('Position outside the matrix');
  return fieldClassValue;
}

export function valueAt<T>(matrix: Matrix<T>, position: Position): T {
  return matrix[position.row][position.column];
}

export function mapMatrix<T, U>(matrix: Matrix<T>, transform: (value: T, position: Position) => U): Matrix<U> {
  const row = (r: Index): readonly [U, U, U] => [
    transform(matrix[r][0], { row: r, column: 0 }),
    transform(matrix[r][1], { row: r, column: 1 }),
    transform(matrix[r][2], { row: r, column: 2 }),
  ];
  return [row(0), row(1), row(2)];
}

export function matrixFrom<T>(valueOf: (position: Position) => T): Matrix<T> {
  return mapMatrix<null, T>(
    [
      [null, null, null],
      [null, null, null],
      [null, null, null],
    ],
    (_value, position) => valueOf(position),
  );
}

export function lineValues<T>(matrix: Matrix<T>, line: Line): readonly [T, T, T] {
  return [valueAt(matrix, line[0]), valueAt(matrix, line[1]), valueAt(matrix, line[2])];
}

const SCOPE_WORDS: Readonly<Record<LineScope, string>> = { row: 'row', column: 'column', diagonal: 'diagonal', antiDiagonal: 'anti-diagonal' };

export function scopeWord(scope: LineScope): string {
  return SCOPE_WORDS[scope];
}

export function isOnLine(line: Line, position: Position): boolean {
  return line.some((other) => samePosition(other, position));
}
