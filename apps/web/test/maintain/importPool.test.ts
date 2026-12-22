import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFINITION_FORMAT, SOLUTION_BLOCK_VERSION } from 'matrix-gauntlet-tools';
import { importPool } from '../../src/lib/server/maintain/importPool.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';

const AT = new Date('2027-01-04T10:00:00Z');

function line(level: number, seed: number, change: Record<string, unknown> = {}): string {
  const record: Record<string, unknown> = {
    level, seed, generatorVersion: 'b'.repeat(64), format: DEFINITION_FORMAT, scene: { fields: [], options: [], separations: [] },
    question: { row: 2, column: 2 }, novelty: { kind: 'rule', name: 'progression' }, difficulty: 8.25, fieldClass: 'A',
    hasHiddenField: false, hasNoise: false, matrixSvg: '<svg>m</svg>', optionSvgs: [{ letter: 'A', svg: '<svg>a</svg>' }, { letter: 'B', svg: '<svg>b</svg>' }],
    answer: 0, blueprint: { level }, solution: { version: SOLUTION_BLOCK_VERSION, layers: [] }, solvedMatrixSvg: '<svg>s</svg>', ...change,
  };
  return JSON.stringify(record);
}

const FILE = [line(1, 0), line(1, 1), line(3, 0)].join('\n') + '\n';

describe('importPool', () => {
  it('stores each record once and reports per level', async () => {
    const store = new MemoryStore();
    const report = await importPool(store, FILE, AT);
    assert.deepEqual(report, { ok: true, lines: ['level 1: 2 imported, 0 skipped', 'level 3: 1 imported, 0 skipped'] });
    const [id] = await store.puzzleIdsOfLevel(3);
    const stored = await store.storedPuzzle(id ?? 0);
    assert.equal(stored?.definition, JSON.stringify({ scene: { fields: [], options: [], separations: [] }, question: { row: 2, column: 2 } }));
    assert.deepEqual([stored?.noveltyKind, stored?.noveltyName, stored?.answer, stored?.solvedMatrixSvg], ['rule', 'progression', 0, '<svg>s</svg>']);
  });

  it('skips every record the second time', async () => {
    const store = new MemoryStore();
    await importPool(store, FILE, AT);
    assert.deepEqual(await importPool(store, FILE, AT), { ok: true, lines: ['level 1: 0 imported, 2 skipped', 'level 3: 0 imported, 1 skipped'] });
  });

  it('stores a record without a novelty with empty novelty columns', async () => {
    const store = new MemoryStore();
    await importPool(store, line(1, 0, { novelty: null }), AT);
    const stored = await store.storedPuzzle(1);
    assert.deepEqual([stored?.noveltyKind, stored?.noveltyName], [null, null]);
  });

  const refusals: readonly (readonly [string, string, RegExp])[] = [
    ['an unknown format', line(3, 1, { format: DEFINITION_FORMAT + 1 }), /line 2: unknown format/],
    ['a missing key', JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(line(3, 1))).filter(([key]) => key !== 'solvedMatrixSvg'))), /line 2: missing solvedMatrixSvg/],
    ['an answer outside the options', line(3, 1, { answer: 2 }), /line 2: answer/],
    ['a line that is not JSON', '{oops', /line 2: not JSON/],
    ['a solution block without a version', line(3, 1, { solution: { layers: [] } }), /line 2: unknown solution block version/],
    ['a solution block of another version', line(3, 1, { solution: { version: SOLUTION_BLOCK_VERSION + 1 } }), /line 2: unknown solution block version/],
  ];
  for (const [what, bad, message] of refusals) {
    it(`refuses the whole file for ${what}`, async () => {
      const store = new MemoryStore();
      const report = await importPool(store, [line(1, 0), bad].join('\n'), AT);
      assert.equal(report.ok, false);
      assert.match(report.lines.join('\n'), message);
      assert.deepEqual(await store.puzzleIdsOfLevel(1), []);
    });
  }

});
