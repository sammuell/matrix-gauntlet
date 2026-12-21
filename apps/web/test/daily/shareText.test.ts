import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, shareText } from '../../src/lib/server/daily/shareText.ts';

describe('formatDuration', () => {
  it('shows minutes and seconds, and hours past an hour', () => {
    assert.equal(formatDuration(0), '0:00');
    assert.equal(formatDuration(372), '6:12');
    assert.equal(formatDuration(3599), '59:59');
    assert.equal(formatDuration(3600 + 125), '1:02:05');
  });
});

describe('shareText', () => {
  it('is four lines: name and date, count and time, one mark per puzzle, the address', () => {
    const text = shareText({ day: '2027-01-04', correct: 3, total: 4, seconds: 372, marks: [true, false, true, true] }, 'https://matrix-gauntlet.example');
    assert.equal(text, 'Matrix Gauntlet 2027-01-04\n3/4 in 6:12\n🟩🟥🟩🟩\nhttps://matrix-gauntlet.example');
  });
});
