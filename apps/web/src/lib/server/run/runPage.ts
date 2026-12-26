/**
 * What the run page shows, decided here so the components only draw it. Before an answer only public puzzle data
 * goes in (FR-008); the solved matrix and the marks come only with the feedback.
 */

import type { AutomaticDrawing } from '../daily/todaysSet.ts';
import { RATING_SCALE } from '../logging.ts';
import { isRatingOpen } from '../ratingStep.ts';
import { NOTICES, RUN_GUESSING_TIP, RUN_HOW_TO_SOLVE, RUN_INTRO, SUBMIT_LABEL, missHeadline, publicPuzzleOf, romanOf, solvedView, unansweredView, type Mark, type MarkedOption, type ShownOption } from '../pageParts.ts';
import type { Run, RunAttempt } from '../store/runStore.ts';
import { formatDuration } from '../../duration.ts';
import type { Store, StoredPuzzle } from '../store/store.ts';
import { isInProgress, isRunAvailable, openAttempt, type RunState } from './runPlay.ts';
import { livesText, runShareText } from './runShareText.ts';
import { deadlineOf, levelOf, LIVES, livesLeft, totalSeconds } from './runRules.ts';

export interface LivesShown {
  readonly left: number;
  readonly total: number;
}

export interface LevelTries {
  readonly level: string;
  /** One mark per puzzle of the level, in order. */
  readonly tries: readonly Mark[];
}

export type RunPage =
  | { readonly state: 'blocked'; readonly notice: string }
  | { readonly state: 'start'; readonly intro: string; readonly howToSolve: string; readonly guessingTip: string }
  | { readonly state: 'unavailable' }
  | {
      readonly state: 'puzzle';
      readonly number: number;
      readonly level: string;
      readonly lives: LivesShown;
      readonly hatching: string | undefined;
      readonly puzzle: { readonly id: number; readonly matrixSvg: string; readonly matrixAlt: string; readonly options: readonly ShownOption[] };
      readonly submitLabel: string;
      /** What is left of the time limit, as the server counts it (research 4). */
      readonly remainingMs: number;
    }
  | {
      /** Nothing about the answer, not even the lives. */
      readonly state: 'rating';
      readonly puzzleId: number;
      readonly heading: string;
      readonly scale: readonly number[];
    }
  | {
      readonly state: 'feedback';
      readonly puzzleId: number;
      readonly number: number;
      readonly level: string;
      readonly correct: boolean;
      readonly headline: string;
      readonly solvedMatrixSvg: string;
      readonly solvedMatrixAlt: string;
      readonly options: readonly MarkedOption[];
      /** The player's own, if stored. */
      readonly comment: string | undefined;
      readonly lives: LivesShown;
      /** What follows: the next puzzle, or the result once the run is decided. */
      readonly next: 'puzzle' | 'result';
      readonly inProgress: boolean;
    }
  | {
      readonly state: 'result';
      readonly headline: string;
      /** The total solve time. */
      readonly time: string;
      /** The levels reached, from I up. */
      readonly levels: readonly LevelTries[];
      readonly shareText: string;
    };

export const BLOCKED_RUN_PAGE: RunPage = { state: 'blocked', notice: NOTICES.cookiesBlocked };

export interface RunPageRequest {
  /** The answered puzzle whose feedback the page asks for (`/run?puzzle=n`), if any. */
  readonly requestedPosition: number | undefined;
  /** For the share text. */
  readonly siteOrigin: string;
  readonly drawing: AutomaticDrawing;
}

/** The open rating step comes first, then the feedback asked for, then the run as it stands. */
export async function runPage(store: Store, state: RunState, { requestedPosition, siteOrigin, drawing }: RunPageRequest): Promise<RunPage> {
  const { run, attempts } = state;
  const last = attempts.at(-1);
  if (run === undefined || last === undefined || run.outcome === 'expired') {
    return (await isRunAvailable(store, drawing)) ? { state: 'start', intro: RUN_INTRO, howToSolve: RUN_HOW_TO_SOLVE, guessingTip: RUN_GUESSING_TIP } : { state: 'unavailable' };
  }
  if (isRatingOpen(last)) return ratingPage(store, last);
  const requested = attempts.find((attempt) => attempt.position === requestedPosition && attempt.answeredAt !== null);
  if (requested !== undefined) return feedbackPage(store, state, requested);
  const open = openAttempt(state);
  if (open !== undefined) return puzzlePage(store, state, { attempt: open, now: drawing.now });
  return isInProgress(run) ? feedbackPage(store, state, last) : resultPage({ run, attempts }, siteOrigin);
}

async function puzzlePage(store: Store, { attempts }: RunState, { attempt, now }: { readonly attempt: RunAttempt; readonly now: Date }): Promise<RunPage> {
  const { puzzleId, position } = attempt;
  const puzzle = await publicPuzzleOf(store, puzzleId);
  return {
    state: 'puzzle', number: position, level: romanOf(puzzle.level), lives: livesShown(attempts),
    ...unansweredView(puzzle),
    submitLabel: SUBMIT_LABEL, remainingMs: Math.max(0, deadlineOf(attempts, attempt).getTime() - now.getTime()),
  };
}

async function ratingPage(store: Store, { puzzleId, position }: RunAttempt): Promise<RunPage> {
  const { level } = await publicPuzzleOf(store, puzzleId);
  return { state: 'rating', puzzleId, heading: `Puzzle ${position} · Level ${romanOf(level)}`, scale: RATING_SCALE };
}

async function feedbackPage(store: Store, { run, attempts }: RunState, attempt: RunAttempt): Promise<RunPage> {
  const puzzle = await store.storedPuzzle(attempt.puzzleId);
  if (puzzle === undefined) throw new Error(`Puzzle ${attempt.puzzleId} of the run is missing.`);
  const correct = attempt.correct === true;
  const isLast = attempt.position === attempts.length;
  return {
    state: 'feedback', puzzleId: attempt.puzzleId, number: attempt.position, level: romanOf(puzzle.level), correct,
    headline: headlineOf(attempt, puzzle),
    ...solvedView(puzzle, attempt.option),
    comment: await store.commentOf(attempt.id),
    lives: livesShown(attempts.slice(0, attempt.position)),
    next: !isInProgress(run) && isLast ? 'result' : 'puzzle',
    inProgress: isInProgress(run),
  };
}

function headlineOf({ correct, timedOut }: RunAttempt, puzzle: StoredPuzzle): string {
  if (correct === true) return 'Correct';
  return missHeadline(timedOut ? 'Time is up' : 'Wrong', puzzle);
}

function resultPage({ run, attempts }: { readonly run: Run; readonly attempts: readonly RunAttempt[] }, siteOrigin: string): RunPage {
  const summary = {
    endedAt: run.endedAt ?? run.lastActionAt, won: run.outcome === 'won', level: levelOf(attempts), lives: livesLeft(attempts),
    seconds: totalSeconds(attempts), marks: attempts.map((attempt) => attempt.correct === true),
  };
  const headline = summary.won ? `You beat the Matrix Gauntlet with ${livesText(summary.lives)} left.` : `No lives left. You made it to level ${romanOf(summary.level)}.`;
  return { state: 'result', headline, time: formatDuration(summary.seconds), levels: levelTries(attempts), shareText: runShareText(summary, siteOrigin) };
}

function levelTries(attempts: readonly RunAttempt[]): readonly LevelTries[] {
  const rows: { level: string; tries: Mark[] }[] = [];
  for (const [index, attempt] of attempts.entries()) {
    const level = romanOf(levelOf(attempts.slice(0, index)));
    if (rows.at(-1)?.level !== level) rows.push({ level, tries: [] });
    rows.at(-1)?.tries.push(markOf(attempt));
  }
  return rows;
}

function markOf({ correct, timedOut }: RunAttempt): Mark {
  if (correct === true) return 'correct';
  return timedOut ? 'timeUp' : 'wrong';
}

export function livesShown(attempts: readonly RunAttempt[]): LivesShown {
  return { left: livesLeft(attempts), total: LIVES };
}
