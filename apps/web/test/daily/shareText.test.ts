import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { shareText } from '../../src/lib/server/daily/shareText.ts';

describe('shareText', () => {
  it('is four lines: name and date, count and time, one mark per puzzle, the address', () => {
    const text = shareText({ day: '2027-01-04', correct: 3, total: 4, seconds: 372, marks: [true, false, true, true] }, 'https://matrix-gauntlet.example');
    assert.equal(text, 'Matrix Gauntlet 2027-01-04\n3/4 in 6:12\n🟩🟥🟩🟩\nhttps://matrix-gauntlet.example');
  });
});
