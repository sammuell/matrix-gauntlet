/**
 * `maintain schedule --from --days`: a scheduled set without explanations for each day that has none (FR-008). Each
 * set is stored before the next day is drawn, so a puzzle is never used twice while unused ones are left.
 */

import { addDays, type Day } from '../clock.ts';
import { dailyStocks, drawSet, type RandomIndex } from '../daily/drawSet.ts';
import type { DailySet, Store } from '../store/store.ts';
import type { ExplanationEntry, ExplanationFile } from './explanationFile.ts';
import type { Report } from './report.ts';

export interface ScheduleRequest {
  readonly from: Day;
  readonly days: number;
}

export interface Drawing {
  readonly random: RandomIndex;
  readonly now: Date;
}

export async function schedule(store: Store, { from, days }: ScheduleRequest, { random, now }: Drawing): Promise<{ report: Report; file: ExplanationFile }> {
  const lines: string[] = [];
  const sets: ExplanationFile['sets'][number][] = [];
  for (let offset = 0; offset < days; offset++) {
    const day = addDays(from, offset);
    if ((await store.dailySetOn(day)) !== undefined) {
      lines.push(`${day}: has a set already, left as it is`);
      continue;
    }
    const drawn = drawSet(await dailyStocks(store), random);
    const set = await store.insertDailySet({ day, kind: 'scheduled', puzzleIds: drawn.puzzleIds, createdAt: now });
    if (set === undefined) throw new Error(`${day} got a set while scheduling: run schedule again.`);
    lines.push(`${day}: scheduled puzzles ${drawn.puzzleIds.join(', ')}`);
    for (const level of drawn.fallbackLevels) lines.push(`  no unused puzzle of level ${level} left: drew one already used; export more`);
    sets.push({ day, puzzles: await entriesOf(store, set) });
  }
  return { report: { ok: true, lines }, file: { sets } };
}

async function entriesOf(store: Store, set: DailySet): Promise<readonly ExplanationEntry[]> {
  return Promise.all(set.puzzles.map(async ({ position, puzzleId }) => {
    const puzzle = await store.storedPuzzle(puzzleId);
    if (puzzle === undefined) throw new Error(`Puzzle ${puzzleId} of ${set.day} is missing.`);
    return {
      position, puzzleId, level: puzzle.level, matrixSvg: puzzle.matrixSvg, optionSvgs: puzzle.optionSvgs,
      solutionLetter: puzzle.optionSvgs[puzzle.answer]?.letter ?? '',
      solution: JSON.parse(puzzle.solution) as unknown, explanation: '',
    };
  }));
}
