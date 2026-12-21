/**
 * A player's daily play: the set they are on, what the page shows, serving, answering and the result. Not stored:
 * derived from the player's attempts of the set (data model, "daily play").
 */

import { addDays, type Day } from '../clock.ts';
import type { Attempt, DailySet, Store } from '../store/store.ts';
import { todaysSet, type AutomaticDrawing } from './todaysSet.ts';

export interface Play {
  readonly playerId: number;
  readonly set: DailySet;
  readonly attempts: readonly Attempt[];
}

export type View =
  | { readonly kind: 'puzzle'; readonly position: number }
  | { readonly kind: 'feedback'; readonly position: number }
  | { readonly kind: 'result' };

export type AnswerOutcome = { readonly kind: 'answered'; readonly position: number } | { readonly kind: 'refused' };

const MS_PER_SECOND = 1000;

/** Yesterday's set while the player has an unfinished play of it (started before midnight), else today's. */
export interface PlayerDay {
  readonly playerId: number;
  readonly today: Day;
}

/** A puzzle of the player's set, at a time. */
export interface PuzzleAt {
  readonly puzzleId: number;
  readonly at: Date;
}

export interface AnswerAt extends PuzzleAt {
  readonly option: number;
}

export async function currentPlay(store: Store, { playerId, today }: PlayerDay, drawing: AutomaticDrawing): Promise<Play> {
  const yesterday = await store.dailySetOn(addDays(today, -1));
  if (yesterday !== undefined) {
    const attempts = await store.attemptsOf(playerId, yesterday.id);
    if (attempts.length > 0 && answeredCount(attempts) < yesterday.puzzles.length) return { playerId, set: yesterday, attempts };
  }
  const set = await todaysSet(store, today, drawing);
  return { playerId, set, attempts: await store.attemptsOf(playerId, set.id) };
}

/** The feedback of an answered puzzle when the page asks for it; else the first unanswered puzzle, or the result. */
export function viewOf(play: Play, requestedPosition: number | undefined): View {
  if (requestedPosition !== undefined && answerOf(play, requestedPosition) !== undefined) return { kind: 'feedback', position: requestedPosition };
  const position = currentPosition(play);
  return position === undefined ? { kind: 'result' } : { kind: 'puzzle', position };
}

/** Writes the attempt when the puzzle is first shown; a reload keeps its time. */
export function serve(store: Store, play: Play, { puzzleId, at }: PuzzleAt): Promise<Attempt> {
  return store.serve({ playerId: play.playerId, dailySetId: play.set.id, puzzleId, at });
}

export async function submitAnswer(store: Store, play: Play, { puzzleId, option, at }: AnswerAt): Promise<AnswerOutcome> {
  const position = play.set.puzzles.find((puzzle) => puzzle.puzzleId === puzzleId)?.position;
  if (position === undefined) return { kind: 'refused' };
  // A second answer, say from another tab, gets the feedback of the first (FR-016).
  if (answerOf(play, position) !== undefined) return { kind: 'answered', position };
  const attempt = play.attempts.find((served) => served.puzzleId === puzzleId);
  const puzzle = await store.storedPuzzle(puzzleId);
  if (attempt === undefined || position !== currentPosition(play) || puzzle === undefined) return { kind: 'refused' };
  if (!Number.isInteger(option) || option < 0 || option >= puzzle.optionSvgs.length) return { kind: 'refused' };
  await store.answer(attempt.id, { option, correct: option === puzzle.answer, at });
  return { kind: 'answered', position };
}

export interface Result {
  readonly correct: number;
  readonly total: number;
  /** From the first puzzle shown to the last answer, by the server's clock (FR-019). */
  readonly seconds: number;
  /** Correct or not, in puzzle order. */
  readonly marks: readonly boolean[];
}

export function resultOf(play: Play): Result {
  const answered = play.set.puzzles.map((puzzle) => answerOf(play, puzzle.position));
  const firstServed = Math.min(...play.attempts.map((attempt) => attempt.servedAt.getTime()));
  const lastAnswer = Math.max(...play.attempts.map((attempt) => attempt.answeredAt?.getTime() ?? firstServed));
  const marks = answered.map((attempt) => attempt?.correct === true);
  return { correct: marks.filter(Boolean).length, total: play.set.puzzles.length, seconds: Math.round((lastAnswer - firstServed) / MS_PER_SECOND), marks };
}

/** The explanation of a puzzle the player answered; none before the answer or in an automatic set. */
export function explanationOf(play: Play, puzzleId: number): string | undefined {
  const entry = play.set.puzzles.find((puzzle) => puzzle.puzzleId === puzzleId);
  if (entry === undefined || play.set.kind === 'automatic' || answerOf(play, entry.position) === undefined) return undefined;
  return entry.explanation ?? undefined;
}

/** The answered attempt at a position of the set, if the player answered it. */
export function answerOf(play: Play, position: number): Attempt | undefined {
  const puzzleId = play.set.puzzles.find((puzzle) => puzzle.position === position)?.puzzleId;
  return play.attempts.find((attempt) => attempt.puzzleId === puzzleId && attempt.answeredAt !== null);
}

function currentPosition(play: Play): number | undefined {
  return play.set.puzzles.find((puzzle) => answerOf(play, puzzle.position) === undefined)?.position;
}

function answeredCount(attempts: readonly Attempt[]): number {
  return attempts.filter((attempt) => attempt.answeredAt !== null).length;
}
