import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { feedbackAddress, nextAddress, resultRedirect } from '../../src/lib/server/daily/dailyRoute.ts';
import { playOn, submitAnswer } from '../../src/lib/server/daily/play.ts';
import { closeDailyRating, logExplanationView } from '../../src/lib/server/logging.ts';
import { dailyPage, type DailyPage } from '../../src/lib/server/pageData.ts';
import { requestedDay, requestedPosition } from '../../src/lib/server/requests.ts';
import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { UNFOLDED } from '../solutionFixture.ts';
import { puzzleRecord } from '../store/storeContract.ts';

const SITE = 'https://example.org';
const DAY = '2027-01-04';
const NEXT_DAY = '2027-01-05';
/** 23:50 and 00:10 in Zurich. */
const BEFORE = new Date('2027-01-04T22:50:00Z');
const AFTER = new Date('2027-01-04T23:10:00Z');
const PAGES = [1, 2, 3, 4].flatMap((number) => [`puzzle ${number}`, `rating ${number}`, `feedback ${number}`]).concat('result');

/** A browser on the daily puzzles: an address, and what the route shows and does there. */
async function browser(store: MemoryStore) {
  const playerId = await store.createPlayer(BEFORE);
  let address = '/daily';
  let now = BEFORE;
  const play = () => playOn(store, { playerId, today: now === BEFORE ? DAY : NEXT_DAY, requestedDay: requestedDay(new URL(address, SITE)) }, { random: () => 0, now, log: () => {} });
  const show = async (): Promise<DailyPage> => {
    const url = new URL(address, SITE);
    const current = await play();
    const requested = { requestedDay: requestedDay(url), requestedPosition: requestedPosition(url) };
    const redirect = resultRedirect(current, requested);
    if (redirect !== undefined) {
      address = redirect;
      return show();
    }
    return dailyPage(store, current, { ...requested, siteOrigin: SITE, now });
  };
  const act = async (): Promise<void> => {
    const page = await show();
    const current = await play();
    if (page.state === 'puzzle') {
      const outcome = await submitAnswer(store, current, { puzzleId: page.puzzle.id, option: 1, at: now });
      assert.ok(outcome.kind === 'answered');
      address = feedbackAddress(current, outcome.position);
    } else if (page.state === 'rating') {
      const outcome = await closeDailyRating(store, current, { puzzleId: page.puzzleId, at: now });
      assert.ok(outcome.kind === 'done');
      address = feedbackAddress(current, outcome.position);
    } else if (page.state === 'feedback') {
      assert.deepEqual(await logExplanationView(store, current, { puzzleId: page.puzzleId, at: now }), UNFOLDED);
      address = nextAddress(current);
    }
  };
  return { playerId, show, act, address: () => address, open: (next: string) => { address = next; }, changeSet: () => { now = AFTER; } };
}

function nameOf(page: DailyPage): string {
  if (page.state === 'puzzle') return `puzzle ${page.intro.number}`;
  return page.state === 'rating' || page.state === 'feedback' ? `${page.state} ${page.number}` : page.state;
}

describe('the way through a daily set', () => {
  let store: MemoryStore;
  beforeEach(async () => {
    store = new MemoryStore();
    for (const level of [1, 3, 5, 7]) for (const seed of [0, 1]) await store.insertPuzzle(puzzleRecord(level, seed), BEFORE);
  });

  for (const [index, changedOn] of PAGES.entries()) {
    it(`leads to the result of the set the player started when the set changes on ${changedOn} (SC-007)`, async () => {
      const player = await browser(store);
      const seen: string[] = [];
      for (let step = 0; step < PAGES.length; step++) {
        seen.push(nameOf(await player.show()));
        if (step === index) {
          player.changeSet();
          assert.equal(nameOf(await player.show()), changedOn, 'a reload shows the same page (FR-027)');
        }
        await player.act();
      }
      assert.deepEqual(seen, PAGES);
      assert.equal(player.address(), `/daily?day=${DAY}`);
      const newSet = await store.dailySetOn(NEXT_DAY);
      assert.equal(newSet === undefined ? 0 : (await store.attemptsOfSet(newSet.id)).length, 0, 'the new set was not served (FR-025)');
      player.open('/daily');
      assert.equal(nameOf(await player.show()), 'puzzle 1', "the player's own tap leads to the new set");
      assert.equal(player.address(), '/daily');
    });
  }

  it('names the day of the result only when the address named none', async () => {
    const player = await browser(store);
    for (let step = 0; step < PAGES.length; step++) await player.act();
    player.open('/daily');
    assert.equal(nameOf(await player.show()), 'result');
    assert.equal(player.address(), `/daily?day=${DAY}`);
    player.open('/daily?puzzle=2');
    assert.equal(nameOf(await player.show()), 'feedback 2');
    assert.equal(player.address(), '/daily?puzzle=2');
  });
});
