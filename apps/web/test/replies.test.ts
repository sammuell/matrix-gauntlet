import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NOTICES } from '../src/lib/server/pageParts.ts';
import { cookiesBlocked, refused } from '../src/lib/server/replies.ts';

describe('the replies to a form that did not count', () => {
  it('say why, as a bad request', () => {
    assert.deepEqual([cookiesBlocked().status, cookiesBlocked().data], [400, { notice: NOTICES.cookiesBlocked }]);
    assert.deepEqual([refused().status, refused().data], [400, { notice: NOTICES.refused }]);
  });
});
