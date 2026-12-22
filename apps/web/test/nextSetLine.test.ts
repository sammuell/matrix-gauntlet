import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { nextSetLine } from '../src/lib/nextSetLine.ts';

const SWISS_MIDNIGHT = '2027-01-04T23:00:00.000Z';
/** Time formats may hold narrow or non-breaking spaces. */
const plain = (line: string) => line.replace(/\s/g, ' ');

describe('nextSetLine', () => {
  const cases: readonly (readonly [string, string, string])[] = [
    ['de-CH', 'Europe/Zurich', 'New puzzles at 00:00.'],
    ['en-US', 'America/New_York', 'New puzzles at 6:00 PM.'],
    ['en-GB', 'Asia/Kolkata', 'New puzzles at 04:30.'],
  ];
  for (const [locale, timeZone, line] of cases) {
    it(`gives the time of ${timeZone}`, () => assert.equal(plain(nextSetLine(SWISS_MIDNIGHT, { locale, timeZone })), line));
  }

  it('takes the locale and time zone of the machine when none is given', () => {
    assert.match(plain(nextSetLine(SWISS_MIDNIGHT)), /^New puzzles at .+\.$/);
  });
});
