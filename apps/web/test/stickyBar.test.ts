import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isStuck } from '../src/lib/stuck.ts';

/** What an observer reports of the sentinel right after the bar. */
const sentinel = (isIntersecting: boolean, top: number) => ({ isIntersecting, boundingClientRect: { top } });

describe('isStuck', () => {
  it('is stuck while the bar\'s own place is below the screen', () => assert.equal(isStuck(sentinel(false, 900)), true));
  it('is not stuck while its place is on screen', () => assert.equal(isStuck(sentinel(true, 500)), false));
  it('is not stuck once its place is above the screen', () => assert.equal(isStuck(sentinel(false, -20)), false));
});
