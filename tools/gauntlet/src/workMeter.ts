/**
 * Work: the solver's assignments in one run of `generate`, weighted so that it tracks time. Unlike the clock,
 * it is the same for a request on every machine, so a run ended by its work budget ends the same way everywhere.
 * The clock is read only here, for the cutoff that protects the player on a machine far slower than expected.
 */

/** The two kinds of solver assignment: a line search tries one line, a matrix search fills a whole matrix. */
export type WorkKind = 'line' | 'matrix';

/**
 * Work per assignment of each kind: one assignment of a line search is the unit. Fitted by least squares over the
 * gate seeds on 2026-12-20 (scripts/workRate.ts): about 256 ns per line assignment and 457 ns per matrix assignment,
 * the line time taking in the work around the solver too.
 */
export const WORK_WEIGHTS: Readonly<Record<WorkKind, number>> = { line: 1, matrix: 2 };

/**
 * The most work one run of `generate` may use. Every gate seed finished within 5 s, half the cutoff, on the reference
 * machine (scripts/workRate.ts, 2026-12-20; the slowest took 1,867 ms for 8,204,862 work), so the budget is the work
 * that seed would reach at 5 s.
 */
export const WORK_BUDGET = 21_000_000;

/**
 * The largest worst case one search may have, as a share of the work budget: a search that could use more is refused
 * before it starts, the same in `generate` and `verify`, so no single search can use up a run.
 */
export const MAX_SEARCH_SHARE = 1 / 8;
export const SEARCH_LIMIT = MAX_SEARCH_SHARE * WORK_BUDGET;

export interface WorkMeter {
  /** Work charged so far: assignments weighted by kind. */
  readonly used: number;
  /** Assignments charged so far per kind, unweighted: what the calibration fits the weights to. */
  readonly assignments: Readonly<Record<WorkKind, number>>;
  /** Adds the assignments of one search; throws once the run must end. */
  charge(kind: WorkKind, assignments: number): void;
}

export class WorkBudgetExceeded extends Error {
  constructor(budget: number) {
    super(`Work budget of ${budget} units used up`);
    this.name = 'WorkBudgetExceeded';
  }
}

export class CutoffReached extends Error {
  constructor() {
    super('Time limit reached');
    this.name = 'CutoffReached';
  }
}

export interface MeterLimits {
  readonly budget: number;
  /** Counted from the meter's creation. */
  readonly timeLimitMs: number;
  readonly now?: () => number;
}

export function meterFor({ budget, timeLimitMs, now = Date.now }: MeterLimits): WorkMeter {
  const deadline = now() + timeLimitMs;
  const assignments = { line: 0, matrix: 0 };
  let used = 0;
  return {
    get used() {
      return used;
    },
    assignments,
    charge(kind, count) {
      assignments[kind] += count;
      used += count * WORK_WEIGHTS[kind];
      // The budget first: a run past both ends the same way on every machine.
      if (used > budget) throw new WorkBudgetExceeded(budget);
      if (now() >= deadline) throw new CutoffReached();
    },
  };
}

/** For the solver outside `generate` (`verify`, `try`, tests): nothing to limit, so nothing is kept. */
export const UNLIMITED: WorkMeter = {
  used: 0,
  assignments: { line: 0, matrix: 0 },
  charge() {},
};
