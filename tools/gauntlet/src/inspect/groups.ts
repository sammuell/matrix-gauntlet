/** Which rule types (groups) belong to which level, derived from the rule specs. */

import { toRoman, ruleLevelsNamedAt, type Level } from '../levels.ts';
import { allRows } from '../rules/axes.ts';

/** The first level on which a group is allowed; rows that are no rule type of their own are left out. */
function groupLevels(): ReadonlyMap<string, Level> {
  const found = new Map<string, Level>();
  for (const { contribution } of allRows()) {
    const isPlainDirection = contribution.source === 'scope' && contribution.level === 1;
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

/** The groups that appeared on levels before the ones this level names. */
export function earlierGroups(level: Level): readonly string[] {
  const before = Math.min(...ruleLevelsNamedAt(level));
  return [...groupLevels()].filter(([, first]) => first < before).map(([group]) => group);
}

export function levelLabel(level: Level): string {
  return `Level ${toRoman(level)}`;
}
