/** Drawing the next puzzle of a run from the puzzles of its level (specs/009-gauntlet-run/research.md 6). */

import type { RandomIndex } from '../daily/drawSet.ts';
import type { PoolPuzzle } from '../store/runStore.ts';

/** Earlier than any serving. */
const NEVER = 0;

export interface DrawRequest {
  readonly candidates: readonly PoolPuzzle[];
  readonly inRun: ReadonlySet<number>;
  /** Puzzles of today's and later daily sets: a run never spoils them. */
  readonly daily: ReadonlySet<number>;
  /** When each puzzle was last served to the player. */
  readonly seen: ReadonlyMap<number, Date>;
  /** The puzzle just missed, if the last answer was a miss. */
  readonly missed: Pick<PoolPuzzle, 'noveltyKind' | 'noveltyName'> | undefined;
}

/** Undefined when no candidate may be served. */
export function drawRunPuzzle({ candidates, inRun, daily, seen, missed }: DrawRequest, random: RandomIndex): number | undefined {
  const allowed = candidates.filter((candidate) => !inRun.has(candidate.id) && !daily.has(candidate.id));
  const otherNovelty = preferred(allowed, (candidate) => !hasNoveltyOf(candidate, missed));
  const lastServed = (candidate: PoolPuzzle) => seen.get(candidate.id)?.getTime() ?? NEVER;
  const longestAgo = Math.min(...otherNovelty.map(lastServed));
  const qualifying = otherNovelty.filter((candidate) => lastServed(candidate) === longestAgo);
  return qualifying[random(qualifying.length)]?.id;
}

/** Those that match, or all when none does: a preference, never a reason to have no puzzle. */
function preferred(candidates: readonly PoolPuzzle[], matches: (candidate: PoolPuzzle) => boolean): readonly PoolPuzzle[] {
  const matching = candidates.filter(matches);
  return matching.length > 0 ? matching : candidates;
}

function hasNoveltyOf(candidate: PoolPuzzle, missed: DrawRequest['missed']): boolean {
  return missed !== undefined && candidate.noveltyKind === missed.noveltyKind && candidate.noveltyName === missed.noveltyName;
}
