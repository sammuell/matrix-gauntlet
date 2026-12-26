import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { actionAddress, dailyAddress } from '../src/lib/dailyAddress.ts';

describe('the addresses of the daily puzzles', () => {
  it('name the day of the set, and the puzzle whose feedback they show', () => {
    assert.equal(dailyAddress({ day: '2027-01-04' }), '/daily?day=2027-01-04');
    assert.equal(dailyAddress({ day: '2027-01-04', position: 4 }), '/daily?day=2027-01-04&puzzle=4');
  });
});

describe('the address a form sends to', () => {
  it('keeps the page it is on, and nothing else', () => {
    assert.equal(actionAddress('rate', {}), '?/rate', 'the run has no day');
    assert.equal(actionAddress('rate', { day: '2027-01-04' }), '?day=2027-01-04&/rate');
    assert.equal(actionAddress('explain', { position: 3 }), '?puzzle=3&/explain');
    assert.equal(actionAddress('explain', { day: '2027-01-04', position: 3 }), '?day=2027-01-04&puzzle=3&/explain');
  });
});
