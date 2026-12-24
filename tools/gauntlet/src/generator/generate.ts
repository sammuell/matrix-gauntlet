/**
 * The full generator: blueprint → field values → options → checks. On a failed check the cheapest stage that can
 * change the outcome is drawn again (options 20 times, values 10, blueprint 40). Attempts and the work budget end a
 * run the same way on every machine; the time limit is only a cutoff for a machine far slower than expected.
 */

import { createContext, type CheckContext } from '../checks/context.ts';
import { SearchTooLargeError } from '../solve.ts';
import { firstBlockingFindings, isBlocking, runChecksIn, runMatrixChecks } from '../checks/index.ts';
import type { CheckName, Finding } from '../checks/types.ts';
import type { Level } from '../level.ts';
import type { History, Puzzle } from '../model.ts';
import { drawBlueprint, type Avoid, type Blueprint, type Pins } from './blueprint.ts';
import { drawFeatures, drawOptions, withSolutionOnly, withTurnedShapes } from './draft.ts';
import { randomFrom, sceneSeedOf, type Random } from './random.ts';
import { drawSolvedScene, type LayerFigure, type SolvedFields } from './scene.ts';
import type { Scene } from '../scene.ts';
import { definedOnly } from '../optional.ts';
import { CutoffReached, meterFor, WORK_BUDGET, WorkBudgetExceeded, type WorkKind, type WorkMeter } from '../workMeter.ts';

/** Option draws are the cheapest stage: they reuse what was solved from the matrix. SAME_FAILURE_LIMIT ends a draft whose options keep failing one check well before this. */
const OPTION_ATTEMPTS = 20;
/** Per blueprint. Failures of checks that depend on the matrix move on after VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE, so this binds only when values keep failing to be found. */
const VALUE_ATTEMPTS = 10;
/** A ceiling about three times the 13 blueprints the hardest gate seed within the work budget needs (level X seed 11, 2026-12-20); the work budget ends harder seeds first. */
const BLUEPRINT_ATTEMPTS = 40;
/** Blueprints drawn with the seed's novelty before any may follow: some seeds of a changing step never verify. */
const SEED_NOVELTY_BLUEPRINTS = 20;
/** The same check failing this often on one draft of the matrix means other options will not help either. */
const SAME_FAILURE_LIMIT = 5;
/** Values drawn again after a failure of a check that depends on the matrix before the blueprint itself is drawn again. */
const VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE = 3;
/** The cutoff: the longest a player may wait. */
const TIME_LIMIT_MS = 10_000;
/** How much longer an alternative rule may be than the intended one and still count. */
const MARGIN = 1;

export interface GenerateRequest {
  readonly level: Level;
  readonly seed: number;
  readonly pins?: Pins;
  readonly avoid?: Avoid;
  readonly history?: History | null;
  readonly timeLimitMs?: number;
  readonly workBudget?: number;
}

export interface Generated {
  readonly blueprint: Blueprint;
  readonly puzzle: Puzzle;
  /** The picture the legibility check passed. */
  readonly scene: Scene;
  /** Every field as it is, the "?" and the hidden field included; only the solved matrix shows it, after the answer. */
  readonly solvedFields: SolvedFields;
  /** What each layer is drawn on, in the order of the blueprint's layers. */
  readonly figures: readonly LayerFigure[];
  /** Warnings and info of the checks; errors never get this far. */
  readonly findings: readonly Finding[];
  readonly workUsed: number;
  /** The assignments of each kind behind `workUsed`, unweighted: what scripts/workRate.ts fits the weights to. */
  readonly assignments: Readonly<Record<WorkKind, number>>;
}

/** The stages that can fail without a check: no values, no options, or a search too large to verify. */
export const STAGES = ['values', 'options', 'search'] as const;
export type Stage = (typeof STAGES)[number];

/** What ends a run without a puzzle: every loop ran out, the work budget was used up, or the cutoff was reached. */
export const ENDINGS = ['attempts', 'work', 'cutoff'] as const;
export type EndedBy = (typeof ENDINGS)[number];

/** How a failed run ended, for the report and for a replay. */
interface Run {
  readonly endedBy: EndedBy;
  readonly workUsed: number;
  readonly assignments: Readonly<Record<WorkKind, number>>;
  readonly seed: number;
  readonly blueprint: Blueprint | null;
}

/** How often each stage and each check failed, for diagnosis. */
interface Failures {
  readonly stages: Map<Stage, number>;
  readonly checks: Map<CheckName, number>;
}

/** No puzzle: carries what ended the run, what is needed to replay it, and what kept failing. */
export class GenerateFailure extends Error {
  readonly endedBy: EndedBy;
  readonly workUsed: number;
  readonly assignments: Readonly<Record<WorkKind, number>>;
  readonly seed: number;
  readonly blueprint: Blueprint | null;
  readonly stageFailures: ReadonlyMap<Stage, number>;
  readonly checkFailures: ReadonlyMap<CheckName, number>;
  /** The top of `failureCounts`, as the report has always read. */
  readonly mostFrequentFailure: Stage | CheckName | null;

  constructor(message: string, run: Run, failures: Failures) {
    super(message);
    this.name = 'GenerateFailure';
    this.endedBy = run.endedBy;
    this.workUsed = run.workUsed;
    this.assignments = run.assignments;
    this.seed = run.seed;
    this.blueprint = run.blueprint;
    this.stageFailures = failures.stages;
    this.checkFailures = failures.checks;
    this.mostFrequentFailure = mostFrequent(this.failureCounts());
  }

  /** Stages and checks together: a stage and a check of the same name add up. */
  failureCounts(): ReadonlyMap<Stage | CheckName, number> {
    const counts = new Map<Stage | CheckName, number>(this.stageFailures);
    for (const [check, times] of this.checkFailures) counts.set(check, (counts.get(check) ?? 0) + times);
    return counts;
  }
}

function mostFrequent(counts: ReadonlyMap<Stage | CheckName, number>): Stage | CheckName | null {
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function count<K>(tally: Map<K, number>, key: K): void {
  tally.set(key, (tally.get(key) ?? 0) + 1);
}

/** The solver gives up on a layer with too many values on a line with two unknown fields; that draft cannot be verified. */
function tryDrawOptions(random: Random, draft: CheckContext, stageFailures: Map<Stage, number>): ReturnType<typeof drawOptions> {
  try {
    return drawOptions(random, draft);
  } catch (error) {
    if (!(error instanceof SearchTooLargeError)) throw error;
    count(stageFailures, 'search');
    return undefined;
  }
}

/** In words, for the first line of the report. */
const ENDING_TEXT: Readonly<Record<EndedBy, string>> = {
  attempts: 'every attempt failed',
  work: 'work budget used up',
  cutoff: 'time limit reached',
};

/** What one run draws with, and what it has seen so far for the report. */
interface Drawing {
  readonly request: GenerateRequest;
  readonly random: Random;
  readonly sceneRandom: Random;
  readonly meter: WorkMeter;
  readonly failures: Failures;
  last: Blueprint | null;
}

export function generate(request: GenerateRequest): Generated {
  const { level, seed } = request;
  const drawing: Drawing = {
    request,
    random: randomFrom(seed),
    sceneRandom: randomFrom(sceneSeedOf(seed)),
    meter: meterFor({ budget: request.workBudget ?? WORK_BUDGET, timeLimitMs: request.timeLimitMs ?? TIME_LIMIT_MS }),
    failures: { stages: new Map(), checks: new Map() },
    last: null,
  };
  const ended = (endedBy: EndedBy): GenerateFailure =>
    new GenerateFailure(`No puzzle for level ${level}: ${ENDING_TEXT[endedBy]}`, { endedBy, workUsed: drawing.meter.used, assignments: { ...drawing.meter.assignments }, seed, blueprint: drawing.last }, drawing.failures);
  try {
    const generated = drawUntilVerified(drawing);
    if (generated === undefined) throw ended('attempts');
    return generated;
  } catch (error) {
    if (error instanceof WorkBudgetExceeded) throw ended('work');
    if (error instanceof CutoffReached) throw ended('cutoff');
    throw error;
  }
}

/** The three attempt loops; undefined once every one has run out. */
function drawUntilVerified(drawing: Drawing): Generated | undefined {
  const { request, random, sceneRandom, meter, failures } = drawing;
  const { level, seed, pins, avoid, history = null } = request;
  for (let b = 0; b < BLUEPRINT_ATTEMPTS; b++) {
    const blueprint = drawBlueprint({ level, seed, ...(b < SEED_NOVELTY_BLUEPRINTS ? {} : { seedNoveltyAttempts: 0 }), ...definedOnly({ pins, avoid }) }, random);
    drawing.last = blueprint;
    let independentFailures = 0;
    for (let v = 0; v < VALUE_ATTEMPTS && independentFailures < VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE; v++) {
      const features = drawFeatures(random, blueprint);
      if (features === undefined) {
        count(failures.stages, 'values');
        continue;
      }
      const draft = createContext(withSolutionOnly(blueprint, features, history), MARGIN, meter);
      // Other options cannot fix the matrix: a draft that fails a check of the matrix draws new values at once.
      const matrixBlocker = runMatrixChecks(draft).find(isBlocking);
      if (matrixBlocker !== undefined) {
        count(failures.checks, matrixBlocker.check);
        independentFailures++;
        continue;
      }
      const repeats = new Map<CheckName, number>();
      for (let o = 0; o < OPTION_ATTEMPTS; o++) {
        const drawn = tryDrawOptions(random, draft, failures.stages);
        if (drawn === undefined) {
          count(failures.stages, 'options');
          break;
        }
        const options = draft.withOptions(drawn.options, drawn.answer);
        const puzzle: Puzzle = options.puzzle;
        const { scene, solvedFields, figures } = drawSolvedScene(sceneRandom, blueprint, puzzle);
        const drawnContext = options.withScene(scene);
        const blocker = firstBlockingFindings(drawnContext).find(isBlocking);
        if (blocker === undefined) {
          const findings = runChecksIn(drawnContext);
          return { blueprint, puzzle: withTurnedShapes(puzzle, scene), scene, solvedFields, figures, findings, workUsed: meter.used, assignments: { ...meter.assignments } };
        }
        count(failures.checks, blocker.check);
        count(repeats, blocker.check);
        if ([...repeats.values()].some((times) => times >= SAME_FAILURE_LIMIT)) break;
      }
    }
  }
  return undefined;
}
