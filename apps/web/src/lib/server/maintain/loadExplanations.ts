/**
 * `maintain explanations <file>`: the reviewed texts into their scheduled sets (FR-009, FR-039). The whole file is
 * checked first; a set with all 4 texts becomes ready, and a text loaded before is replaced, also after its day.
 */

import type { DailySet, Store } from '../store/store.ts';
import type { ExplanationFile } from './explanationFile.ts';
import { refused, type Report } from './report.ts';

export async function loadExplanations(store: Store, file: ExplanationFile, now: Date): Promise<Report> {
  const sets: DailySet[] = [];
  for (const entry of file.sets) {
    const set = await store.dailySetOn(entry.day);
    const problem = set === undefined ? 'no set on that day' : mismatchOf(set, entry);
    if (problem !== undefined) return refused(`Refused the file: ${entry.day}: ${problem}. Nothing was loaded.`);
    sets.push(set as DailySet);
  }
  const lines: string[] = [];
  for (const [index, set] of sets.entries()) {
    const entry = file.sets[index];
    if (entry === undefined) continue;
    for (const { position, explanation } of entry.puzzles) {
      if (explanation.trim() !== '') await store.setExplanation(set.id, position, explanation.trim());
    }
    lines.push(`${set.day}: ${await settle(store, set, now)}`);
  }
  return { ok: true, lines };
}

/** Why the file's entry does not fit the stored set, if it does not. */
function mismatchOf(set: DailySet, entry: ExplanationFile['sets'][number]): string | undefined {
  if (set.kind === 'automatic') return 'automatic set, which has no explanations';
  for (const { position, puzzleId } of entry.puzzles) {
    const stored = set.puzzles.find((puzzle) => puzzle.position === position);
    if (stored === undefined) return `no position ${position}`;
    if (stored.puzzleId !== puzzleId) return `position ${position} holds puzzle ${stored.puzzleId}, not puzzle ${puzzleId}`;
  }
  return undefined;
}

/** Marks the set ready once all 4 texts are there, and says where it stands. */
async function settle(store: Store, before: DailySet, now: Date): Promise<string> {
  const after = await store.dailySetById(before.id);
  const missing = (after?.puzzles ?? []).filter((puzzle) => puzzle.explanation === null).map((puzzle) => puzzle.position);
  if (missing.length > 0) return `missing positions ${missing.join(', ')}`;
  if (before.readyAt !== null) return 'corrected';
  await store.markReady(before.id, now);
  return 'ready';
}
