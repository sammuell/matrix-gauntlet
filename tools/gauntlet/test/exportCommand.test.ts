import { join } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runExport } from '../src/exportCommand.ts';
import { generate, GenerateFailure, type Generated, type GenerateRequest } from '../src/generator/generate.ts';
import { POOL_RECORD_KEYS } from '../src/pool/poolRecord.ts';
import { FAKE_VERSION, fakeIo } from './io.ts';

const SAMPLE = generate({ level: 1, seed: 7 });

function relabeled(request: GenerateRequest): Generated {
  return { ...SAMPLE, blueprint: { ...SAMPLE.blueprint, level: request.level, seed: request.seed } };
}

function alwaysFailing(): Generated {
  const failed = Object.create(GenerateFailure.prototype) as GenerateFailure;
  throw Object.assign(failed, { endedBy: 'work', seed: 0, workUsed: 0, blueprint: null });
}

const DEFAULT_FILE = join('pool', `export-${FAKE_VERSION.slice(0, 12)}.jsonl`);

describe('export command', () => {
  for (const argv of [[], ['--count', '2'], ['--levels', '1-10'], ['--levels', '0', '--count', '1'], ['--levels', '5-3', '--count', '1'], ['--levels', '1', '--count', '0'], ['--levels', '1', '--count', 'x'], ['--levels', '1', '--count', '1', '--first-seed', '-1'], ['--levels', '1', '--count', '1', '--colour']]) {
    it(`refuses ${JSON.stringify(argv)} with the usage and exit 1`, () => {
      const io = fakeIo({});
      assert.equal(runExport(argv, io, relabeled), 1);
      assert.match(io.output, /Usage: node gauntlet\.mjs export/);
      assert.equal(io.written.size, 0);
    });
  }

  it('reads one level or a range of levels', () => {
    const one = fakeIo({});
    assert.equal(runExport(['--levels', '5', '--count', '1'], one, relabeled), 0);
    const range = fakeIo({});
    assert.equal(runExport(['--levels', '1-10', '--count', '1'], range, relabeled), 0);
    const levels = (io: typeof one) => (io.written.get(DEFAULT_FILE) ?? '').trim().split('\n').map((line) => (JSON.parse(line) as { level: number }).level);
    assert.deepEqual(levels(one), [5]);
    assert.deepEqual(levels(range), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('writes one JSON line per record, by default to the pool folder named after the version', () => {
    const io = fakeIo({});
    assert.equal(runExport(['--levels', '2', '--count', '3', '--first-seed', '40'], io, relabeled), 0);
    const lines = (io.written.get(DEFAULT_FILE) ?? '').split('\n');
    assert.equal(lines.pop(), '', 'the file ends with a newline');
    assert.equal(lines.length, 3);
    for (const [index, line] of lines.entries()) {
      const record = JSON.parse(line) as Record<string, unknown>;
      assert.deepEqual(Object.keys(record), [...POOL_RECORD_KEYS]);
      assert.equal(record['seed'], 40 + index);
    }
  });

  it('writes to the file --out names', () => {
    const io = fakeIo({});
    assert.equal(runExport(['--levels', '1', '--count', '1', '--out', 'stock.jsonl'], io, relabeled), 0);
    assert.deepEqual([...io.written.keys()], ['stock.jsonl']);
  });

  it('prints one report line per level', () => {
    const io = fakeIo({});
    runExport(['--levels', '4-5', '--count', '2'], io, relabeled);
    assert.match(io.output, /^level IV: 2 records, 2 seeds, failures attempts 0 work 0 cutoff 0, \d+\.\d s$/m);
    assert.match(io.output, /^level V: 2 records, 2 seeds, failures attempts 0 work 0 cutoff 0, \d+\.\d s$/m);
    assert.ok(io.output.includes(`Wrote 4 records to ${DEFAULT_FILE}`), io.output);
  });

  it('exits 2 and marks the level when it stopped short', () => {
    const io = fakeIo({});
    assert.equal(runExport(['--levels', '3', '--count', '1'], io, alwaysFailing), 2);
    assert.match(io.output, /^level III: 0 records, \d+ seeds, failures attempts 0 work \d+ cutoff 0, \d+\.\d s, stopped short$/m);
  });
});
