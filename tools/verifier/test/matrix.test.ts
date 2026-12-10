import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_POSITIONS, fieldClass, linesOf, lineIndexOf, positionInLine, samePosition } from '../src/matrix.ts';

describe('matrix', () => {
  it('lists the nine positions in reading order', () => {
    assert.equal(ALL_POSITIONS.length, 9);
    assert.deepEqual(ALL_POSITIONS[0], { row: 0, column: 0 });
    assert.deepEqual(ALL_POSITIONS[8], { row: 2, column: 2 });
  });

  it('splits the matrix into three rows from left to right', () => {
    const rows = linesOf('row');
    assert.deepEqual(rows[1], [{ row: 1, column: 0 }, { row: 1, column: 1 }, { row: 1, column: 2 }]);
  });

  it('splits the matrix into three columns from top to bottom', () => {
    const columns = linesOf('column');
    assert.deepEqual(columns[2], [{ row: 0, column: 2 }, { row: 1, column: 2 }, { row: 2, column: 2 }]);
  });

  it('wraps diagonals around so that every scope covers all nine fields once', () => {
    for (const scope of ['row', 'column', 'diagonal', 'antiDiagonal'] as const) {
      const covered = linesOf(scope).flat().map((p) => `${p.row}${p.column}`);
      assert.equal(new Set(covered).size, 9, scope);
    }
    assert.deepEqual(linesOf('diagonal')[0], [{ row: 0, column: 0 }, { row: 1, column: 1 }, { row: 2, column: 2 }]);
    assert.deepEqual(linesOf('antiDiagonal')[0], [{ row: 0, column: 2 }, { row: 1, column: 1 }, { row: 2, column: 0 }]);
  });

  it('finds the line and the place in the line of a position', () => {
    const position = { row: 2, column: 1 } as const;
    assert.equal(lineIndexOf('row', position), 2);
    assert.equal(positionInLine('row', position), 1);
    assert.equal(lineIndexOf('column', position), 1);
    assert.equal(positionInLine('column', position), 2);
  });

  it('assigns the field classes of the skill, from E at the top left to A at the bottom right', () => {
    assert.equal(fieldClass({ row: 0, column: 0 }), 'E');
    assert.equal(fieldClass({ row: 0, column: 1 }), 'D');
    assert.equal(fieldClass({ row: 1, column: 1 }), 'C');
    assert.equal(fieldClass({ row: 2, column: 1 }), 'B');
    assert.equal(fieldClass({ row: 2, column: 2 }), 'A');
  });

  it('compares positions by value', () => {
    assert.equal(samePosition({ row: 1, column: 2 }, { row: 1, column: 2 }), true);
    assert.equal(samePosition({ row: 1, column: 2 }, { row: 2, column: 1 }), false);
  });
});
