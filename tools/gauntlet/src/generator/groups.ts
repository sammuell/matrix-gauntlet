/** Which rule types (groups) belong to which level, derived from the rule specs. */

import { MIN_LEVEL, type Level } from '../level.ts';
import { allRows } from '../rules/axes.ts';
import { ruleLevelsNamedAt } from './levels.ts';

/** The first level on which a group is allowed; rows that are no rule type of their own are left out. */
export function groupLevels(): ReadonlyMap<string, Level> {
  const found = new Map<string, Level>();
  for (const { contribution } of allRows()) {
    // By row, by column or over the matrix is allowed from the first level on, so it is no rule type of its own.
    const isPlainDirection = contribution.source === 'scope' && contribution.level === MIN_LEVEL;
    if (!contribution.toolkit || isPlainDirection) continue;
    const known = found.get(contribution.group);
    if (known === undefined || contribution.level < known) found.set(contribution.group, contribution.level);
  }
  return found;
}

/** The groups a level names as new (level III names I to III; level X names VII to X). */
export function newGroups(level: Level): readonly string[] {
  const named = ruleLevelsNamedAt(level);
  return [...groupLevels()].filter(([, first]) => named.includes(first)).map(([group]) => group);
}

/** The groups of the levels below this one: what the layers without the novelty draw from. */
export function earlierGroups(level: Level): readonly string[] {
  return [...groupLevels()].filter(([, first]) => first < level).map(([group]) => group);
}
