import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { currentPlay, explanationOf, submitAnswer } from '../src/lib/server/daily/play.ts';
import { schedule } from '../src/lib/server/maintain/schedule.ts';
import { skipRating } from '../src/lib/server/logging.ts';
import { BLOCKED_PAGE, HATCHING_SENTENCE, HOW_IT_WORKS, NEXT_SET_LINE, NOTICES, RATING_PURPOSE, SUBMIT_LABEL, dailyPage } from '../src/lib/server/pageData.ts';
import { MemoryStore } from '../src/lib/server/store/memoryStore.ts';
import { puzzleRecord } from './store/storeContract.ts';

const START = new Date('2027-01-04T07:00:00Z');
const TODAY = '2027-01-04';
const ORIGIN = 'https://matrix-gauntlet.example';
const drawing = { random: () => 0, now: START, log: () => {} };
const CORRECT = 1;
const WRONG = 0;

describe('daily page data', () => {
  let store: MemoryStore;
  let player: number;
  const page = async (requested?: number) => dailyPage(store, await currentPlay(store, { playerId: player, today: TODAY }, drawing), { requestedPosition: requested, siteOrigin: ORIGIN, now: START });

  async function answer(option: number): Promise<void> {
    const shown = await page();
    assert.equal(shown.state, 'puzzle');
    const puzzleId = shown.state === 'puzzle' ? shown.puzzle.id : 0;
    await submitAnswer(store, await currentPlay(store, { playerId: player, today: TODAY }, drawing), { puzzleId, option, at: START });
  }

  async function skip(): Promise<void> {
    const shown = await page();
    assert.equal(shown.state, 'rating');
    const puzzleId = shown.state === 'rating' ? shown.puzzleId : 0;
    await skipRating(store, await currentPlay(store, { playerId: player, today: TODAY }, drawing), { puzzleId, at: START });
  }

  async function answerAndSkip(option: number): Promise<void> {
    await answer(option);
    await skip();
  }

  beforeEach(async () => {
    store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) {
      await store.insertPuzzle(level === 3 ? { ...puzzleRecord(level, 0), hasHiddenField: true } : puzzleRecord(level, 0), START);
    }
    await schedule(store, { from: TODAY, days: 1 }, { random: () => 0, now: START });
    const set = await store.dailySetOn(TODAY);
    for (const position of [1, 2, 3, 4]) await store.setExplanation(set?.id ?? 0, position, `Explanation ${position}.`);
    await store.markReady(set?.id ?? 0, START);
    player = await store.createPlayer(START);
  });

  it('holds nothing private before the answer, nor on the rating step (SC-003)', async () => {
    const secrets = ['solved', '"answer"', '{\\"rules\\":[]}', 'Explanation', 'blueprint', '{\\"level\\":1}', 'correct', 'Wrong', 'Solution', '<svg>'];
    for (let position = 1; position <= 4; position++) {
      const puzzle = JSON.stringify(await page());
      for (const secret of secrets.slice(0, 6)) assert.ok(!puzzle.includes(secret), `${secret} on puzzle ${position}`);
      await answer(WRONG);
      const rating = JSON.stringify(await page());
      for (const secret of secrets) assert.ok(!rating.includes(secret), `${secret} on the rating step of puzzle ${position}`);
      await skip();
    }
  });

  it('asks how hard it was, says why, and offers the scale on the rating step (FR-008, FR-015)', async () => {
    await answer(CORRECT);
    const data = await page(1);
    assert.equal(RATING_PURPOSE, 'Your rating helps us better estimate the difficulty of each puzzle.');
    assert.deepEqual(Object.keys(data).sort(), ['level', 'number', 'purpose', 'puzzleId', 'scale', 'state', 'total']);
    assert.ok(data.state === 'rating');
    assert.deepEqual([data.number, data.total, data.level, data.purpose, data.scale], [1, 4, 'I', RATING_PURPOSE, [1, 2, 3, 4, 5]]);
  });

  it('introduces puzzle 1 with the fixed how-it-works line, number and level, and names the options', async () => {
    const data = await page();
    assert.equal(data.state, 'puzzle');
    if (data.state !== 'puzzle') return;
    assert.deepEqual(data.intro, { number: 1, total: 4, level: 'I', howItWorks: HOW_IT_WORKS, hatching: undefined });
    assert.deepEqual(data.puzzle.options.map((option) => [option.index, option.name]), [[0, 'Option A'], [1, 'Option B']]);
    assert.equal(data.puzzle.matrixAlt, 'Puzzle matrix, one field missing');
  });

  it('labels the button that sends the selected option "Submit"', async () => {
    const data = await page();
    assert.ok(data.state === 'puzzle');
    assert.equal(SUBMIT_LABEL, 'Submit');
    assert.equal(data.submitLabel, SUBMIT_LABEL);
  });

  it('adds the fixed hatching sentence to a puzzle with a hidden field, and the how-it-works line only to puzzle 1', async () => {
    await answerAndSkip(CORRECT);
    const data = await page();
    assert.ok(data.state === 'puzzle');
    assert.deepEqual([data.intro.number, data.intro.level, data.intro.howItWorks, data.intro.hatching], [2, 'III', undefined, HATCHING_SENTENCE]);
  });

  it('gives the feedback in the order of FR-013, marking the solution and the choice, with no rating', async () => {
    await answerAndSkip(WRONG);
    const data = await page(1);
    assert.equal(data.state, 'feedback');
    if (data.state !== 'feedback') return;
    assert.deepEqual(data.parts, ['headline', 'solvedMatrix', 'options', 'explanation', 'next']);
    assert.equal(data.headline, 'Wrong. The solution is B.');
    assert.equal(data.correct, false);
    assert.equal(data.solvedMatrixSvg, '<svg>solved</svg>');
    assert.deepEqual(data.options.map((option) => [option.letter, option.marking, option.label]), [['A', 'wrong', 'Your answer'], ['B', 'correct', 'Solution']]);
    assert.ok(!('explanation' in data));
    assert.ok(!('rating' in data) && !('ratingScale' in data));
    assert.deepEqual(data.next, { label: 'Next puzzle' });
  });

  it('labels a correct choice as the answer, the rest as other', async () => {
    await answerAndSkip(CORRECT);
    const data = await page(1);
    assert.ok(data.state === 'feedback');
    assert.equal(data.headline, 'Correct');
    assert.deepEqual(data.options.map((option) => [option.marking, option.label]), [['other', null], ['correct', 'Your answer']]);
  });

  it('leaves the explanation out of the feedback of an automatic set', async () => {
    const set = await store.dailySetOn(TODAY);
    await store.makeAutomatic(set?.id ?? 0);
    await answerAndSkip(CORRECT);
    const data = await page(1);
    assert.ok(data.state === 'feedback');
    assert.deepEqual(data.parts, ['headline', 'solvedMatrix', 'options', 'next']);
    assert.ok(!('explanation' in data));
    assert.equal(explanationOf(await currentPlay(store, { playerId: player, today: TODAY }, drawing), data.puzzleId), undefined);
  });

  it('returns the explanation only once the rating step is done', async () => {
    const before = await page();
    assert.ok(before.state === 'puzzle');
    assert.equal(explanationOf(await currentPlay(store, { playerId: player, today: TODAY }, drawing), before.puzzle.id), undefined);
    await answer(CORRECT);
    assert.equal(explanationOf(await currentPlay(store, { playerId: player, today: TODAY }, drawing), before.puzzle.id), undefined, 'not on the rating step');
    await skip();
    assert.equal(explanationOf(await currentPlay(store, { playerId: player, today: TODAY }, drawing), before.puzzle.id), 'Explanation 1.');
  });

  it('ends with the result, its share text and the next-set line', async () => {
    for (const option of [CORRECT, WRONG, CORRECT, CORRECT]) await answerAndSkip(option);
    const last = await page(4);
    assert.ok(last.state === 'feedback');
    assert.deepEqual(last.next, { label: 'See result' });
    const revisited = await page(1);
    assert.ok(revisited.state === 'feedback');
    assert.deepEqual(revisited.next, { label: 'See result' }, 'every puzzle answered: the link leads to the result');
    const data = await page();
    assert.equal(data.state, 'result');
    if (data.state !== 'result') return;
    assert.deepEqual([data.correct, data.total, data.time, data.marks], [3, 4, '0:00', [true, false, true, true]]);
    assert.equal(data.shareText, `Matrix Gauntlet ${TODAY}\n3/4 in 0:00\n🟩🟥🟩🟩\n${ORIGIN}`);
    assert.equal(data.nextSetLine, NEXT_SET_LINE);
    assert.equal(data.nextSetAt, '2027-01-04T23:00:00.000Z');
  });

  it('words the notices of FR-040', () => {
    assert.equal(NOTICES.cookiesBlocked, "Your progress can't be saved because cookies are blocked. Allow cookies for this site to play.");
    assert.equal(NOTICES.refused, "That answer didn't count. Here's where you are.");
  });
});


describe('the page for a form sent without a cookie', () => {
  it('says that progress needs cookies', () => {
    assert.deepEqual(BLOCKED_PAGE, { state: 'blocked', notice: NOTICES.cookiesBlocked });
  });
});
