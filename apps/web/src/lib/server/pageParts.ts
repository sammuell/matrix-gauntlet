/** What the pages of a puzzle share, daily or run: options, their marking after the answer, levels and texts. */

import type { OptionSvg, Store, StoredPuzzle } from './store/store.ts';

/** The skill's fixed sentence for a puzzle with a hidden field (constitution V). */
export const HATCHING_SENTENCE = 'The hatched field is hidden: it belongs to the matrix and follows the same rules, but its content is not shown. You only need to find the field with the "?".';
/** The run in one line, as the start page says it. */
export const RUN_ABOUT = 'Ten levels, three lives, and a time limit for each puzzle.';
/** What the run page says above its start button; it names no rule, so it is no hint. */
export const RUN_INTRO = 'Find the missing field in each picture puzzle. Solve one and you go up a level; miss one, or run out of time, and you lose a life. Can you beat all ten levels with three lives?';
export const RUN_HOW_TO_SOLVE = 'Each puzzle follows hidden rules, usually along the rows or down the columns. Work out the rules from the complete ones. A field can combine several parts, each with its own rule, so follow one part at a time. Then pick the option that fits them all.';
/** A tapped option does not count at the timeout, hence "and submit". */
export const RUN_GUESSING_TIP = "Rule out the options that break a rule you've found, then guess among the rest and submit. A wrong guess costs one life, the same as running out of time. That's what your lives are for.";
const MATRIX_ALT = 'Puzzle matrix, one field missing';
const SOLVED_MATRIX_ALT = 'Solved puzzle matrix';
/** The button that sends the selected option; a tap on an option only selects it (FR-002, FR-005). */
export const SUBMIT_LABEL = 'Submit';
export const NOTICES = {
  cookiesBlocked: "Your progress can't be saved because cookies are blocked. Allow cookies for this site to play.",
  commentRefused: "Your comment couldn't be saved.",
  notOpen: 'This puzzle is no longer open. Reload the page to go on.',
  refused: "That answer didn't count. Here's where you are.",
} as const;

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** How one puzzle went, as a result lists it. */
export type Mark = 'correct' | 'wrong' | 'timeUp';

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

function shownOption({ letter, svg }: OptionSvg, index: number): ShownOption {
  return { index, letter, name: `Option ${letter}`, svg };
}

/** A choice of null marks only the solution: the player gave no answer. */
function markedOption(option: ShownOption, { solution, choice }: { readonly solution: number; readonly choice: number | null }): MarkedOption {
  if (option.index === choice) return { ...option, marking: choice === solution ? 'correct' : 'wrong', label: 'Your answer' };
  if (option.index === solution) return { ...option, marking: 'correct', label: 'Solution' };
  return { ...option, marking: 'other', label: null };
}

export async function publicPuzzleOf(store: Store, puzzleId: number) {
  const puzzle = await store.publicPuzzle(puzzleId);
  if (puzzle === undefined) throw new Error(`Puzzle ${puzzleId} is missing.`);
  return puzzle;
}

/** What a page draws of a puzzle still to answer: only public data. */
export function unansweredView({ id, matrixSvg, optionSvgs, hasHiddenField }: Awaited<ReturnType<typeof publicPuzzleOf>>) {
  return {
    hatching: hasHiddenField ? HATCHING_SENTENCE : undefined,
    puzzle: { id, matrixSvg, matrixAlt: MATRIX_ALT, options: optionSvgs.map(shownOption) },
  };
}

export function missHeadline(lead: 'Wrong' | 'Time is up', { optionSvgs, answer }: StoredPuzzle): string {
  return `${lead}. The solution is ${optionSvgs[answer]?.letter ?? ''}.`;
}

/** What the feedback draws of an answered puzzle: the solved matrix and the marked options. */
export function solvedView({ solvedMatrixSvg, optionSvgs, answer }: StoredPuzzle, choice: number | null) {
  return {
    solvedMatrixSvg,
    solvedMatrixAlt: SOLVED_MATRIX_ALT,
    options: optionSvgs.map((option, index) => markedOption(shownOption(option, index), { solution: answer, choice })),
  };
}

export function romanOf(level: number): string {
  return ROMAN[level - 1] ?? String(level);
}
