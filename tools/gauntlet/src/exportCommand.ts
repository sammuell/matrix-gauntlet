/** `gauntlet export`: a stock of verified puzzles per level as pool records, one JSON line each, for the website's pool. */

import { join } from 'node:path';
import { generate, type Generated, type GenerateRequest } from './generator/generate.ts';
import type { Io } from './io.ts';
import { isLevel, toRoman, type Level } from './level.ts';
import { exportPool, type LevelReport } from './pool/exportPool.ts';
import type { ExitCode } from './report.ts';

const USAGE = [
  'Usage: node gauntlet.mjs export --levels <N>|<from>-<to> --count <N> [--first-seed <S>] [--out <file>]',
  '  writes one pool record per verified puzzle as a JSON line; default file: pool/export-<version>.jsonl',
].join('\n');

const USAGE_ERROR: ExitCode = 1;
/** Every level reached its count. */
const COMPLETE: ExitCode = 0;
/** At least one level stopped short at the most failed seeds. */
const STOPPED_SHORT: ExitCode = 2;
/** Hex digits of the generator version in the default file name: enough to tell exports apart at a glance. */
const VERSION_DIGITS_IN_NAME = 12;
const MS_PER_SECOND = 1000;

interface ExportOptions {
  readonly levels: readonly Level[];
  readonly count: number;
  readonly firstSeed: number;
  readonly out: string | undefined;
}

const OPTION_NAMES = ['--levels', '--count', '--first-seed', '--out'] as const;
type OptionName = (typeof OPTION_NAMES)[number];

function isOptionName(name: string): name is OptionName {
  return (OPTION_NAMES as readonly string[]).includes(name);
}

function valuesOf(argv: readonly string[]): ReadonlyMap<OptionName, string> {
  const values = new Map<OptionName, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const [name, value] = [argv[index] ?? '', argv[index + 1]];
    if (!isOptionName(name) || value === undefined) throw new Error(`unknown or incomplete option ${name}`);
    values.set(name, value);
  }
  return values;
}

function wholeNumber(text: string | undefined, name: string, minimum: number): number {
  const value = Number(text);
  if (text === undefined || !/^\d+$/.test(text) || value < minimum) throw new Error(`${name} must be a whole number of at least ${minimum}`);
  return value;
}

function level(text: string): Level {
  const value = Number(text);
  if (!/^\d+$/.test(text) || !isLevel(value)) throw new Error(`not a level: ${text}`);
  return value;
}

/** "5" or "3-7", ascending. */
function levelsOf(text: string | undefined): readonly Level[] {
  if (text === undefined) throw new Error('--levels is required');
  const bounds = text.split('-');
  if (bounds.length > 2) throw new Error(`not a range of levels: ${text}`);
  const [from, to] = bounds.map(level);
  if (from === undefined) throw new Error(`not a range of levels: ${text}`);
  const last = to ?? from;
  if (from > last) throw new Error(`not a range of levels: ${text}`);
  return Array.from({ length: last - from + 1 }, (_, offset) => level(String(from + offset)));
}

function parse(argv: readonly string[]): ExportOptions {
  const values = valuesOf(argv);
  return {
    levels: levelsOf(values.get('--levels')),
    count: wholeNumber(values.get('--count'), '--count', 1),
    firstSeed: values.has('--first-seed') ? wholeNumber(values.get('--first-seed'), '--first-seed', 0) : 0,
    out: values.get('--out'),
  };
}

function reportLine(report: LevelReport): string {
  const { attempts, work, cutoff } = report.failures;
  const seconds = (report.milliseconds / MS_PER_SECOND).toFixed(1);
  const parts = [
    `level ${toRoman(report.level)}: ${report.records} records`,
    `${report.seedsTried} seeds`,
    `failures attempts ${attempts} work ${work} cutoff ${cutoff}`,
    `${seconds} s`,
  ];
  return [...parts, ...(report.complete ? [] : ['stopped short'])].join(', ');
}

/** The command with the generator passed in, so tests can make levels fail. */
export function runExport(argv: readonly string[], io: Io, generateWith: (request: GenerateRequest) => Generated): ExitCode {
  let options: ExportOptions;
  try {
    options = parse(argv);
  } catch (error) {
    io.print(`${error instanceof Error ? error.message : String(error)}\n\n${USAGE}`);
    return USAGE_ERROR;
  }
  const version = io.generatorVersion();
  const file = options.out ?? join(io.poolFolder, `export-${version.slice(0, VERSION_DIGITS_IN_NAME)}.jsonl`);
  const { records, reports } = exportPool({ ...options, version }, { generate: generateWith, now: io.now });
  io.writeFile(file, records.map((record) => `${JSON.stringify(record)}\n`).join(''));
  for (const report of reports) io.print(reportLine(report));
  io.print(`Wrote ${records.length} records to ${file}`);
  return reports.every((report) => report.complete) ? COMPLETE : STOPPED_SHORT;
}

export function exportCommand(argv: readonly string[], io: Io): ExitCode {
  return runExport(argv, io, generate);
}
