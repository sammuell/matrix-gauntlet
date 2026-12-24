import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { errors, messages, runCheck } from './check-helpers.ts';
import { placeset, type RawPuzzle } from './helpers.ts';
import { overlayPuzzle } from './puzzles.ts';

describe('strokeReadings', () => {
  it('passes a matrix every reading of which gives the same answer', () => {
    assert.deepEqual(runCheck('strokeReadings', overlayPuzzle('squareBlock', [[0], [], [6]], [[4, 8], [6], []])), []);
  });

  it('fails a matrix whose readings give different answers', () => {
    const findings = runCheck('strokeReadings', overlayPuzzle('squareBlock', [[0, 4], [0], [2, 5, 10]], [[1], [6], []]));
    assert.match(messages(errors(findings)), /can be taken apart in ways that give different answers/);
  });

  it('reports nothing on any other puzzle', () => {
    const lines = placeset('lines', 'rays', 'constant/row', [[[0], [0], [0]], [[1], [1], [1]], [[2], [2], [2]]]);
    const single: RawPuzzle = { level: 9, features: [lines], hidden: [], question: { row: 2, column: 2 }, options: [{ lines: [2] }], answer: 0 };
    assert.deepEqual(runCheck('strokeReadings', single), []);
  });
});
