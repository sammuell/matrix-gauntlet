/** What a request of the daily puzzles or the run asks for, checked. */

import type { Day } from './clock.ts';

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** The page of the daily puzzles an address asks for. */
export interface RequestedPage {
  /** The day of the set, if the address names one. */
  readonly requestedDay: Day | undefined;
  /** The answered puzzle whose feedback it asks for, if any. */
  readonly requestedPosition: number | undefined;
}

/** The day of the daily set the address names (`?day=2027-01-04`), if any. */
export function requestedDay(url: URL): Day | undefined {
  const day = url.searchParams.get('day');
  return day !== null && DAY_PATTERN.test(day) ? day : undefined;
}

/** The answered puzzle whose feedback the address asks for (`?puzzle=n`), if any. */
export function requestedPosition(url: URL): number | undefined {
  const position = Number(url.searchParams.get('puzzle'));
  return Number.isInteger(position) && position > 0 ? position : undefined;
}

export function numberField(form: FormData, name: string): number {
  return Number(form.get(name));
}

/** Undefined only when the form does not hold it; what is there but no number stays wrong, not missing. */
export function optionalNumberField(form: FormData, name: string): number | undefined {
  return form.has(name) ? numberField(form, name) : undefined;
}

export function isOptionIndex(option: number, optionCount: number): boolean {
  return Number.isInteger(option) && option >= 0 && option < optionCount;
}
