import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration } from '../src/lib/duration.ts';

describe('formatDuration', () => {
  it('shows minutes and seconds, and hours past one', () => {
    assert.equal(formatDuration(0), '0:00');
    assert.equal(formatDuration(372), '6:12');
    assert.equal(formatDuration(3599), '59:59');
    assert.equal(formatDuration(3600 + 125), '1:02:05');
  });
});
