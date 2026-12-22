import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clockText, remainingAfter } from '../src/lib/countdown.ts';

describe('countdown', () => {
  it('counts down from what the server said, never below zero', () => {
    assert.equal(remainingAfter(60_000, 1_500), 58_500);
    assert.equal(remainingAfter(1_000, 5_000), 0);
  });

  it('shows minutes and seconds, reaching 0:00 only when no time is left', () => {
    assert.equal(clockText(180_000), '3:00');
    assert.equal(clockText(58_500), '0:59');
    assert.equal(clockText(1), '0:01');
    assert.equal(clockText(0), '0:00');
  });
});
