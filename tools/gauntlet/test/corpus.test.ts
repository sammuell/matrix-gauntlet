import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CHECKS, runChecks, runChecksIn } from '../src/checks/index.ts';
import { createContext } from '../src/checks/context.ts';
import { meterFor, WORK_BUDGET } from '../src/workMeter.ts';
import { loadPuzzle } from '../src/model.ts';
import { exitCodeOf } from '../src/report.ts';
import { build, nominal, ordinal, placeset, type RawPuzzle } from './helpers.ts';

const FIXTURES = join(import.meta.dirname, 'fixtures');
/** A generation runs the checks on many drafts; one heavy run of them must leave room for that many. */
const CHECK_RUNS_PER_BUDGET = 10;

function fixtures(folder: string): readonly string[] {
  return readdirSync(join(FIXTURES, folder)).filter((name) => name.endsWith('.json'));
}

function findingsOf(folder: string, name: string): ReturnType<typeof runChecks> {
  return runChecks(loadPuzzle(JSON.parse(readFileSync(join(FIXTURES, folder, name), 'utf8'))), 1);
}

describe('calibration corpus', () => {
  it('holds a valid puzzle for every level', () => {
    const levels = fixtures('valid').map((name) => loadPuzzle(JSON.parse(readFileSync(join(FIXTURES, 'valid', name), 'utf8'))).level);
    assert.deepEqual([...new Set(levels)].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  for (const name of fixtures('valid')) {
    it(`raises no error on ${name}`, () => {
      const errors = findingsOf('valid', name).filter((item) => item.severity !== 'info' && item.severity !== 'warning');
      assert.deepEqual(errors, []);
    });
  }

  for (const name of fixtures('invalid')) {
    it(`fails ${name}`, () => assert.equal(exitCodeOf(findingsOf('invalid', name)), 1));
  }

  it('reports the findings of every check, not only the first that blocks as the generator does', () => {
    for (const name of fixtures('invalid')) {
      const puzzle = loadPuzzle(JSON.parse(readFileSync(join(FIXTURES, 'invalid', name), 'utf8')));
      const alone = CHECKS.flatMap((check) => {
        try {
          return check.run(createContext(puzzle, 1)).map((found) => found.check);
        } catch {
          return [check.name];
        }
      });
      assert.deepEqual(new Set(runChecks(puzzle, 1).map((found) => found.check)), new Set(alone), name);
    }
  });

  for (const name of fixtures('unsupported')) {
    it(`hands ${name} over to be checked by hand`, () => assert.equal(exitCodeOf(findingsOf('unsupported', name)), 2));
  }


  it('rejects rotation noise on arrows next to a mirroring rule, whose turn it would hide', () => {
    const messages = findingsOf('invalid', 'rotation-noise-arrow-mirror.json').filter((item) => item.severity === 'error').map((item) => item.message);
    assert.deepEqual(messages, ['noise: rotation noise next to a turning or mirroring rule']);
  });

  it('finds the counting shortcut in the puzzle of 9 December 2026', () => {
    const messages = findingsOf('invalid', 'or-flip-count-shortcut.json').map((item) => item.message);
    assert.ok(messages.some((message) => /circles\.bottom: linear\(a=1,b=0,offset=1\)\/row \(difficulty 5\) alone leads to option E/.test(message)));
  });
});

describe('work of the checks', () => {
  it('checks three layers, nine places and a hidden field within a fraction of the work budget of a generation', () => {
    const raw: RawPuzzle = {
      level: 8,
      features: [
        placeset('dots', 'grid3x3', 'setOperation(op=xor)/row', [
          [[0, 4], [4, 8], [0, 8]],
          [[1, 2, 3], [3, 5], [1, 2, 5]],
          [[6, 7], [2, 7], [2, 6]],
        ]),
        nominal('fill', ['black', 'white', 'gray'], 'latin(orientation=rising)/matrix', [
          ['black', 'white', 'gray'],
          ['white', 'gray', 'black'],
          ['gray', 'black', 'white'],
        ]),
        ordinal('size', 1, 6, 'progression(across=1,down=1)/matrix', [
          [1, 2, 3],
          [2, 3, 4],
          [3, 4, 5],
        ]),
      ],
      hidden: [{ row: 0, column: 1 }],
      question: { row: 2, column: 2 },
      options: [0, 1].flatMap((dots) =>
        [0, 1].flatMap((fill) =>
          [0, 1].map((size) => ({ dots: dots === 0 ? [2, 6] : [6, 2, 0], fill: fill === 0 ? 'white' : 'gray', size: 5 + size })),
        ),
      ),
      answer: 0,
    };
    const meter = meterFor({ budget: Number.POSITIVE_INFINITY, timeLimitMs: Number.POSITIVE_INFINITY });
    runChecksIn(createContext(build(raw), 1, meter));
    assert.ok(meter.used < WORK_BUDGET / CHECK_RUNS_PER_BUDGET, `${meter.used} work`);
  });
});
