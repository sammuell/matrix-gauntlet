/**
 * `maintain import <file>`: an export file into the stock. Every line is checked before anything is stored, so a bad
 * line refuses the whole file (FR-004); a record already present is skipped, so importing again changes nothing.
 */

import { DEFINITION_FORMAT, POOL_RECORD_KEYS, SOLUTION_BLOCK_VERSION } from 'matrix-gauntlet-tools';
import type { OptionSvg, PuzzleRecord, Store } from '../store/store.ts';
import { refused, type Report } from './report.ts';

export async function importPool(store: Store, text: string, at: Date): Promise<Report> {
  const lines = text.split('\n').map((line) => line.trim());
  const records: PuzzleRecord[] = [];
  for (const [index, line] of lines.entries()) {
    if (line === '') continue;
    const read = recordOf(line);
    if (typeof read === 'string') return refused(`Refused the file: line ${index + 1}: ${read}. Nothing was imported.`);
    records.push(read);
  }
  const counts = new Map<number, { imported: number; skipped: number }>();
  for (const record of records) {
    const count = counts.get(record.level) ?? { imported: 0, skipped: 0 };
    if (await store.insertPuzzle(record, at)) count.imported += 1;
    else count.skipped += 1;
    counts.set(record.level, count);
  }
  return {
    ok: true,
    lines: [...counts.entries()].sort(([a], [b]) => a - b).map(([level, { imported, skipped }]) => `level ${level}: ${imported} imported, ${skipped} skipped`),
  };
}

/** The record of one line, or why it is refused. */
function recordOf(line: string): PuzzleRecord | string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    return 'not JSON';
  }
  if (typeof parsed !== 'object' || parsed === null) return 'not a pool record';
  const record = parsed as Record<string, unknown>;
  const missing = POOL_RECORD_KEYS.find((key) => !(key in record));
  if (missing !== undefined) return `missing ${missing}`;
  if (record['format'] !== DEFINITION_FORMAT) return `unknown format ${String(record['format'])}`;
  const version = (record['solution'] as { version?: unknown } | null)?.version;
  if (version !== SOLUTION_BLOCK_VERSION) return `unknown solution block version ${String(version)}`;
  const optionSvgs = record['optionSvgs'] as readonly OptionSvg[];
  const answer = record['answer'];
  if (!Number.isInteger(answer) || (answer as number) < 0 || (answer as number) >= optionSvgs.length) return `answer ${String(answer)} is not one of the ${optionSvgs.length} options`;
  const novelty = record['novelty'] as { kind: string; name: string } | null;
  return {
    level: record['level'] as number,
    seed: record['seed'] as number,
    generatorVersion: record['generatorVersion'] as string,
    format: DEFINITION_FORMAT,
    definition: JSON.stringify({ scene: record['scene'], question: record['question'] }),
    noveltyKind: novelty?.kind ?? null,
    noveltyName: novelty?.name ?? null,
    difficulty: record['difficulty'] as number,
    fieldClass: record['fieldClass'] as string,
    hasHiddenField: record['hasHiddenField'] as boolean,
    hasNoise: record['hasNoise'] as boolean,
    matrixSvg: record['matrixSvg'] as string,
    optionSvgs,
    answer: answer as number,
    blueprint: JSON.stringify(record['blueprint']),
    solution: JSON.stringify(record['solution']),
    solvedMatrixSvg: record['solvedMatrixSvg'] as string,
  };
}
