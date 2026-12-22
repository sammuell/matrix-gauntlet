import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, clockOf, nextZurichMidnight, startOfZurichDay, zurichDay } from '../src/lib/server/clock.ts';

describe('zurichDay', () => {
  const cases: readonly (readonly [string, string])[] = [
    ['2027-01-04T22:59:59Z', '2027-01-04'], // winter, UTC+1: 23:59:59 in Zurich
    ['2027-01-04T23:00:00Z', '2027-01-05'],
    ['2027-03-28T00:59:59Z', '2027-03-28'], // the night of the switch to summer time
    ['2027-03-28T21:59:59Z', '2027-03-28'], // summer, UTC+2
    ['2027-03-28T22:00:00Z', '2027-03-29'],
    ['2027-10-30T21:59:59Z', '2027-10-30'], // still summer time
    ['2027-10-31T22:59:59Z', '2027-10-31'], // back to winter time
    ['2027-10-31T23:00:00Z', '2027-11-01'],
  ];
  for (const [instant, day] of cases) {
    it(`puts ${instant} on ${day}`, () => assert.equal(zurichDay(new Date(instant)), day));
  }
});

describe('nextZurichMidnight', () => {
  const cases: readonly (readonly [string, string])[] = [
    ['2027-01-04T07:00:00Z', '2027-01-04T23:00:00.000Z'], // winter
    ['2027-07-01T12:00:00Z', '2027-07-01T22:00:00.000Z'], // summer
    ['2027-01-04T22:59:59Z', '2027-01-04T23:00:00.000Z'],
    ['2027-01-04T23:00:00Z', '2027-01-05T23:00:00.000Z'], // at midnight: the one after
    ['2027-03-27T23:30:00Z', '2027-03-28T22:00:00.000Z'], // the clocks go forward that night
    ['2027-10-30T22:30:00Z', '2027-10-31T23:00:00.000Z'], // and back
  ];
  for (const [instant, midnight] of cases) {
    it(`follows ${instant} with ${midnight}`, () => assert.equal(nextZurichMidnight(new Date(instant)).toISOString(), midnight));
  }
});

describe('addDays', () => {
  it('steps over a month and a year, both ways', () => {
    assert.equal(addDays('2027-03-01', -1), '2027-02-28');
    assert.equal(addDays('2027-01-01', -1), '2026-12-31');
    assert.equal(addDays('2026-12-31', 7), '2027-01-07');
  });
});

describe('clockOf', () => {
  it('returns the override when one is set', () => {
    const fixed = new Date('2027-01-05T08:00:00Z');
    assert.equal(clockOf(fixed)().toISOString(), fixed.toISOString());
  });

  it('returns the current time otherwise', () => {
    const before = Date.now();
    const now = clockOf(undefined)().getTime();
    assert.ok(now >= before && now <= Date.now());
  });
});

describe('startOfZurichDay', () => {
  it('is Swiss midnight, in winter and in summer', () => {
    assert.equal(startOfZurichDay('2027-01-05').toISOString(), '2027-01-04T23:00:00.000Z');
    assert.equal(startOfZurichDay('2027-07-05').toISOString(), '2027-07-04T22:00:00.000Z');
  });
});
