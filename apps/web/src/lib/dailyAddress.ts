/**
 * The addresses of the daily puzzles. Each names the day of its set, so a page stays the same page after the daily
 * set changed (specs/016-puzzle-comments/research.md 12).
 */

import type { Day } from './server/clock.ts';

/** What an address names: a page of the daily puzzles, or without a day one of the run. */
export interface Place {
  readonly day?: Day | undefined;
  /** The answered puzzle whose feedback to show; without it the first unanswered puzzle or the result. */
  readonly position?: number | undefined;
}

export function dailyAddress(place: Place & { readonly day: Day }): string {
  return `/daily?${queryOf(place).join('&')}`;
}

/** Where a form sends its action, keeping the page it is on. */
export function actionAddress(action: string, place: Place): string {
  return `?${[...queryOf(place), `/${action}`].join('&')}`;
}

function queryOf({ day, position }: Place): readonly string[] {
  return [...(day === undefined ? [] : [`day=${day}`]), ...(position === undefined ? [] : [`puzzle=${position}`])];
}
