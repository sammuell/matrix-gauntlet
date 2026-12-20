// Calibrates WORK_WEIGHTS and WORK_BUDGET in src/workMeter.ts on this machine. Runs every gate seed without a work
// budget and prints milliseconds and the assignments of each kind per seed. Then it fits the time of each kind of
// assignment by least squares with no intercept, gives a line assignment the weight 1 and a matrix assignment its
// time in line assignments, and prints the budget: the work of the cheapest seed that took longer than the target,
// rounded down. Below it, every gate seed that succeeds finished within the target. The rate of work per ms varies
// between seeds, so a median rate would let slow seeds through. When every seed finishes within the target, the budget
// is the work the slowest seed would reach at the target, at its own rate: a run that slow ends there. Run it alone
// on a quiet machine: other load slows the clock, never the work.
import { generate, GenerateFailure } from '../src/generator/generate.ts';
import { levelFrom, MAX_LEVEL, MIN_LEVEL } from '../src/level.ts';
import type { WorkKind } from '../src/workMeter.ts';
import { GATE_SEEDS } from '../test/gateSeeds.ts';

/** Half the cutoff: a machine twice as slow still finishes before it. */
const TARGET_MS = 5000;
const ROUNDING = 1_000_000;

interface Measurement {
  readonly ms: number;
  readonly assignments: Readonly<Record<WorkKind, number>>;
}

function measure(level: ReturnType<typeof levelFrom>, seed: number): Measurement {
  const start = performance.now();
  const unlimited = { level, seed, workBudget: Number.POSITIVE_INFINITY, timeLimitMs: Number.POSITIVE_INFINITY };
  try {
    const { assignments } = generate(unlimited);
    return { ms: performance.now() - start, assignments };
  } catch (error) {
    if (!(error instanceof GenerateFailure)) throw error;
    return { ms: performance.now() - start, assignments: error.assignments };
  }
}

/** Milliseconds per line and per matrix assignment that best explain the times: the normal equations of two unknowns. */
function fitTimes(measurements: readonly Measurement[]): Readonly<Record<WorkKind, number>> {
  let [lineLine, lineMatrix, matrixMatrix, lineMs, matrixMs] = [0, 0, 0, 0, 0];
  for (const { ms, assignments } of measurements) {
    const { line, matrix } = assignments;
    lineLine += line * line;
    lineMatrix += line * matrix;
    matrixMatrix += matrix * matrix;
    lineMs += line * ms;
    matrixMs += matrix * ms;
  }
  const determinant = lineLine * matrixMatrix - lineMatrix * lineMatrix;
  return {
    line: (lineMs * matrixMatrix - matrixMs * lineMatrix) / determinant,
    matrix: (matrixMs * lineLine - lineMs * lineMatrix) / determinant,
  };
}

const measurements: Measurement[] = [];
for (let number = MIN_LEVEL; number <= MAX_LEVEL; number++) {
  const level = levelFrom(number);
  for (let seed = 1; seed <= GATE_SEEDS[level]; seed++) {
    const measured = measure(level, seed);
    measurements.push(measured);
    console.log(`${level}\t${seed}\t${Math.round(measured.ms)} ms\t${measured.assignments.line} line\t${measured.assignments.matrix} matrix`);
  }
}
const times = fitTimes(measurements);
const weights = { line: 1, matrix: Math.round(times.matrix / times.line) };
const workOf = ({ assignments }: Measurement): number => assignments.line * weights.line + assignments.matrix * weights.matrix;
const cheapestTooSlow = Math.min(...measurements.filter(({ ms }) => ms > TARGET_MS).map(workOf));
const slowest = measurements.reduce((found, measured) => (measured.ms > found.ms ? measured : found));
const limit = Number.isFinite(cheapestTooSlow) ? cheapestTooSlow - 1 : (workOf(slowest) * TARGET_MS) / slowest.ms;
const budget = Math.floor(limit / ROUNDING) * ROUNDING;
console.log(`ns per assignment: line ${(times.line * 1e6).toFixed(1)}, matrix ${(times.matrix * 1e6).toFixed(1)}; weights ${JSON.stringify(weights)}`);
console.log(`slowest seed ${Math.round(slowest.ms)} ms with ${workOf(slowest)} work; most work ${Math.max(...measurements.map(workOf))}`);
console.log(`cheapest seed over ${TARGET_MS} ms: ${cheapestTooSlow} work; budget ${budget}`);
