/** The rules of the data model every store keeps, run against the in-memory twin and against MariaDB. */

import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { PuzzleRecord, Store } from '../../src/lib/server/store/store.ts';
import { COMMENT_MAX_LENGTH } from '../../src/lib/comment.ts';
import { SOLUTION_JSON } from '../solutionFixture.ts';

export const AT = new Date('2027-01-05T08:00:00.000Z');
const LATER = new Date('2027-01-05T08:05:00.000Z');

export function puzzleRecord(level: number, seed: number): PuzzleRecord {
  return {
    level, seed, generatorVersion: 'a'.repeat(64), format: 1, definition: '{"scene":{},"question":{"row":1,"column":2}}',
    noveltyKind: 'rule', noveltyName: 'progression', difficulty: 12.5, fieldClass: 'C', hasHiddenField: false, hasNoise: true,
    matrixSvg: `<svg>matrix ${level}/${seed}</svg>`, optionSvgs: [{ letter: 'A', svg: '<svg>a</svg>' }, { letter: 'B', svg: '<svg>b</svg>' }],
    answer: 1, blueprint: '{"level":1}', solution: SOLUTION_JSON, solvedMatrixSvg: '<svg>solved</svg>',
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
      const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: ids, createdAt: AT });
      assert.deepEqual(set?.puzzles.map((puzzle) => [puzzle.position, puzzle.puzzleId]), ids.map((id, index) => [index + 1, id]));
      assert.equal(await store.insertDailySet({ day: '2027-01-05', puzzleIds: ids, createdAt: AT }), undefined);
      assert.deepEqual(await store.dailySetOn('2027-01-05'), set);
      assert.deepEqual([...(await store.usedPuzzleIds())].sort(), [...ids].sort());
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
      const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: [puzzleId, ...rest], createdAt: AT });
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
      const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: [puzzleId, ...rest], createdAt: AT });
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

    it('replaces a rating and logs an explanation view once', async () => {
      const ids = await fourPuzzles();
      const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: ids, createdAt: AT });
      assert.ok(set !== undefined);
      const player = await store.createPlayer(AT);
      const [first] = ids;
      assert.ok(first !== undefined);
      await store.rate({ playerId: player, puzzleId: first, value: 2, at: AT });
      await store.rate({ playerId: player, puzzleId: first, value: 4, at: LATER });
      assert.equal(await store.ratingOf(player, first), 4);
      assert.equal(await store.ratingCountOfSet(set.id), 1);
      await store.viewExplanation({ playerId: player, puzzleId: first, dailySetId: set.id, at: AT });
      await store.viewExplanation({ playerId: player, puzzleId: first, dailySetId: set.id, at: LATER });
      assert.equal(await store.explanationViewCountOfSet(set.id), 1);
    });

    it('logs an explanation view without a daily set, once per player and puzzle, counting for no set', async () => {
      const ids = await fourPuzzles();
      const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: ids, createdAt: AT });
      assert.ok(set !== undefined);
      const player = await store.createPlayer(AT);
      const [first] = ids;
      assert.ok(first !== undefined);
      await store.viewExplanation({ playerId: player, puzzleId: first, dailySetId: null, at: AT });
      await store.viewExplanation({ playerId: player, puzzleId: first, dailySetId: set.id, at: LATER });
      assert.equal(await store.explanationViewCountOfSet(set.id), 0, 'the first view stands');
    });
  });

  runStoreContract(name, makeStore);
  commentContract(name, makeStore);
}

function runStoreContract(name: string, makeStore: () => Promise<Store>): void {
  describe(`${name} store, runs`, () => {
    let store: Store;
    let player: number;
    let ids: number[];
    beforeEach(async () => {
      store = await makeStore();
      for (const seed of [0, 1, 2]) await store.insertPuzzle(puzzleRecord(1, seed), AT);
      ids = [...(await store.puzzleIdsOfLevel(1))];
      player = await store.createPlayer(AT);
    });

    async function started(): Promise<number> {
      const run = await store.startRun(player, AT);
      assert.ok(run !== undefined);
      return run.id;
    }

    const serving = (runId: number, puzzle: number, position: number, at = AT) => ({ runId, playerId: player, puzzleId: ids[puzzle] ?? 0, position, at });

    it('keeps one run in progress per player; ending it frees the player', async () => {
      assert.equal(await store.latestRun(player), undefined);
      const runId = await started();
      assert.equal(await store.startRun(player, LATER), undefined);
      assert.deepEqual(await store.latestRun(player), { id: runId, playerId: player, startedAt: AT, lastActionAt: AT, endedAt: null, outcome: null });
      await store.touchRun(runId, LATER);
      await store.endRun(runId, 'failed', LATER);
      await store.endRun(runId, 'expired', AT);
      const ended = await store.latestRun(player);
      assert.deepEqual([ended?.outcome, ended?.endedAt, ended?.lastActionAt], ['failed', LATER, LATER], 'the first end is final');
      const next = await store.startRun(player, LATER);
      assert.ok(next !== undefined);
      assert.equal((await store.latestRun(player))?.id, next.id);
    });

    it('serves one attempt per position and per puzzle of a run, ordered by position', async () => {
      const runId = await started();
      const first = await store.serveInRun(serving(runId, 1, 1));
      assert.deepEqual(first, { id: first.id, playerId: player, puzzleId: ids[1], runId, position: 1, servedAt: AT, answeredAt: null, option: null, correct: null, timedOut: false, ratingStepDoneAt: null });
      assert.deepEqual(await store.serveInRun(serving(runId, 0, 1, LATER)), first, 'the position is taken');
      await store.serveInRun(serving(runId, 0, 2, LATER));
      assert.deepEqual((await store.runAttempts(runId)).map((attempt) => [attempt.position, attempt.puzzleId]), [[1, ids[1]], [2, ids[0]]]);
    });

    it('answers, times out and closes the rating step of a run attempt', async () => {
      const runId = await started();
      const first = await store.serveInRun(serving(runId, 0, 1));
      assert.equal(await store.answer(first.id, { option: 1, correct: true, at: LATER }), true);
      assert.equal(await store.timeOut(first.id, LATER), false, 'answered already');
      assert.equal(await store.finishRatingStep(first.id, LATER), true);
      const second = await store.serveInRun(serving(runId, 1, 2));
      assert.equal(await store.timeOut(second.id, LATER), true);
      assert.equal(await store.answer(second.id, { option: 1, correct: true, at: LATER }), false);
      const [, timedOut] = await store.runAttempts(runId);
      assert.deepEqual([timedOut?.answeredAt, timedOut?.option, timedOut?.correct, timedOut?.timedOut], [LATER, null, false, true]);
    });

    it('knows the latest time each puzzle was served, in daily sets and runs', async () => {
      const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: [ids[0] ?? 0, ids[1] ?? 0], createdAt: AT });
      assert.ok(set !== undefined);
      await store.serve({ playerId: player, dailySetId: set.id, puzzleId: ids[0] ?? 0, at: AT });
      const runId = await started();
      await store.serveInRun(serving(runId, 0, 1, LATER));
      await store.serveInRun(serving(runId, 2, 2, AT));
      const seen = await store.seenPuzzles(player);
      assert.deepEqual([...seen].sort(([a], [b]) => a - b), [[ids[0], LATER], [ids[2], AT]]);
      assert.deepEqual(await store.attemptsOfSet(set.id).then((attempts) => attempts.length), 1, 'run attempts are not the set\'s');
    });

    it('lists the puzzles of daily sets from a day on', async () => {
      await store.insertDailySet({ day: '2027-01-04', puzzleIds: [ids[0] ?? 0], createdAt: AT });
      await store.insertDailySet({ day: '2027-01-05', puzzleIds: [ids[1] ?? 0], createdAt: AT });
      await store.insertDailySet({ day: '2027-01-09', puzzleIds: [ids[2] ?? 0], createdAt: AT });
      assert.deepEqual([...(await store.dailyPuzzleIdsFrom('2027-01-05'))].sort((a, b) => a - b), [ids[1], ids[2]]);
    });

    it('makes the latest renewal the active pool and remembers the earlier ones', async () => {
      assert.deepEqual(await store.activePool(), []);
      assert.equal(await store.insertRenewal({ month: '2027-01', ordinal: 0, puzzleIds: [ids[0] ?? 0], at: AT }), true);
      assert.equal(await store.insertRenewal({ month: '2027-01', ordinal: 0, puzzleIds: [ids[1] ?? 0], at: AT }), false);
      assert.equal(await store.insertRenewal({ month: '2027-01', ordinal: 1, puzzleIds: [ids[1] ?? 0, ids[2] ?? 0], at: LATER }), true);
      assert.deepEqual(await store.activePool(), [ids[1], ids[2]].map((id) => ({ id, level: 1, noveltyKind: 'rule', noveltyName: 'progression' })));
      assert.equal(await store.renewalCountOf('2027-01'), 2);
      assert.equal(await store.renewalCountOf('2027-02'), 0);
      assert.deepEqual([...(await store.everActivePuzzleIds())].sort((a, b) => a - b), ids);
      assert.deepEqual((await store.puzzlesOfLevel(1)).map((puzzle) => puzzle.id), ids);
    });

    it('lists the runs started in a span of time', async () => {
      const runId = await started();
      assert.deepEqual((await store.runsStartedBetween(AT, LATER)).map((run) => run.id), [runId]);
      assert.deepEqual(await store.runsStartedBetween(LATER, LATER), []);
    });
  });
}

function commentContract(name: string, makeStore: () => Promise<Store>): void {
  describe(`${name} store, comments`, () => {
    let store: Store;
    let player: number;
    let puzzleId: number;
    beforeEach(async () => {
      store = await makeStore();
      await store.insertPuzzle(puzzleRecord(1, 0), AT);
      puzzleId = (await store.puzzleIdsOfLevel(1))[0] ?? 0;
      player = await store.createPlayer(AT);
    });

    async function dailyAttempt(): Promise<number> {
      const set = await store.insertDailySet({ day: '2027-01-05', puzzleIds: [puzzleId], createdAt: AT });
      return (await store.serve({ playerId: player, dailySetId: set?.id ?? 0, puzzleId, at: AT })).id;
    }

    it('keeps a comment exactly as written, up to the limit', async () => {
      const attemptId = await dailyAttempt();
      assert.equal(await store.commentOf(attemptId), undefined);
      const text = 'B fits too 🤔\n<b>why</b> not? é';
      await store.writeComment({ attemptId, text, at: AT });
      assert.equal(await store.commentOf(attemptId), text);
      const longest = 'x'.repeat(COMMENT_MAX_LENGTH);
      await store.writeComment({ attemptId, text: longest, at: LATER });
      assert.equal(await store.commentOf(attemptId), longest, 'a later text replaces it');
    });

    it('removes a comment, also when there is none', async () => {
      const attemptId = await dailyAttempt();
      await store.removeComment(attemptId);
      await store.writeComment({ attemptId, text: 'Unclear', at: AT });
      await store.removeComment(attemptId);
      assert.equal(await store.commentOf(attemptId), undefined);
    });

    it('keeps the comments of a daily and a run attempt of one puzzle apart', async () => {
      const daily = await dailyAttempt();
      const run = await store.startRun(player, AT);
      const inRun = await store.serveInRun({ runId: run?.id ?? 0, playerId: player, puzzleId, position: 1, at: AT });
      await store.writeComment({ attemptId: daily, text: 'daily', at: AT });
      assert.equal(await store.commentOf(inRun.id), undefined);
      await store.writeComment({ attemptId: inRun.id, text: 'run', at: AT });
      assert.deepEqual([await store.commentOf(daily), await store.commentOf(inRun.id)], ['daily', 'run']);
    });
  });
}
