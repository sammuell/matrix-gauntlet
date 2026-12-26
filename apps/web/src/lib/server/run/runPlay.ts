/**
 * A player's run: its state, starting, answering, rating and going on (specs/009-gauntlet-run/plan.md). Level and
 * lives are derived from the attempts (runRules.ts). Nothing here serves a puzzle on a page load.
 */

import { zurichDay } from '../clock.ts';
import { todaysSet, type AutomaticDrawing } from '../daily/todaysSet.ts';
import { rateAttempt, skipAttempt, type Skip } from '../logging.ts';
import { isRatingOpen } from '../ratingStep.ts';
import { isOptionIndex } from '../requests.ts';
import type { Run, RunAttempt } from '../store/runStore.ts';
import type { Store } from '../store/store.ts';
import { refreshActivePool } from './activePool.ts';
import { drawRunPuzzle } from './drawRunPuzzle.ts';
import { deadlineOf, expiryOf, hasTimedOut, isExpired, isLate, levelOf, missedPuzzleId, outcomeAfter, TOP_LEVEL } from './runRules.ts';

/** The player's latest run and its attempts, in order. */
export interface RunState {
  readonly run: Run | undefined;
  readonly attempts: readonly RunAttempt[];
}

/** done: what was asked for stands, now or from an earlier request, and concerns the puzzle at the position. */
export type RunActionOutcome = { readonly kind: 'done'; readonly position: number } | { readonly kind: 'refused' };

export interface RunAnswer {
  readonly puzzleId: number;
  readonly option: number;
  readonly at: Date;
}

export interface RunRating extends Skip {
  readonly puzzleId: number;
  /** Undefined for Skip. */
  readonly value: number | undefined;
}

const REFUSED: RunActionOutcome = { kind: 'refused' };

/** The run as it stands at the time: timeouts and expiry are settled here, whenever it is read (research 3). */
export async function currentRun(store: Store, playerId: number, { now }: AutomaticDrawing): Promise<RunState> {
  await settle(store, await storedRun(store, playerId), now);
  return storedRun(store, playerId);
}

async function storedRun(store: Store, playerId: number): Promise<RunState> {
  const run = await store.latestRun(playerId);
  return { run, attempts: run === undefined ? [] : await store.runAttempts(run.id) };
}

async function settle(store: Store, state: RunState, now: Date): Promise<void> {
  const { run, attempts } = state;
  if (!isInProgress(run)) return;
  const open = openAttempt(state);
  const expired = isExpired(run, now);
  if (open !== undefined && (expired || isLate(attempts, open, now))) await store.timeOut(open.id, deadlineOf(attempts, open));
  if (expired) await store.endRun(run.id, 'expired', expiryOf(run));
  // Also a timeout written by an earlier request that did not get to end the run.
  else await endIfDecided(store, run.id, now);
}

export function isInProgress(run: Run | undefined): run is Run {
  return run !== undefined && run.outcome === null;
}

/** The puzzle waiting for an answer, if any. */
export function openAttempt({ run, attempts }: RunState): RunAttempt | undefined {
  const last = attempts.at(-1);
  return isInProgress(run) && last?.answeredAt === null ? last : undefined;
}

/** Whether every level has a puzzle a run may serve today. */
export async function isRunAvailable(store: Store, { now }: AutomaticDrawing): Promise<boolean> {
  const daily = await store.dailyPuzzleIdsFrom(zurichDay(now));
  for (let level = 1; level <= TOP_LEVEL; level++) {
    if ((await store.puzzlesOfLevel(level)).every((puzzle) => daily.has(puzzle.id))) return false;
  }
  return true;
}

/** Starts a run and serves its first puzzle, unless one is in progress or no run can be offered. */
export async function startRun(store: Store, playerId: number, drawing: AutomaticDrawing): Promise<void> {
  const state = await currentRun(store, playerId, drawing);
  // A run in progress without a puzzle is one whose first serving failed: it gets puzzle 1 now.
  const unserved = isInProgress(state.run) && state.attempts.length === 0 ? state.run : undefined;
  if ((isInProgress(state.run) && unserved === undefined) || !(await isRunAvailable(store, drawing))) return;
  const run = unserved ?? (await store.startRun(playerId, drawing.now));
  if (run !== undefined) await serveNext(store, { run, attempts: [] }, drawing);
}

/** The next puzzle, once the last one is answered and rated or skipped. */
export async function nextPuzzle(store: Store, { run, attempts }: RunState, drawing: AutomaticDrawing): Promise<void> {
  const last = attempts.at(-1);
  if (!isInProgress(run) || (last !== undefined && last.ratingStepDoneAt === null)) return;
  await serveNext(store, { run, attempts }, drawing);
  await store.touchRun(run.id, drawing.now);
}

export async function answerRun(store: Store, state: RunState, { puzzleId, option, at }: RunAnswer): Promise<RunActionOutcome> {
  const attempt = state.attempts.find((served) => served.puzzleId === puzzleId);
  if (state.run === undefined || attempt === undefined) return REFUSED;
  // A second answer, say from another tab, gets the outcome of the first.
  if (attempt.answeredAt !== null) return { kind: 'done', position: attempt.position };
  const puzzle = await store.storedPuzzle(puzzleId);
  if (!isInProgress(state.run) || puzzle === undefined || !isOptionIndex(option, puzzle.optionSvgs.length)) return REFUSED;
  await store.answer(attempt.id, { option, correct: option === puzzle.answer, at });
  await endIfDecided(store, state.run.id, at);
  await store.touchRun(state.run.id, at);
  return { kind: 'done', position: attempt.position };
}

export interface RunTimeout {
  readonly puzzleId: number;
  readonly at: Date;
}

/** The countdown reached zero: writes the timeout if the limit has passed by the server's clock. */
export async function timeOutRun(store: Store, state: RunState, { puzzleId, at }: RunTimeout): Promise<RunActionOutcome> {
  const attempt = state.attempts.find((served) => served.puzzleId === puzzleId);
  if (state.run === undefined || attempt === undefined) return REFUSED;
  const done: RunActionOutcome = { kind: 'done', position: attempt.position };
  if (attempt.answeredAt !== null) return done;
  if (!isInProgress(state.run) || !hasTimedOut(state.attempts, attempt, at)) return REFUSED;
  await store.timeOut(attempt.id, deadlineOf(state.attempts, attempt));
  await endIfDecided(store, state.run.id, at);
  return done;
}

/** The player gives the run up: it counts as expired (FR-018). */
export async function endRunEarly(store: Store, state: RunState, at: Date): Promise<void> {
  if (!isInProgress(state.run)) return closeOpenRatingStep(store, state, at);
  const open = openAttempt(state);
  if (open !== undefined) await store.timeOut(open.id, new Date(Math.min(at.getTime(), deadlineOf(state.attempts, open).getTime())));
  await store.endRun(state.run.id, 'expired', at);
}

/** For a run already decided, whose rating step still offers to end it: the page moves on to what follows. */
async function closeOpenRatingStep(store: Store, { attempts }: RunState, at: Date): Promise<void> {
  const last = attempts.at(-1);
  if (last !== undefined && isRatingOpen(last)) await store.finishRatingStep(last.id, at);
}

export async function closeRunRating(store: Store, { run, attempts }: RunState, { puzzleId, value, ...skip }: RunRating): Promise<RunActionOutcome> {
  const attempt = attempts.find((served) => served.puzzleId === puzzleId && served.answeredAt !== null);
  if (run === undefined || attempt === undefined) return REFUSED;
  const closed = value === undefined ? await skipAttempt(store, attempt, skip) : await rateAttempt(store, attempt, { value, ...skip });
  if (!closed) return REFUSED;
  await store.touchRun(run.id, skip.at);
  return { kind: 'done', position: attempt.position };
}

async function endIfDecided(store: Store, runId: number, at: Date): Promise<void> {
  const outcome = outcomeAfter(await store.runAttempts(runId));
  if (outcome !== undefined) await store.endRun(runId, outcome, at);
}

async function serveNext(store: Store, { run, attempts }: { readonly run: Run; readonly attempts: readonly RunAttempt[] }, drawing: AutomaticDrawing): Promise<void> {
  const puzzleId = await drawFor(store, { playerId: run.playerId, attempts }, drawing);
  if (puzzleId === undefined) return;
  await store.serveInRun({ runId: run.id, playerId: run.playerId, puzzleId, position: attempts.length + 1, at: drawing.now });
}

/** Today's daily set is drawn first, so it cannot later take a puzzle the run has shown (research 6). */
async function drawFor(store: Store, { playerId, attempts }: { readonly playerId: number; readonly attempts: readonly RunAttempt[] }, drawing: AutomaticDrawing): Promise<number | undefined> {
  const today = zurichDay(drawing.now);
  await todaysSet(store, today, drawing);
  await refreshActivePool(store, drawing);
  const level = levelOf(attempts);
  const missedId = missedPuzzleId(attempts);
  return drawRunPuzzle({
    candidates: (await store.activePool()).filter((puzzle) => puzzle.level === level),
    inRun: new Set(attempts.map((attempt) => attempt.puzzleId)),
    daily: await store.dailyPuzzleIdsFrom(today),
    seen: await store.seenPuzzles(playerId),
    missed: missedId === undefined ? undefined : await store.storedPuzzle(missedId),
  }, drawing.random);
}
