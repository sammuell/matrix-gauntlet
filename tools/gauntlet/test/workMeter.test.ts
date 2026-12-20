import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CutoffReached, meterFor, UNLIMITED, WorkBudgetExceeded } from '../src/workMeter.ts';

const NEVER = Number.POSITIVE_INFINITY;

describe('work meter', () => {
  it('adds up the work charged', () => {
    const meter = meterFor({ budget: 100, timeLimitMs: NEVER });
    meter.charge(30);
    meter.charge(12);
    assert.equal(meter.used, 42);
  });

  it('allows work up to the budget and ends the run beyond it', () => {
    const meter = meterFor({ budget: 100, timeLimitMs: NEVER });
    meter.charge(100);
    assert.throws(() => meter.charge(1), WorkBudgetExceeded);
  });

  it('ends the run once the time limit has passed since the meter was made', () => {
    let clock = 0;
    const meter = meterFor({ budget: NEVER, timeLimitMs: 10, now: () => clock });
    meter.charge(1);
    clock = 10;
    assert.throws(() => meter.charge(1), CutoffReached);
  });

  it('names the work budget, not the cutoff, when both are past: that ending is the same on every machine', () => {
    const meter = meterFor({ budget: 5, timeLimitMs: 0 });
    assert.throws(() => meter.charge(6), WorkBudgetExceeded);
  });

  it('ignores every charge when unlimited, so commands outside generate keep no state', () => {
    UNLIMITED.charge(Number.MAX_SAFE_INTEGER);
    assert.equal(UNLIMITED.used, 0);
  });
});
