/** `gauntlet generate`: one complete puzzle as JSON, drawn by the generator and checked by the verifier. */

import { DEFINITION_FORMAT } from './definition.ts';
import { leafJson } from './inspect/format.ts';
import { isLevel, type Level } from './level.ts';
import type { Io } from './io.ts';
import type { ExitCode } from './report.ts';
import { DrawError } from './generator/drawError.ts';
import { generate, GenerateFailure } from './generator/generate.ts';
import type { Avoid, Pins } from './generator/blueprint.ts';
import { levelOfPins, parsePins, type RawPins } from './generator/pins.ts';
import { solutionBlock } from './generator/solution.ts';
import { deserialize, historyOf, serialize, type LastPuzzle } from './generator/state.ts';
import { definedOnly } from './optional.ts';

const USAGE = [
  'Usage: node gauntlet.mjs generate --level N [--after wrong]',
  '  pins (for tests and replays; the skill passes none of them):',
  '    --layer "<rule id>@<carrier>" (repeatable; spiral:outer changes the outer end)  --question row,column  --hidden row,column|none',
  '    --fill-order dice|topLeftByRow|topLeftByColumn|… (placement of every count layer)  --line-style <style> (constant)',
  '    --regions topToBottom|leftToRight (separate layers)  --separation guideLines|faintDots (places shown)',
  '    --division horizontal|vertical|diagonal|antiDiagonal (side as sign)  --sector-pieces 2…8 (division of every sectors layer)',
  '    --sector-direction clockwise|counterclockwise (fill of every sectors layer)',
  '    --seed N  --state <file>',
].join('\n');

interface Options {
  readonly level: Level | undefined;
  readonly afterWrong: boolean;
  readonly seed: number | undefined;
  readonly state: string | undefined;
  readonly pins: RawPins;
}

class UsageError extends Error {}

/** The pins that take one value, by flag. */
const SINGLE_PINS: Readonly<Record<string, Exclude<keyof RawPins, 'layers'>>> = {
  '--question': 'question',
  '--hidden': 'hidden',
  '--fill-order': 'fillOrder',
  '--line-style': 'lineStyle',
  '--regions': 'regions',
  '--separation': 'separation',
  '--division': 'division',
  '--sector-pieces': 'sectorPieces',
  '--sector-direction': 'sectorDirection',
};

const VALUE_FLAGS = ['--level', '--after', '--seed', '--state', '--layer', ...Object.keys(SINGLE_PINS)];

function parse(argv: readonly string[]): Options {
  const values = new Map<string, string[]>();
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index] ?? '';
    const value = argv[index + 1];
    if (!VALUE_FLAGS.includes(flag)) throw new UsageError(`Unknown argument "${flag}"`);
    if (value === undefined) throw new UsageError(`${flag} needs a value`);
    values.set(flag, [...(values.get(flag) ?? []), value]);
  }
  const one = (flag: string): string | undefined => values.get(flag)?.[0];
  const level = one('--level') === undefined ? undefined : Number(one('--level'));
  if (level !== undefined && !isLevel(level)) throw new UsageError(`--level must be 1 to 10, got "${one('--level')}"`);
  const after = one('--after');
  if (after !== undefined && after !== 'wrong') throw new UsageError(`--after takes "wrong", got "${after}"`);
  const seed = one('--seed') === undefined ? undefined : Number(one('--seed'));
  if (seed !== undefined && !Number.isInteger(seed)) throw new UsageError(`--seed must be an integer, got "${one('--seed')}"`);
  const singles = Object.entries(SINGLE_PINS).flatMap(([flag, key]) => {
    const value = one(flag);
    return value === undefined ? [] : [[key, value] as const];
  });
  return {
    level,
    afterWrong: after === 'wrong',
    seed,
    state: one('--state'),
    pins: { layers: values.get('--layer') ?? [], ...Object.fromEntries(singles) },
  };
}

function readLast(io: Io, file: string): LastPuzzle | null {
  try {
    return deserialize(io.readFile(file));
  } catch {
    return null;
  }
}

function avoidAfter(last: LastPuzzle | null, afterWrong: boolean): Avoid {
  if (last === null) return {};
  return {
    question: last.puzzle.question,
    ...(afterWrong && last.novelty?.kind === 'rule' ? { types: new Set([last.novelty.name]) } : {}),
  };
}

export function generateCommand(argv: readonly string[], io: Io): ExitCode {
  let options: Options;
  let pins: Pins | undefined;
  try {
    options = parse(argv);
    const { layers, ...others } = options.pins;
    const wanted = layers.length > 0 || Object.values(others).some((pin) => pin !== undefined);
    pins = wanted ? parsePins(options.pins) : undefined;
  } catch (error) {
    io.print(`${error instanceof Error ? error.message : String(error)}\n\n${USAGE}`);
    return 1;
  }
  const level = options.level ?? (pins === undefined ? undefined : levelOfPins(pins));
  if (level === undefined) {
    io.print(`--level is required unless a --layer pin sets it\n\n${USAGE}`);
    return 1;
  }
  const file = options.state ?? io.stateFile;
  const last = readLast(io, file);
  const seed = options.seed ?? io.newSeed();
  const request = { level, seed, ...definedOnly({ pins }), history: last === null ? null : historyOf(last) };
  const notes: string[] = [];
  try {
    let generated;
    try {
      generated = generate({ ...request, avoid: avoidAfter(last, options.afterWrong) });
    } catch (error) {
      if (!(options.afterWrong && (error instanceof DrawError || error instanceof GenerateFailure))) throw error;
      notes.push('No puzzle left without the rule type just explained; the exclusion is dropped.');
      generated = generate({ ...request, avoid: avoidAfter(last, false) });
    }
    const { blueprint, puzzle, scene, findings } = generated;
    const solution = solutionBlock(generated);
    io.writeFile(file, serialize({ puzzle, novelty: blueprint.novelty }));
    const warnings = findings.filter((finding) => finding.severity === 'warning').map((finding) => `${finding.check}: ${finding.message}`);
    const printed = leafJson({ format: DEFINITION_FORMAT, seed, level, novelty: blueprint.novelty, question: puzzle.question, answer: puzzle.answer, scene, solution, warnings, notes });
    io.writeFile(io.puzzleFile, `${printed}\n`);
    io.print(printed);
    return 0;
  } catch (error) {
    if (error instanceof GenerateFailure) {
      io.print(failureReport(error));
      return 1;
    }
    if (error instanceof DrawError) {
      io.print(error.message);
      return 1;
    }
    throw error;
  }
}

/** What a failed run prints: enough to replay it and to see what kept failing. */
export function failureReport(failure: GenerateFailure): string {
  return [
    failure.message,
    `ended by: ${failure.endedBy} (${failure.workUsed} work)`,
    `seed ${failure.seed}`,
    `most frequent failure: ${failure.mostFrequentFailure ?? 'none'}`,
    `blueprint: ${JSON.stringify(failure.blueprint)}`,
  ].join('\n');
}
