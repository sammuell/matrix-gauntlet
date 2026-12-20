/**
 * The full generator: blueprint → field values → options → checks. On a failed check the cheapest stage that can
 * change the outcome is drawn again (options 20 times, values 10, blueprint 40), all within the time limit.
 */

import { createContext, type CheckContext } from '../checks/context.ts';
import { SearchTooLargeError } from '../solve.ts';
import { runChecksIn } from '../checks/index.ts';
import type { Finding } from '../checks/types.ts';
import type { Level } from '../level.ts';
import type { History, Puzzle } from '../model.ts';
import { drawBlueprint, type Avoid, type Blueprint, type Pins } from './blueprint.ts';
import { drawFeatures, drawOptions, withSolutionOnly, withTurnedShapes } from './draft.ts';
import { randomFrom, type Random } from './random.ts';
import { drawScene } from './scene.ts';
import type { Scene } from '../scene.ts';

const OPTION_ATTEMPTS = 20;
const VALUE_ATTEMPTS = 10;
const BLUEPRINT_ATTEMPTS = 40;
/** The same check failing this often on one draft of the matrix means other options will not help either. */
const SAME_FAILURE_LIMIT = 5;
/** Checks that read the matrix and the blueprint only: other options cannot change their outcome. */
const OPTION_INDEPENDENT = ['intendedRule', 'realWork', 'hiddenFields', 'questionPosition', 'history', 'everyCase'];
/** Values drawn again after an option-independent failure before the blueprint itself is drawn again. */
const VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE = 3;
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
  /** The picture the legibility check passed. */
  readonly scene: Scene;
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

/** The solver gives up on a layer with too many values on a line with two unknown fields; that draft cannot be verified. */
function tryDrawOptions(random: Random, draft: CheckContext, failures: Map<string, number>): ReturnType<typeof drawOptions> {
  try {
    return drawOptions(random, draft);
  } catch (error) {
    if (!(error instanceof SearchTooLargeError)) throw error;
    failures.set('search', (failures.get('search') ?? 0) + 1);
    return undefined;
  }
}

export function generate(request: GenerateRequest): Generated {
  const { level, seed, pins, avoid, history = null } = request;
  const random = randomFrom(seed);
  // Its own stream, so drawing a scene leaves the draws of values and options as they were.
  const sceneRandom = randomFrom(seed + 1);
  const deadline = Date.now() + (request.timeLimitMs ?? TIME_LIMIT_MS);
  const failures = new Map<string, number>();
  let last: Blueprint | null = null;
  const timeLeft = (): boolean => Date.now() < deadline;
  for (let b = 0; b < BLUEPRINT_ATTEMPTS && timeLeft(); b++) {
    const blueprint = drawBlueprint({ level, seed, ...(pins === undefined ? {} : { pins }), ...(avoid === undefined ? {} : { avoid }) }, random);
    last = blueprint;
    let independentFailures = 0;
    for (let v = 0; v < VALUE_ATTEMPTS && independentFailures < VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE && timeLeft(); v++) {
      const features = drawFeatures(random, blueprint);
      if (features === undefined) {
        failures.set('values', (failures.get('values') ?? 0) + 1);
        continue;
      }
      const draft = createContext(withSolutionOnly(blueprint, features, history), MARGIN);
      const repeats = new Map<string, number>();
      for (let o = 0; o < OPTION_ATTEMPTS && timeLeft(); o++) {
        const drawn = tryDrawOptions(random, draft, failures);
        if (drawn === undefined) {
          failures.set('options', (failures.get('options') ?? 0) + 1);
          break;
        }
        const options = draft.withOptions(drawn.options, drawn.answer);
        const puzzle: Puzzle = options.puzzle;
        const scene = drawScene(sceneRandom, blueprint, puzzle);
        const findings = runChecksIn(options.withScene(scene));
        const errors = blocking(findings);
        if (errors.length === 0) return { blueprint, puzzle: withTurnedShapes(puzzle, scene), scene, findings };
        for (const error of errors) failures.set(error.check, (failures.get(error.check) ?? 0) + 1);
        for (const name of new Set(errors.map((error) => error.check))) repeats.set(name, (repeats.get(name) ?? 0) + 1);
        if ([...repeats.values()].some((count) => count >= SAME_FAILURE_LIMIT)) break;
        if (errors.some((error) => OPTION_INDEPENDENT.includes(error.check))) {
          independentFailures++;
          break;
        }
      }
    }
  }
  throw new GenerateFailure(`No puzzle for level ${level} within ${request.timeLimitMs ?? TIME_LIMIT_MS} ms`, seed, last, failures);
}

