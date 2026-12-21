/**
 * The export loop: per level, generate seed by seed with a fresh state until enough puzzles passed the verifier.
 * A seed without a puzzle is counted and skipped; too many failures on one level mean something is broken, not unlucky.
 */

import { ENDINGS, GenerateFailure, type EndedBy, type Generated, type GenerateRequest } from '../generator/generate.ts';
import type { Level } from '../level.ts';
import { poolRecordOf, type PoolRecord } from './poolRecord.ts';

/** Every level gives a puzzle for most seeds (the gate), so this many failures on one level end it as short. */
export const MAX_FAILED_SEEDS = 50;

export interface ExportRequest {
  readonly levels: readonly Level[];
  /** Verified puzzles wanted per level. */
  readonly count: number;
  readonly firstSeed: number;
  readonly version: string;
}

export interface ExportDependencies {
  readonly generate: (request: GenerateRequest) => Generated;
  /** Milliseconds, only for the report. */
  readonly now: () => number;
}

export interface LevelReport {
  readonly level: Level;
  readonly records: number;
  readonly seedsTried: number;
  readonly failures: Readonly<Record<EndedBy, number>>;
  /** False when the level stopped at MAX_FAILED_SEEDS before reaching the count. */
  readonly complete: boolean;
  readonly milliseconds: number;
}

export interface ExportResult {
  readonly records: readonly PoolRecord[];
  readonly reports: readonly LevelReport[];
}

function noFailures(): Record<EndedBy, number> {
  return Object.fromEntries(ENDINGS.map((ending) => [ending, 0])) as Record<EndedBy, number>;
}

function exportLevel(level: Level, request: ExportRequest, dependencies: ExportDependencies): ExportResult {
  const start = dependencies.now();
  const records: PoolRecord[] = [];
  const failures = noFailures();
  let failed = 0;
  let seed = request.firstSeed;
  while (records.length < request.count && failed < MAX_FAILED_SEEDS) {
    try {
      records.push(poolRecordOf(dependencies.generate({ level, seed }), request.version));
    } catch (error) {
      if (!(error instanceof GenerateFailure)) throw error;
      failures[error.endedBy]++;
      failed++;
    }
    seed++;
  }
  const report: LevelReport = {
    level,
    records: records.length,
    seedsTried: seed - request.firstSeed,
    failures,
    complete: records.length === request.count,
    milliseconds: dependencies.now() - start,
  };
  return { records, reports: [report] };
}

export function exportPool(request: ExportRequest, dependencies: ExportDependencies): ExportResult {
  const levels = [...new Set(request.levels)].sort((a, b) => a - b);
  const results = levels.map((level) => exportLevel(level, request, dependencies));
  return { records: results.flatMap(({ records }) => records), reports: results.flatMap(({ reports }) => reports) };
}
