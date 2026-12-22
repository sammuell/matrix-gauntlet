/**
 * What the daily page shows, decided here so the components only draw it (plan, Complexity Tracking). Before an
 * answer only public puzzle data goes in (FR-015, SC-003); the solved matrix, the solution and the explanation come
 * only with the feedback of an answered puzzle.
 */

import { nextZurichMidnight } from './clock.ts';
import { answerOf, resultOf, serve, viewOf, type Play } from './daily/play.ts';
import { RATING_SCALE } from './logging.ts';
import { HATCHING_SENTENCE, NOTICES, RATING_PURPOSE, SUBMIT_LABEL, missHeadline, publicPuzzleOf, romanOf, solvedView, unansweredView, type MarkedOption, type ShownOption } from './pageParts.ts';
import { shareText } from './daily/shareText.ts';
import { formatDuration } from '../duration.ts';
import type { Store } from './store/store.ts';

export { HATCHING_SENTENCE, NOTICES, RATING_PURPOSE, SUBMIT_LABEL };
export const HOW_IT_WORKS = 'Find the rule in each row and column, then pick the option that fits the "?". 4 puzzles a day.';
export const NEXT_SET_LINE = 'New puzzles at midnight, Swiss time.';
/** The order of the feedback's parts (FR-013); the rating comes before them, on the rating step. */
const FEEDBACK_PARTS = ['headline', 'solvedMatrix', 'options', 'explanation', 'next'] as const;
export type FeedbackPart = (typeof FEEDBACK_PARTS)[number];
/** An automatic set has no explanations, so its feedback has no such part. */
const UNEXPLAINED_PARTS = FEEDBACK_PARTS.filter((part) => part !== 'explanation');

export type DailyPage =
  | { readonly state: 'blocked'; readonly notice: string }
  | {
      readonly state: 'puzzle';
      readonly intro: { readonly number: number; readonly total: number; readonly level: string; readonly howItWorks: string | undefined; readonly hatching: string | undefined };
      readonly puzzle: { readonly id: number; readonly matrixSvg: string; readonly matrixAlt: string; readonly options: readonly ShownOption[] };
      readonly submitLabel: string;
    }
  | {
      /** Only what the question needs: nothing about the answer reaches the player before they rate or skip (FR-009). */
      readonly state: 'rating';
      readonly puzzleId: number;
      readonly number: number;
      readonly total: number;
      readonly level: string;
      readonly purpose: string;
      readonly scale: readonly number[];
    }
  | {
      readonly state: 'feedback';
      readonly parts: readonly FeedbackPart[];
      readonly puzzleId: number;
      readonly number: number;
      readonly total: number;
      readonly level: string;
      readonly correct: boolean;
      readonly headline: string;
      readonly solvedMatrixSvg: string;
      readonly solvedMatrixAlt: string;
      readonly options: readonly MarkedOption[];
      readonly next: { readonly label: 'Next puzzle' | 'See result' };
    }
  | {
      readonly state: 'result';
      readonly correct: number;
      readonly total: number;
      readonly time: string;
      readonly marks: readonly boolean[];
      readonly shareText: string;
      /** Shown without scripts; with them the browser writes `nextSetAt` in its own time (FR-009). */
      readonly nextSetLine: string;
      readonly nextSetAt: string;
    };

/** A form sent without a known cookie: no player, so nothing to show but why (FR-040). */
export const BLOCKED_PAGE: DailyPage = { state: 'blocked', notice: NOTICES.cookiesBlocked };

export interface PageRequest {
  /** The answered puzzle whose feedback the page asks for (`/?puzzle=n`), if any. */
  readonly requestedPosition: number | undefined;
  readonly siteOrigin: string;
  readonly now: Date;
}

export async function dailyPage(store: Store, play: Play, { requestedPosition, siteOrigin, now }: PageRequest): Promise<DailyPage> {
  const view = viewOf(play, requestedPosition);
  if (view.kind === 'result') {
    const result = resultOf(play);
    return {
      state: 'result', correct: result.correct, total: result.total, time: formatDuration(result.seconds), marks: result.marks,
      shareText: shareText({ ...result, day: play.set.day }, siteOrigin), nextSetLine: NEXT_SET_LINE, nextSetAt: nextZurichMidnight(now).toISOString(),
    };
  }
  const puzzleId = play.set.puzzles.find((puzzle) => puzzle.position === view.position)?.puzzleId ?? 0;
  const total = play.set.puzzles.length;
  if (view.kind === 'puzzle') {
    await serve(store, play, { puzzleId, at: now });
    const puzzle = await publicPuzzleOf(store, puzzleId);
    const shown = unansweredView(puzzle);
    return {
      state: 'puzzle',
      intro: { number: view.position, total, level: romanOf(puzzle.level), howItWorks: view.position === 1 ? HOW_IT_WORKS : undefined, hatching: shown.hatching },
      puzzle: shown.puzzle,
      submitLabel: SUBMIT_LABEL,
    };
  }
  if (view.kind === 'rating') {
    const shown = await publicPuzzleOf(store, puzzleId);
    return { state: 'rating', puzzleId, number: view.position, total, level: romanOf(shown.level), purpose: RATING_PURPOSE, scale: RATING_SCALE };
  }
  const puzzle = await store.storedPuzzle(puzzleId);
  const attempt = answerOf(play, view.position);
  if (puzzle === undefined || attempt === undefined) throw new Error(`Puzzle ${puzzleId} has no answer to show.`);
  const correct = attempt.correct === true;
  return {
    state: 'feedback', parts: play.set.kind === 'automatic' ? UNEXPLAINED_PARTS : FEEDBACK_PARTS, puzzleId, number: view.position, total, level: romanOf(puzzle.level), correct,
    headline: correct ? 'Correct' : missHeadline('Wrong', puzzle),
    ...solvedView(puzzle, attempt.option),
    next: { label: viewOf(play, undefined).kind === 'result' ? 'See result' : 'Next puzzle' },
  };
}
