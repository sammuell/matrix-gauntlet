import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isOptionIndex, numberField, requestedPosition } from '../src/lib/server/requests.ts';

describe('what a request asks for', () => {
  it('reads the puzzle number of the address, if it is one', () => {
    const asked = (query: string) => requestedPosition(new URL(`https://example.org/run${query}`));
    assert.deepEqual(['?puzzle=3', '', '?puzzle=0', '?puzzle=2.5', '?puzzle=x'].map(asked), [3, undefined, undefined, undefined, undefined]);
  });

  it('reads a number of a form', () => {
    const form = new FormData();
    form.set('puzzle', '12');
    assert.equal(numberField(form, 'puzzle'), 12);
  });

  it('tells whether a number is one of the options', () => {
    assert.deepEqual([0, 3, 4, -1, 1.5, Number.NaN].map((option) => isOptionIndex(option, 4)), [true, true, false, false, false, false]);
  });
});
