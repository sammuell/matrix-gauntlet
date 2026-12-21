/** The rules of the data model every store keeps, run against the in-memory twin and against MariaDB. */

import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { PuzzleRecord, Store } from '../../src/lib/server/store/store.ts';

export const AT = new Date('2027-01-05T08:00:00.000Z');
const LATER = new Date('2027-01-05T08:05:00.000Z');

export function puzzleRecord(level: number, seed: number): PuzzleRecord {
  return {
    level, seed, generatorVersion: 'a'.repeat(64), format: 1, definition: '{"scene":{},"question":{"row":1,"column":2}}',
    noveltyKind: 'rule', noveltyName: 'progression', difficulty: 12.5, fieldClass: 'C', hasHiddenField: false, hasNoise: true,
    matrixSvg: `<svg>matrix ${level}/${seed}</svg>`, optionSvgs: [{ letter: 'A', svg: '<svg>a</svg>' }, { letter: 'B', svg: '<svg>b</svg>' }],
    answer: 1, blueprint: '{"level":1}', solution: '{"rules":[]}', solvedMatrixSvg: '<svg>solved</svg>',
  };
}

export function storeContract(name: string, makeStore: () => Promise<Store>): void {
  describe(`${name} store`, () => {
    let store: Store;
    beforeEach(async () => {
      store = await makeStore();
    });

    async function fourPuzzles(): Promise<number[]> {
      for (const level of [1, 3, 5, 7]) await store.insertPuzzle(puzzleRecord(level, 0), AT);
      return [...(await store.puzzleIdsOfLevel(1)), ...(await store.puzzleIdsOfLevel(3)), ...(await store.puzzleIdsOfLevel(5)), ...(await store.puzzleIdsOfLevel(7))];
    }

    it('stores a puzzle once per level, seed and generator version', async () => {
      assert.equal(await store.insertPuzzle(puzzleRecord(1, 0), AT), true);
      assert.equal(await store.insertPuzzle(puzzleRecord(1, 0), AT), false);
      assert.equal(await store.insertPuzzle(puzzleRecord(1, 1), AT), true);
      assert.equal((await store.puzzleIdsOfLevel(1)).length, 2);
    });

    it('shows only id, level, hidden field and pictures through the public view', async () => {
      await store.insertPuzzle(puzzleRecord(3, 4), AT);
      const [id] = await store.puzzleIdsOfLevel(3);
      assert.ok(id !== undefined);
      const shown = await store.publicPuzzle(id);
      assert.deepEqual(Object.keys(shown ?? {}).sort(), ['hasHiddenField', 'id', 'level', 'matrixSvg', 'optionSvgs']);
      assert.deepEqual(shown?.optionSvgs, puzzleRecord(3, 4).optionSvgs);
      const stored = await store.storedPuzzle(id);
      assert.equal(stored?.answer, 1);
      assert.equal(stored?.solvedMatrixSvg, '<svg>solved</svg>');
    });

    it('keeps at most one daily set a day, its puzzles ordered by position', async () => {
      const ids = await fourPuzzles();
      const set = await store.insertDailySet({ day: '2027-01-05', kind: 'scheduled', puzzleIds: ids, createdAt: AT });
      assert.deepEqual(set?.puzzles.map((puzzle) => [puzzle.position, puzzle.puzzleId, puzzle.explanation]), ids.map((id, index) => [index + 1, id, null]));
      assert.equal(await store.insertDailySet({ day: '2027-01-05', kind: 'automatic', puzzleIds: ids, createdAt: AT }), undefined);
      assert.deepEqual(await store.dailySetOn('2027-01-05'), set);
      assert.deepEqual([...(await store.usedPuzzleIds())].sort(), [...ids].sort());
    });

    it('stores explanations, readiness and the switch to automatic', async () => {
      const set = await store.insertDailySet({ day: '2027-01-06', kind: 'scheduled', puzzleIds: await fourPuzzles(), createdAt: AT });
      assert.ok(set !== undefined);
      await store.setExplanation(set.id, 2, 'Rows count up.');
      await store.setExplanation(set.id, 2, 'Each row counts up by one.');
      await store.markReady(set.id, LATER);
      const ready = await store.dailySetById(set.id);
      assert.equal(ready?.puzzles[1]?.explanation, 'Each row counts up by one.');
      assert.equal(ready?.readyAt?.toISOString(), LATER.toISOString());
      await store.makeAutomatic(set.id);
      assert.equal((await store.dailySetById(set.id))?.kind, 'automatic');
    });

    it('ties a session to its player and records one visit a day', async () => {
      const player = await store.createPlayer(AT);
      await store.createSession('h'.repeat(64), player, AT);
      assert.equal(await store.touchSession('h'.repeat(64), LATER), player);
      assert.equal(await store.touchSession('x'.repeat(64), LATER), undefined);
      await store.recordVisit(player, '2027-01-04');
      await store.recordVisit(player, '2027-01-05');
      await store.recordVisit(player, '2027-01-05');
      assert.deepEqual(await store.visitorsOn('2027-01-05'), [player]);
      assert.deepEqual(await store.visitedBefore('2027-01-05', [player]), [player]);
      assert.deepEqual(await store.visitedBefore('2027-01-04', [player]), []);
    });

    it('writes the served time once and the first answer only', async () => {
      const [puzzleId, ...rest] = await fourPuzzles();
      assert.ok(puzzleId !== undefined);
      const set = await store.insertDailySet({ day: '2027-01-05', kind: 'scheduled', puzzleIds: [puzzleId, ...rest], createdAt: AT });
      assert.ok(set !== undefined);
      const player = await store.createPlayer(AT);
      const served = await store.serve({ playerId: player, dailySetId: set.id, puzzleId, at: AT });
      const again = await store.serve({ playerId: player, dailySetId: set.id, puzzleId, at: LATER });
      assert.equal(again.id, served.id);
      assert.equal(again.servedAt.toISOString(), AT.toISOString());
      assert.equal(await store.answer(served.id, { option: 1, correct: true, at: LATER }), true);
      assert.equal(await store.answer(served.id, { option: 0, correct: false, at: LATER }), false);
      const [attempt] = await store.attemptsOf(player, set.id);
      assert.deepEqual([attempt?.option, attempt?.correct, attempt?.answeredAt?.toISOString()], [1, true, LATER.toISOString()]);
      assert.equal((await store.attemptsOfSet(set.id)).length, 1);
    });

    it('closes the rating step of an answered attempt once', async () => {
      const [puzzleId, ...rest] = await fourPuzzles();
      assert.ok(puzzleId !== undefined);
      const set = await store.insertDailySet({ day: '2027-01-05', kind: 'scheduled', puzzleIds: [puzzleId, ...rest], createdAt: AT });
      assert.ok(set !== undefined);
      const player = await store.createPlayer(AT);
      const served = await store.serve({ playerId: player, dailySetId: set.id, puzzleId, at: AT });
      assert.equal(served.ratingStepDoneAt, null);
      assert.equal(await store.finishRatingStep(served.id, AT), false, 'not answered yet');
      await store.answer(served.id, { option: 1, correct: true, at: AT });
      assert.equal(await store.finishRatingStep(served.id, LATER), true);
      assert.equal(await store.finishRatingStep(served.id, AT), false, 'the first rating or skip is final');
      const [attempt] = await store.attemptsOf(player, set.id);
      assert.equal(attempt?.ratingStepDoneAt?.toISOString(), LATER.toISOString());
    });

    it('keeps the first rating and logs an explanation view once', async () => {
      const ids = await fourPuzzles();
      const set = await store.insertDailySet({ day: '2027-01-05', kind: 'scheduled', puzzleIds: ids, createdAt: AT });
      assert.ok(set !== undefined);
      const player = await store.createPlayer(AT);
      const [first] = ids;
      assert.ok(first !== undefined);
      await store.rate({ playerId: player, puzzleId: first, value: 2, at: AT });
      await store.rate({ playerId: player, puzzleId: first, value: 4, at: LATER });
      assert.equal(await store.ratingOf(player, first), 2);
      assert.equal(await store.ratingCountOfSet(set.id), 1);
      await store.viewExplanation({ playerId: player, puzzleId: first, dailySetId: set.id, at: AT });
      await store.viewExplanation({ playerId: player, puzzleId: first, dailySetId: set.id, at: LATER });
      assert.equal(await store.explanationViewCountOfSet(set.id), 1);
    });
  });
}
