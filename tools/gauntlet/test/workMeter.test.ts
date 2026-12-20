import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CutoffReached, meterFor, UNLIMITED, WORK_WEIGHTS, WorkBudgetExceeded } from '../src/workMeter.ts';

const NEVER = Number.POSITIVE_INFINITY;

describe('work meter', () => {
  it('adds up the assignments charged, each weighted by its kind', () => {
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    meter.charge('line', 30);
    meter.charge('matrix', 2);
    meter.charge('line', 12);
    assert.equal(meter.used, 42 * WORK_WEIGHTS.line + 2 * WORK_WEIGHTS.matrix);
  });

  it('counts the assignments of each kind unweighted, for the calibration', () => {
    const meter = meterFor({ budget: NEVER, timeLimitMs: NEVER });
    meter.charge('line', 30);
    meter.charge('matrix', 2);
    meter.charge('matrix', 5);
    assert.deepEqual(meter.assignments, { line: 30, matrix: 7 });
  });

  it('allows work up to the budget and ends the run beyond it', () => {
    const meter = meterFor({ budget: 100 * WORK_WEIGHTS.line, timeLimitMs: NEVER });
    meter.charge('line', 100);
    assert.throws(() => meter.charge('line', 1), WorkBudgetExceeded);
  });

  it('ends the run once the time limit has passed since the meter was made', () => {
    let clock = 0;
    const meter = meterFor({ budget: NEVER, timeLimitMs: 10, now: () => clock });
    meter.charge('line', 1);
    clock = 10;
    assert.throws(() => meter.charge('line', 1), CutoffReached);
  });

  it('names the work budget, not the cutoff, when both are past: that ending is the same on every machine', () => {
    const meter = meterFor({ budget: 5 * WORK_WEIGHTS.line, timeLimitMs: 0 });
    assert.throws(() => meter.charge('line', 6), WorkBudgetExceeded);
  });

  it('ignores every charge when unlimited, so commands outside generate keep no state', () => {
    UNLIMITED.charge('matrix', Number.MAX_SAFE_INTEGER);
    assert.equal(UNLIMITED.used, 0);
    assert.deepEqual(UNLIMITED.assignments, { line: 0, matrix: 0 });
  });
});
