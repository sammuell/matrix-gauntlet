/** Time and days. A day is the calendar date in Zurich, where the daily set changes at midnight (research 6). */

import { MS_PER_HOUR } from '../duration.ts';

/** A calendar day as `YYYY-MM-DD`. */
export type Day = string;

export type Clock = () => Date;

const ZURICH = 'Europe/Zurich';
/** `en-CA` formats a date as `YYYY-MM-DD`. */
const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', { timeZone: ZURICH, year: 'numeric', month: '2-digit', day: '2-digit' });

export function zurichDay(instant: Date): Day {
  return DAY_FORMAT.format(instant);
}

/** Zurich is one or two hours ahead of UTC, and its clocks change after midnight, never at it. */
const SUMMER_OFFSET = 2;
const WINTER_OFFSET = 1;

/** The instant at which the day after the given one begins in Zurich. */
export function nextZurichMidnight(instant: Date): Date {
  return startOfZurichDay(addDays(zurichDay(instant), 1));
}

/** The instant at which the day begins in Zurich. */
export function startOfZurichDay(day: Day): Date {
  const utcMidnight = Date.parse(`${day}T00:00:00Z`);
  const summer = new Date(utcMidnight - SUMMER_OFFSET * MS_PER_HOUR);
  return zurichDay(summer) === day ? summer : new Date(utcMidnight - WINTER_OFFSET * MS_PER_HOUR);
}

/** The day the given number of days later, or earlier when negative. */
export function addDays(day: Day, days: number): Day {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The real time, or the fixed override of development (config). */
export function clockOf(override: Date | undefined): Clock {
  return override === undefined ? () => new Date() : () => new Date(override);
}
