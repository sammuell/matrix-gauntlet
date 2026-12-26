import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { keepOnFailure } from '../src/lib/keepOnFailure.ts';

async function send(result: object, follow: 'stay' | 'update' = 'stay') {
  const steps: unknown[] = [];
  const submit = keepOnFailure({
    setSending: (sending) => steps.push(sending),
    setFailure: (message) => steps.push(message),
    failureMessage: () => 'Please try again.',
    onSuccess: async (data, update) => {
      steps.push(data);
      if (follow === 'update') await update();
    },
  });
  const done = await submit({} as never);
  await done?.({ result, update: async () => { steps.push('update'); } } as never);
  return steps;
}

describe('a form that keeps the page when sending fails', () => {
  it('clears the last message, and reports a lost connection or a server error without touching the page (FR-010)', async () => {
    assert.deepEqual(await send({ type: 'error' }), [true, undefined, 'Please try again.', false]);
  });

  it('reports the notice of a refusal, or the message when it has none', async () => {
    assert.deepEqual(await send({ type: 'failure', data: { notice: 'Cookies are blocked.' } }), [true, undefined, 'Cookies are blocked.', false]);
    assert.deepEqual(await send({ type: 'failure' }), [true, undefined, 'Please try again.', false]);
  });

  it('follows a redirect', async () => {
    assert.deepEqual(await send({ type: 'redirect' }), [true, undefined, 'update', false]);
  });

  it('hands over what a success returns, without reading the page again', async () => {
    assert.deepEqual(await send({ type: 'success', data: { comment: 'a' } }), [true, undefined, { comment: 'a' }, false]);
  });

  it('lets a success update the page, and counts as sending until that is done', async () => {
    assert.deepEqual(await send({ type: 'success', data: { explanation: 'e' } }, 'update'), [true, undefined, { explanation: 'e' }, 'update', false]);
  });
});
