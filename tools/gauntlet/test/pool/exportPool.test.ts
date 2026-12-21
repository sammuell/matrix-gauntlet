import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generate, GenerateFailure, type Generated, type GenerateRequest } from '../../src/generator/generate.ts';
import type { Level } from '../../src/level.ts';
import { exportPool, MAX_FAILED_SEEDS, type ExportRequest } from '../../src/pool/exportPool.ts';
import { poolRecordOf } from '../../src/pool/poolRecord.ts';
import { FAKE_VERSION } from '../io.ts';

/** One real puzzle, reused by the fake generator: the loop is under test here, not the generator. */
const SAMPLE = generate({ level: 1, seed: 7 });

/** A failure with the given ending, as generate throws it. */
function failure(endedBy: GenerateFailure['endedBy'], seed: number): GenerateFailure {
  const failed = Object.create(GenerateFailure.prototype) as GenerateFailure;
  return Object.assign(failed, { endedBy, seed, workUsed: 0, blueprint: null });
}

/** A generator that fails on the listed seeds and otherwise returns the sample, relabeled with level and seed. */
function fakeGenerate(failing: ReadonlyMap<number, GenerateFailure['endedBy']> = new Map()) {
  const requests: GenerateRequest[] = [];
  const generateFake = (request: GenerateRequest): Generated => {
    requests.push(request);
    const endedBy = failing.get(request.seed);
    if (endedBy !== undefined) throw failure(endedBy, request.seed);
    return { ...SAMPLE, blueprint: { ...SAMPLE.blueprint, level: request.level, seed: request.seed } };
  };
  return { generate: generateFake, requests };
}

function clockStepping(stepMs: number): () => number {
  let time = 0;
  return () => (time += stepMs);
}

const request = (levels: readonly Level[], count: number, firstSeed = 0): ExportRequest => ({ levels, count, firstSeed, version: FAKE_VERSION });

describe('export pool', () => {
  it('generates seed by seed from the first seed, with a fresh state, until the count is reached', () => {
    const fake = fakeGenerate();
    const result = exportPool(request([3], 3, 10), { generate: fake.generate, now: clockStepping(1) });
    assert.deepEqual(fake.requests, [{ level: 3, seed: 10 }, { level: 3, seed: 11 }, { level: 3, seed: 12 }]);
    assert.deepEqual(result.records.map(({ level, seed }) => [level, seed]), [[3, 10], [3, 11], [3, 12]]);
  });

  it('counts a failed seed by its ending and moves on to the next seed', () => {
    const fake = fakeGenerate(new Map([[1, 'work'], [2, 'attempts']]));
    const result = exportPool(request([4], 2), { generate: fake.generate, now: clockStepping(1) });
    assert.deepEqual(result.records.map(({ seed }) => seed), [0, 3]);
    const [report] = result.reports;
    assert.deepEqual(report?.failures, { attempts: 1, work: 1, cutoff: 0 });
    assert.equal(report?.seedsTried, 4);
    assert.equal(report?.complete, true);
  });

  it('stops a level short after the most failed seeds and goes on with the next level', () => {
    const failing = new Map(Array.from({ length: MAX_FAILED_SEEDS + 5 }, (_, seed) => [seed, 'cutoff' as const]));
    const fake = fakeGenerate(failing);
    const result = exportPool(request([1, 2], 1, 0), {
      generate: (generateRequest) => (generateRequest.level === 1 ? fake.generate(generateRequest) : fakeGenerate().generate(generateRequest)),
      now: clockStepping(1),
    });
    const [first, second] = result.reports;
    assert.equal(first?.complete, false);
    assert.equal(first?.records, 0);
    assert.equal(first?.failures.cutoff, MAX_FAILED_SEEDS);
    assert.equal(second?.complete, true);
    assert.deepEqual(result.records.map(({ level }) => level), [2]);
  });

  it('writes records in level order, then seed order', () => {
    const result = exportPool(request([2, 1], 2), { generate: fakeGenerate().generate, now: clockStepping(1) });
    assert.deepEqual(result.records.map(({ level, seed }) => [level, seed]), [[1, 0], [1, 1], [2, 0], [2, 1]]);
  });

  it('reports per level the records, seeds, failures and time taken', () => {
    const result = exportPool(request([6], 2), { generate: fakeGenerate(new Map([[0, 'work']])).generate, now: clockStepping(250) });
    assert.deepEqual(result.reports, [{ level: 6, records: 2, seedsTried: 3, failures: { attempts: 0, work: 1, cutoff: 0 }, complete: true, milliseconds: 250 }]);
  });

  it('lets other errors through: they are bugs, not failed seeds', () => {
    const broken = (): Generated => {
      throw new TypeError('bug');
    };
    assert.throws(() => exportPool(request([1], 1), { generate: broken, now: clockStepping(1) }), TypeError);
  });

  it('gives the same records for the same request, and each record is the puzzle its level and seed give', () => {
    const real = { generate, now: clockStepping(1) };
    const first = exportPool(request([1, 5, 10], 2), real);
    const second = exportPool(request([1, 5, 10], 2), real);
    assert.deepEqual(JSON.stringify(first.records), JSON.stringify(second.records));
    for (const record of first.records) {
      assert.deepEqual(record, poolRecordOf(generate({ level: record.level, seed: record.seed }), FAKE_VERSION));
    }
  });
});
