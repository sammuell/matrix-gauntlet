/**
 * Work: the solver's assignments in one run of `generate`, weighted so that it tracks time. Unlike the clock,
 * it is the same for a request on every machine, so a run ended by its work budget ends the same way everywhere.
 * The clock is read only here, for the cutoff that protects the player on a machine far slower than expected.
 */

/**
 * One assignment of a line search is the unit of work. Measured over the gate seeds on 2026-12-20: about 88 ns
 * per line assignment and 2,324 ns per matrix assignment, which fill a whole matrix and test the rule on it.
 */
export const LINE_ASSIGNMENT_WORK = 1;
export const MATRIX_ASSIGNMENT_WORK = 26;

/**
 * The most work one run of `generate` may use: below it, every gate seed that succeeds took at most 5 s, half the
 * cutoff, on the reference machine (scripts/workRate.ts, 2026-12-20; the cheapest slower seed used 65,983,083).
 */
export const WORK_BUDGET = 65_000_000;

export interface WorkMeter {
  /** Work charged so far. */
  readonly used: number;
  /** Adds work; throws once the run must end. */
  charge(units: number): void;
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
  let used = 0;
  return {
    get used() {
      return used;
    },
    charge(units) {
      used += units;
      // The budget first: a run past both ends the same way on every machine.
      if (used > budget) throw new WorkBudgetExceeded(budget);
      if (now() >= deadline) throw new CutoffReached();
    },
  };
}

/** For the solver outside `generate` (`verify`, `try`, tests): nothing to limit, so nothing is kept. */
export const UNLIMITED: WorkMeter = {
  used: 0,
  charge() {},
};
