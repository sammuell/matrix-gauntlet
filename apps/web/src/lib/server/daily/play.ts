/**
 * A player's daily play: the set they are on, what the page shows, serving, answering and the result. Not stored:
 * derived from the player's attempts of the set (data model, "daily play").
 */

import { MS_PER_SECOND } from '../../duration.ts';
import { addDays, type Day } from '../clock.ts';
import { isRatingOpen } from '../ratingStep.ts';
import { isOptionIndex, type RequestedPage } from '../requests.ts';
import type { Attempt, DailySet, Store } from '../store/store.ts';
import { todaysSet, type AutomaticDrawing } from './todaysSet.ts';

export interface Play {
  readonly playerId: number;
  readonly set: DailySet;
  readonly attempts: readonly Attempt[];
}

export type View =
  | { readonly kind: 'puzzle'; readonly position: number }
  | { readonly kind: 'rating'; readonly position: number }
  | { readonly kind: 'feedback'; readonly position: number }
  | { readonly kind: 'result' };

export type AnswerOutcome = { readonly kind: 'answered'; readonly position: number } | { readonly kind: 'refused' };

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
  const unfinished = await unfinishedPlayOfYesterday(store, { playerId, today });
  if (unfinished !== undefined) return unfinished;
  const set = await todaysSet(store, today, drawing);
  return { playerId, set, attempts: await store.attemptsOf(playerId, set.id) };
}

/** The play of the day an address names: yesterday's also once it is finished, for its feedback and result (FR-023). */
export async function playOn(store: Store, { requestedDay, ...day }: PlayerDay & Pick<RequestedPage, 'requestedDay'>, drawing: AutomaticDrawing): Promise<Play> {
  const named = requestedDay === addDays(day.today, -1) ? await playOfYesterday(store, day) : undefined;
  return named ?? currentPlay(store, day, drawing);
}

/** The player's play of the day's set, read only: no set is drawn and nothing is written. */
export async function playSoFar(store: Store, { playerId, today }: PlayerDay): Promise<Play | undefined> {
  const unfinished = await unfinishedPlayOfYesterday(store, { playerId, today });
  if (unfinished !== undefined) return unfinished;
  const set = await store.dailySetOn(today);
  return set === undefined ? undefined : { playerId, set, attempts: await store.attemptsOf(playerId, set.id) };
}

async function unfinishedPlayOfYesterday(store: Store, day: PlayerDay): Promise<Play | undefined> {
  const play = await playOfYesterday(store, day);
  return play === undefined || isFinished(play) ? undefined : play;
}

/** Undefined when the player did not start yesterday's set. */
async function playOfYesterday(store: Store, { playerId, today }: PlayerDay): Promise<Play | undefined> {
  const set = await store.dailySetOn(addDays(today, -1));
  if (set === undefined) return undefined;
  const play = { playerId, set, attempts: await store.attemptsOf(playerId, set.id) };
  return play.attempts.length > 0 ? play : undefined;
}

/**
 * The open rating step comes first, whatever the page asks for, so nothing about the answer shows before it (FR-009);
 * then the feedback the page asks for, once its step is done; else the first unanswered puzzle, or the result.
 */
export function viewOf(play: Play, requestedPosition: number | undefined): View {
  const rating = openRatingStepPosition(play);
  if (rating !== undefined) return { kind: 'rating', position: rating };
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
  if (!isOptionIndex(option, puzzle.optionSvgs.length)) return { kind: 'refused' };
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

/** The answered attempt at a position of the set, if the player answered it. */
export function answerOf(play: Play, position: number): Attempt | undefined {
  const puzzleId = play.set.puzzles.find((puzzle) => puzzle.position === position)?.puzzleId;
  return play.attempts.find((attempt) => attempt.puzzleId === puzzleId && attempt.answeredAt !== null);
}

function currentPosition(play: Play): number | undefined {
  return play.set.puzzles.find((puzzle) => answerOf(play, puzzle.position) === undefined)?.position;
}

/** The position whose answer waits for a rating or a skip; at most one, since puzzles are answered in order. */
function openRatingStepPosition(play: Play): number | undefined {
  return play.set.puzzles.find((puzzle) => isRatingOpen(answerOf(play, puzzle.position)))?.position;
}

function hasRatingStepDone(attempt: Attempt | undefined): boolean {
  return attempt !== undefined && attempt.ratingStepDoneAt !== null;
}

/** Every puzzle answered and rated or skipped: a set started before midnight stays the player's until then. */
export function isFinished(play: Play): boolean {
  return play.set.puzzles.every((puzzle) => hasRatingStepDone(answerOf(play, puzzle.position)));
}
