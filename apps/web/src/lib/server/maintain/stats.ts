/**
 * `maintain stats --from <day> --to <day>`: per day the counts of FR-025 (research 11). A player counts as started
 * only after an answer to that day's set, so visits without cookies or by bots stay out of it.
 */

import { addDays, startOfZurichDay, type Day } from '../clock.ts';
import { isExpired } from '../run/runRules.ts';
import type { RunOutcome } from '../store/runStore.ts';
import type { Store } from '../store/store.ts';
import { refused, type Report } from './report.ts';

const COLUMNS = ['day', 'set', 'visited', 'started', 'finished', 'returned', 'ratings', 'explanations', 'runs', 'runners', 'won', 'failed', 'expired'] as const;
/** Day and set left-aligned at these widths; the counts right-aligned under their headers. */
const DAY_WIDTH = 10;
const KIND_WIDTH = 'scheduled'.length;
const NO_SET = 'none';

type Counts = Record<(typeof COLUMNS)[number], string | number>;
type RunCounts = Pick<Counts, 'runs' | 'runners' | 'won' | 'failed' | 'expired'>;

export interface StatsRequest {
  readonly from: Day;
  readonly to: Day;
  /** Tells a run left idle from one in progress. */
  readonly now: Date;
}

export async function stats(store: Store, { from, to, now }: StatsRequest): Promise<Report> {
  if (to < from) return refused(`stats: --to ${to} lies before --from ${from}.`);
  const lines = [row(Object.fromEntries(COLUMNS.map((column) => [column, column])) as Counts)];
  for (let day = from; day <= to; day = addDays(day, 1)) lines.push(row({ ...(await dailyCountsOn(store, day)), ...(await runCountsOn(store, day, now)) }));
  return { ok: true, lines };
}

async function runCountsOn(store: Store, day: Day, now: Date): Promise<RunCounts> {
  const runs = await store.runsStartedBetween(startOfZurichDay(day), startOfZurichDay(addDays(day, 1)));
  const outcomes = runs.map((run) => run.outcome ?? (isExpired(run, now) ? 'expired' : null));
  const ended = (outcome: RunOutcome) => outcomes.filter((each) => each === outcome).length;
  return { runs: runs.length, runners: new Set(runs.map((run) => run.playerId)).size, won: ended('won'), failed: ended('failed'), expired: ended('expired') };
}

async function dailyCountsOn(store: Store, day: Day): Promise<Omit<Counts, keyof RunCounts>> {
  const visitors = await store.visitorsOn(day);
  const returned = (await store.visitedBefore(day, visitors)).length;
  const set = await store.dailySetOn(day);
  if (set === undefined) return { day, set: NO_SET, visited: visitors.length, started: 0, finished: 0, returned, ratings: 0, explanations: 0 };
  const answers = new Map<number, number>();
  for (const attempt of await store.attemptsOfSet(set.id)) {
    if (attempt.answeredAt !== null) answers.set(attempt.playerId, (answers.get(attempt.playerId) ?? 0) + 1);
  }
  return {
    day,
    set: set.kind,
    visited: visitors.length,
    started: answers.size,
    finished: [...answers.values()].filter((count) => count === set.puzzles.length).length,
    returned,
    ratings: await store.ratingCountOfSet(set.id),
    explanations: await store.explanationViewCountOfSet(set.id),
  };
}

function row(counts: Counts): string {
  return COLUMNS.map((column, index) => {
    const text = String(counts[column]);
    if (index === 0) return text.padEnd(DAY_WIDTH);
    if (index === 1) return text.padEnd(KIND_WIDTH);
    return text.padStart(column.length);
  }).join('  ');
}
