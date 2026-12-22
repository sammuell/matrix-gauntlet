import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { whileSending } from '../src/lib/whileSending.ts';

type Submit = ReturnType<typeof whileSending>;

async function send(type: 'redirect' | 'failure') {
  const steps: unknown[] = [];
  const submit: Submit = whileSending((sending) => steps.push(sending), async (outcome) => { steps.push(outcome); });
  const done = await submit({} as Parameters<Submit>[0]);
  await done?.({ result: { type }, update: async () => { steps.push('update'); } } as never);
  return steps;
}

describe('a form being sent', () => {
  it('counts as sending until the page is updated and what follows is done', async () => {
    assert.deepEqual(await send('redirect'), [true, 'update', 'redirect', false]);
    assert.deepEqual(await send('failure'), [true, 'update', 'failure', false]);
  });

  it('needs nothing to follow', async () => {
    const steps: boolean[] = [];
    const done = await whileSending((sending) => steps.push(sending))({} as never);
    await done?.({ update: async () => {} } as never);
    assert.deepEqual(steps, [true, false]);
  });
});
