import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runChecks } from '../src/checks/index.ts';
import { loadPuzzle } from '../src/model.ts';
import { exitCodeOf } from '../src/report.ts';
import { build, nominal, ordinal, placeset, type RawPuzzle } from './helpers.ts';

const FIXTURES = join(import.meta.dirname, 'fixtures');
const MAX_SECONDS = 2;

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

describe('running time', () => {
  it(`checks three layers, nine places and a hidden field in under ${MAX_SECONDS} s`, () => {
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
    const start = performance.now();
    runChecks(build(raw), 1);
    assert.ok((performance.now() - start) / 1000 < MAX_SECONDS);
  });
});
