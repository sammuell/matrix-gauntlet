/**
 * The start page: the daily puzzles and the run, each with the player's state (contracts/pages-and-actions.md `/`).
 * It draws no daily set and serves nothing.
 */

import { zurichDay } from './clock.ts';
import { answerOf, isFinished, playSoFar, resultOf, type PlayerDay } from './daily/play.ts';
import type { AutomaticDrawing } from './daily/todaysSet.ts';
import { currentRun, isInProgress } from './run/runPlay.ts';
import { isRatingOpen } from './ratingStep.ts';
import { levelOf } from './run/runRules.ts';
import { livesShown, type LivesShown } from './run/runPage.ts';
import { RUN_ABOUT, romanOf } from './pageParts.ts';
import { formatDuration } from '../duration.ts';
import type { Store } from './store/store.ts';

export interface Card {
  readonly title: string;
  readonly about: string;
  readonly href: string;
  readonly state: string;
  /** Of a run in progress. */
  readonly lives?: LivesShown;
}

const DAILY = { title: 'Daily puzzles', about: 'Four puzzles a day, the same for everyone.', href: '/daily' };
const RUN = { title: 'Gauntlet run', about: RUN_ABOUT, href: '/run' };
const NEW = 'New';

export async function startPage(store: Store, playerId: number | undefined, drawing: AutomaticDrawing): Promise<{ readonly cards: readonly Card[] }> {
  if (playerId === undefined) return { cards: [{ ...DAILY, state: NEW }, { ...RUN, state: NEW }] };
  const daily = await dailyState(store, { playerId, today: zurichDay(drawing.now) });
  return { cards: [{ ...DAILY, state: daily }, { ...RUN, ...(await runState(store, playerId, drawing)) }] };
}

async function dailyState(store: Store, day: PlayerDay): Promise<string> {
  const play = await playSoFar(store, day);
  if (play === undefined || play.attempts.length === 0) return NEW;
  if (isFinished(play)) {
    const { correct, total, seconds } = resultOf(play);
    return `${correct}/${total} in ${formatDuration(seconds)}`;
  }
  const answered = play.set.puzzles.filter((puzzle) => answerOf(play, puzzle.position) !== undefined).length;
  return `${answered}/${play.set.puzzles.length} done`;
}

/**
 * An answer whose rating step is open counts as not given: level and lives, or a run shown as over, would tell
 * whether it was correct.
 */
async function runState(store: Store, playerId: number, drawing: AutomaticDrawing): Promise<Pick<Card, 'state' | 'lives'>> {
  const { run, attempts } = await currentRun(store, playerId, drawing);
  const unrated = isRatingOpen(attempts.at(-1));
  if (run === undefined || run.outcome === 'expired' || !(isInProgress(run) || unrated)) return { state: NEW };
  const told = unrated ? attempts.slice(0, -1) : attempts;
  return { state: `Level ${romanOf(levelOf(told))}`, lives: livesShown(told) };
}
