import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runShareText } from '../../src/lib/server/run/runShareText.ts';

const SITE = 'https://example.org';
/** Already the next day in Zurich. */
const ENDED = new Date('2027-01-04T23:30:00Z');

describe('the run share text', () => {
  it('names the Swiss day, level, time and one square per puzzle', () => {
    const marks = [true, true, false, true];
    assert.equal(runShareText({ endedAt: ENDED, won: false, level: 7, lives: 0, seconds: 872, marks }, SITE), 'Matrix Gauntlet 2027-01-05\nLevel VII · 14:32\n🟩🟩🟥🟩\n' + SITE);
  });

  it('says "Beaten" for a won run, with the lives left ("1 life")', () => {
    assert.equal(runShareText({ endedAt: ENDED, won: true, level: 10, lives: 1, seconds: 1085, marks: [true] }, SITE).split('\n')[1], 'Beaten · 1 life left · 18:05');
  });
});
