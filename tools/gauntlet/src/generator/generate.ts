/**
 * The full generator: blueprint → field values → options → checks. On a failed check the cheapest stage that can
 * change the outcome is drawn again (options 20 times, values 10, blueprint 10), all within the time limit.
 */

import { runChecks } from '../checks/index.ts';
import type { Finding } from '../checks/types.ts';
import type { Level } from '../levels.ts';
import type { History, Puzzle } from '../model.ts';
import { drawBlueprint, type Avoid, type Blueprint, type Pins } from './blueprint.ts';
import { drawFeatures, drawOptions, withSolutionOnly } from './draft.ts';
import { randomFrom } from './random.ts';

const OPTION_ATTEMPTS = 20;
const VALUE_ATTEMPTS = 10;
const BLUEPRINT_ATTEMPTS = 10;
/** The budget a player may wait. */
export const TIME_LIMIT_MS = 10_000;
/** How much longer an alternative rule may be than the intended one and still count. */
const MARGIN = 1;

export interface GenerateRequest {
  readonly level: Level;
  readonly seed: number;
  readonly pins?: Pins;
  readonly avoid?: Avoid;
  readonly history?: History | null;
  readonly timeLimitMs?: number;
}

export interface Generated {
  readonly blueprint: Blueprint;
  readonly puzzle: Puzzle;
  /** Warnings and info of the checks; errors never get this far. */
  readonly findings: readonly Finding[];
}

/** No puzzle within the limit: carries what is needed to replay and to see what kept failing. */
export class GenerateFailure extends Error {
  readonly seed: number;
  readonly blueprint: Blueprint | null;
  readonly mostFrequentCheck: string | null;
  /** How often each check (or stage) failed, for diagnosis. */
  readonly failures: ReadonlyMap<string, number>;

  constructor(message: string, seed: number, blueprint: Blueprint | null, failures: ReadonlyMap<string, number>) {
    super(message);
    this.name = 'GenerateFailure';
    this.seed = seed;
    this.blueprint = blueprint;
    this.failures = failures;
    this.mostFrequentCheck = mostFrequent(failures);
  }
}

function blocking(findings: readonly Finding[]): readonly Finding[] {
  return findings.filter((finding) => finding.severity === 'error' || finding.severity === 'unsupported');
}

function mostFrequent(tally: ReadonlyMap<string, number>): string | null {
  return [...tally].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export function generate(request: GenerateRequest): Generated {
  const { level, seed, pins, avoid, history = null } = request;
  const random = randomFrom(seed);
  const deadline = Date.now() + (request.timeLimitMs ?? TIME_LIMIT_MS);
  const failures = new Map<string, number>();
  let last: Blueprint | null = null;
  const timeLeft = (): boolean => Date.now() < deadline;
  for (let b = 0; b < BLUEPRINT_ATTEMPTS && timeLeft(); b++) {
    const blueprint = drawBlueprint({ level, seed, ...(pins === undefined ? {} : { pins }), ...(avoid === undefined ? {} : { avoid }) }, random);
    last = blueprint;
    for (let v = 0; v < VALUE_ATTEMPTS && timeLeft(); v++) {
      const features = drawFeatures(random, blueprint);
      if (features === undefined) {
        failures.set('values', (failures.get('values') ?? 0) + 1);
        continue;
      }
      const draft = withSolutionOnly(blueprint, features, history);
      for (let o = 0; o < OPTION_ATTEMPTS && timeLeft(); o++) {
        const drawn = drawOptions(random, draft);
        if (drawn === undefined) {
          failures.set('options', (failures.get('options') ?? 0) + 1);
          break;
        }
        const puzzle: Puzzle = { ...draft, options: drawn.options, answer: drawn.answer };
        const findings = runChecks(puzzle, MARGIN);
        const errors = blocking(findings);
        if (errors.length === 0) return { blueprint, puzzle, findings };
        for (const error of errors) failures.set(error.check, (failures.get(error.check) ?? 0) + 1);
      }
    }
  }
  throw new GenerateFailure(`No puzzle for level ${level} within ${request.timeLimitMs ?? TIME_LIMIT_MS} ms`, seed, last, failures);
}

