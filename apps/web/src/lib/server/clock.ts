/** Time and days. A day is the calendar date in Zurich, where the daily set changes at midnight (research 6). */

/** A calendar day as `YYYY-MM-DD`. */
export type Day = string;

export type Clock = () => Date;

const ZURICH = 'Europe/Zurich';
/** `en-CA` formats a date as `YYYY-MM-DD`. */
const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', { timeZone: ZURICH, year: 'numeric', month: '2-digit', day: '2-digit' });

export function zurichDay(instant: Date): Day {
  return DAY_FORMAT.format(instant);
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
