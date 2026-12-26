import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isOptionIndex, numberField, optionalNumberField, requestedDay, requestedPosition } from '../src/lib/server/requests.ts';

describe('what a request asks for', () => {
  it('reads the puzzle number of the address, if it is one', () => {
    const asked = (query: string) => requestedPosition(new URL(`https://example.org/run${query}`));
    assert.deepEqual(['?puzzle=3', '', '?puzzle=0', '?puzzle=2.5', '?puzzle=x'].map(asked), [3, undefined, undefined, undefined, undefined]);
  });

  it('reads the day of the address, if it is one', () => {
    const asked = (query: string) => requestedDay(new URL(`https://example.org/daily${query}`));
    assert.deepEqual(['?day=2027-01-04&puzzle=4', '', '?day=', '?day=today', '?day=2027-01-04x'].map(asked), ['2027-01-04', undefined, undefined, undefined, undefined]);
  });

  it('reads a number of a form', () => {
    const form = new FormData();
    form.set('puzzle', '12');
    assert.equal(numberField(form, 'puzzle'), 12);
  });

  it('tells a number a form does not hold from one that makes no sense', () => {
    const form = new FormData();
    form.set('four', '4');
    form.set('word', 'x');
    form.set('empty', '');
    assert.deepEqual(['four', 'word', 'empty', 'missing'].map((name) => optionalNumberField(form, name)), [4, Number.NaN, 0, undefined]);
  });

  it('tells whether a number is one of the options', () => {
    assert.deepEqual([0, 3, 4, -1, 1.5, Number.NaN].map((option) => isOptionIndex(option, 4)), [true, true, false, false, false, false]);
  });
});
