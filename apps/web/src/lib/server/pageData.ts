/**
 * What the daily page shows, decided here so the components only draw it (plan, Complexity Tracking). Before an
 * answer only public puzzle data goes in (FR-015, SC-003); the solved matrix, the solution and the explanation come
 * only with the feedback of an answered puzzle.
 */

import { nextZurichMidnight } from './clock.ts';
import { answerOf, resultOf, serve, viewOf, type Play } from './daily/play.ts';
import { RATING_RANGE } from './logging.ts';
import { formatDuration, shareText } from './daily/shareText.ts';
import type { OptionSvg, Store } from './store/store.ts';

export const HOW_IT_WORKS = 'Find the rule in each row and column, then pick the option that fits the "?". 4 puzzles a day.';
/** The skill's fixed sentence for a puzzle with a hidden field (constitution V). */
export const HATCHING_SENTENCE = 'The hatched field is hidden: it belongs to the matrix and follows the same rules, but its content is not shown. You only need to find the field with the "?".';
export const NEXT_SET_LINE = 'New puzzles at midnight, Swiss time.';
/** Why the rating step asks, the same for every puzzle; it says nothing about the puzzle or the answer (FR-015). */
export const RATING_PURPOSE = 'Your rating helps us better estimate the difficulty of each puzzle.';
/** The button that sends the selected option; a tap on an option only selects it (FR-002, FR-005). */
export const SUBMIT_LABEL = 'Submit';
export const NOTICES = {
  cookiesBlocked: "Your progress can't be saved because cookies are blocked. Allow cookies for this site to play.",
  refused: "That answer didn't count. Here's where you are.",
} as const;

const MATRIX_ALT = 'Puzzle matrix, one field missing';
const SOLVED_MATRIX_ALT = 'Solved puzzle matrix';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const RATING_SCALE = Array.from({ length: RATING_RANGE.max - RATING_RANGE.min + 1 }, (_, index) => RATING_RANGE.min + index);
/** The order of the feedback's parts (FR-013); the rating comes before them, on the rating step. */
const FEEDBACK_PARTS = ['headline', 'solvedMatrix', 'options', 'explanation', 'next'] as const;
export type FeedbackPart = (typeof FEEDBACK_PARTS)[number];
/** An automatic set has no explanations, so its feedback has no such part. */
const UNEXPLAINED_PARTS = FEEDBACK_PARTS.filter((part) => part !== 'explanation');

export interface ShownOption {
  readonly index: number;
  readonly letter: string;
  /** "Option A": the option's text name (FR-041). */
  readonly name: string;
  readonly svg: string;
}

export interface MarkedOption extends ShownOption {
  /** correct: green with ✓; wrong: red with ✗; other: shown lighter (research 16). */
  readonly marking: 'correct' | 'wrong' | 'other';
  readonly label: 'Solution' | 'Your answer' | null;
}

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
    const puzzle = await store.publicPuzzle(puzzleId);
    if (puzzle === undefined) throw new Error(`Puzzle ${puzzleId} of the daily set is missing.`);
    return {
      state: 'puzzle',
      intro: { number: view.position, total, level: romanOf(puzzle.level), howItWorks: view.position === 1 ? HOW_IT_WORKS : undefined, hatching: puzzle.hasHiddenField ? HATCHING_SENTENCE : undefined },
      puzzle: { id: puzzle.id, matrixSvg: puzzle.matrixSvg, matrixAlt: MATRIX_ALT, options: puzzle.optionSvgs.map(shownOption) },
      submitLabel: SUBMIT_LABEL,
    };
  }
  if (view.kind === 'rating') {
    const shown = await store.publicPuzzle(puzzleId);
    if (shown === undefined) throw new Error(`Puzzle ${puzzleId} of the daily set is missing.`);
    return { state: 'rating', puzzleId, number: view.position, total, level: romanOf(shown.level), purpose: RATING_PURPOSE, scale: RATING_SCALE };
  }
  const puzzle = await store.storedPuzzle(puzzleId);
  const attempt = answerOf(play, view.position);
  if (puzzle === undefined || attempt === undefined) throw new Error(`Puzzle ${puzzleId} has no answer to show.`);
  const solutionLetter = puzzle.optionSvgs[puzzle.answer]?.letter ?? '';
  const correct = attempt.correct === true;
  return {
    state: 'feedback', parts: play.set.kind === 'automatic' ? UNEXPLAINED_PARTS : FEEDBACK_PARTS, puzzleId, number: view.position, total, level: romanOf(puzzle.level), correct,
    headline: correct ? 'Correct' : `Wrong. The solution is ${solutionLetter}.`,
    solvedMatrixSvg: puzzle.solvedMatrixSvg, solvedMatrixAlt: SOLVED_MATRIX_ALT,
    options: puzzle.optionSvgs.map((option, index) => markedOption(shownOption(option, index), { solution: puzzle.answer, choice: attempt.option })),
    next: { label: viewOf(play, undefined).kind === 'result' ? 'See result' : 'Next puzzle' },
  };
}



function shownOption({ letter, svg }: OptionSvg, index: number): ShownOption {
  return { index, letter, name: `Option ${letter}`, svg };
}

function markedOption(option: ShownOption, { solution, choice }: { readonly solution: number; readonly choice: number | null }): MarkedOption {
  if (option.index === choice) return { ...option, marking: choice === solution ? 'correct' : 'wrong', label: 'Your answer' };
  if (option.index === solution) return { ...option, marking: 'correct', label: 'Solution' };
  return { ...option, marking: 'other', label: null };
}

function romanOf(level: number): string {
  return ROMAN[level - 1] ?? String(level);
}
