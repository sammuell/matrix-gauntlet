/** The run's part of the store in memory; it also holds what both parts read: puzzles, daily sets and attempts. */

import type { Day } from '../clock.ts';
import type { NewRenewal, PoolPuzzle, Run, RunAttempt, RunOutcome, RunServing, RunStore } from './runStore.ts';
import type { Attempt, DailySet, StoredPuzzle } from './store.ts';

/** One row of attempts, daily or run, as the table holds them. */
export type AttemptRow = Omit<Attempt, 'dailySetId'> & {
  readonly dailySetId: number | null;
  readonly runId: number | null;
  readonly position: number | null;
};

interface Renewal extends NewRenewal {
  readonly id: number;
}

export class MemoryRunStore implements RunStore {
  protected readonly puzzleRows: StoredPuzzle[] = [];
  protected readonly sets: DailySet[] = [];
  protected readonly attemptRows: AttemptRow[] = [];
  readonly #runs: Run[] = [];
  readonly #renewals: Renewal[] = [];

  async startRun(playerId: number, at: Date): Promise<Run | undefined> {
    if (this.#runs.some((run) => run.playerId === playerId && run.outcome === null)) return undefined;
    const run: Run = { id: this.#runs.length + 1, playerId, startedAt: at, lastActionAt: at, endedAt: null, outcome: null };
    this.#runs.push(run);
    return run;
  }

  async latestRun(playerId: number): Promise<Run | undefined> {
    return this.#runs.findLast((run) => run.playerId === playerId);
  }

  async touchRun(runId: number, at: Date): Promise<void> {
    this.#replaceRun(runId, (run) => ({ ...run, lastActionAt: at }));
  }

  async endRun(runId: number, outcome: RunOutcome, at: Date): Promise<void> {
    this.#replaceRun(runId, (run) => (run.outcome === null ? { ...run, outcome, endedAt: at } : run));
  }

  async runsStartedBetween(from: Date, to: Date): Promise<readonly Run[]> {
    return this.#runs.filter((run) => run.startedAt >= from && run.startedAt < to);
  }

  async serveInRun({ runId, playerId, puzzleId, position, at }: RunServing): Promise<RunAttempt> {
    const known = (await this.runAttempts(runId)).find((attempt) => attempt.position === position);
    if (known !== undefined) return known;
    this.addAttempt({ playerId, puzzleId, servedAt: at, dailySetId: null, runId, position });
    return (await this.runAttempts(runId)).find((attempt) => attempt.position === position) as RunAttempt;
  }

  async runAttempts(runId: number): Promise<readonly RunAttempt[]> {
    return this.attemptRows
      .filter((row) => row.runId === runId)
      .map(({ dailySetId: _dailySetId, ...attempt }) => attempt as RunAttempt)
      .sort((a, b) => a.position - b.position);
  }

  async timeOut(attemptId: number, at: Date): Promise<boolean> {
    return this.changeAttempt(attemptId, (row) => (row.answeredAt === null ? { ...row, answeredAt: at, correct: false, timedOut: true } : undefined));
  }

  async seenPuzzles(playerId: number): Promise<ReadonlyMap<number, Date>> {
    const seen = new Map<number, Date>();
    for (const { playerId: owner, puzzleId, servedAt } of this.attemptRows) {
      const latest = seen.get(puzzleId);
      if (owner === playerId && (latest === undefined || latest < servedAt)) seen.set(puzzleId, servedAt);
    }
    return seen;
  }

  async dailyPuzzleIdsFrom(day: Day): Promise<ReadonlySet<number>> {
    return new Set(this.sets.filter((set) => set.day >= day).flatMap((set) => set.puzzles.map((puzzle) => puzzle.puzzleId)));
  }

  async puzzlesOfLevel(level: number): Promise<readonly PoolPuzzle[]> {
    return this.puzzleRows.filter((puzzle) => puzzle.level === level).map(poolPuzzleOf);
  }

  async activePool(): Promise<readonly PoolPuzzle[]> {
    const active = new Set(this.#renewals.at(-1)?.puzzleIds);
    return this.puzzleRows.filter((puzzle) => active.has(puzzle.id)).map(poolPuzzleOf);
  }

  async insertRenewal(renewal: NewRenewal): Promise<boolean> {
    if (this.#renewals.some(({ month, ordinal }) => month === renewal.month && ordinal === renewal.ordinal)) return false;
    this.#renewals.push({ ...renewal, id: this.#renewals.length + 1 });
    return true;
  }

  async renewalCountOf(month: string): Promise<number> {
    return this.#renewals.filter((renewal) => renewal.month === month).length;
  }

  async everActivePuzzleIds(): Promise<ReadonlySet<number>> {
    return new Set(this.#renewals.flatMap((renewal) => renewal.puzzleIds));
  }

  protected addAttempt(served: Pick<AttemptRow, 'playerId' | 'puzzleId' | 'servedAt' | 'dailySetId' | 'runId' | 'position'>): void {
    this.attemptRows.push({ ...served, id: this.attemptRows.length + 1, answeredAt: null, option: null, correct: null, timedOut: false, ratingStepDoneAt: null });
  }

  /** Applies the change unless it declines; true when applied. */
  protected changeAttempt(attemptId: number, change: (row: AttemptRow) => AttemptRow | undefined): boolean {
    const index = this.attemptRows.findIndex((row) => row.id === attemptId);
    const row = this.attemptRows[index];
    const changed = row === undefined ? undefined : change(row);
    if (changed === undefined) return false;
    this.attemptRows[index] = changed;
    return true;
  }

  #replaceRun(runId: number, change: (run: Run) => Run): void {
    const index = this.#runs.findIndex((run) => run.id === runId);
    const run = this.#runs[index];
    if (run !== undefined) this.#runs[index] = change(run);
  }
}

function poolPuzzleOf({ id, level, noveltyKind, noveltyName }: StoredPuzzle): PoolPuzzle {
  return { id, level, noveltyKind, noveltyName };
}
