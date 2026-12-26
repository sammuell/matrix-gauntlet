import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NOTICES } from '../src/lib/server/pageParts.ts';
import { commentReply, cookiesBlocked, ratingRefused, refused } from '../src/lib/server/replies.ts';

describe('the replies to a form that did not count', () => {
  it('say why, as a bad request', () => {
    assert.deepEqual([cookiesBlocked().status, cookiesBlocked().data], [400, { notice: NOTICES.cookiesBlocked }]);
    assert.deepEqual([refused().status, refused().data], [400, { notice: NOTICES.refused }]);
  });

  it('do not doubt the answer when the rating step is no longer open (FR-010)', () => {
    assert.equal(NOTICES.ratingRefused, 'This puzzle is no longer open. Reload the page to go on.');
    assert.deepEqual([ratingRefused().status, ratingRefused().data], [400, { notice: NOTICES.ratingRefused }]);
  });

  it('give back the comment that is stored now, or say that it could not be saved', () => {
    assert.deepEqual(commentReply({ kind: 'saved', text: 'B fits too' }), { comment: 'B fits too' });
    assert.equal(NOTICES.commentRefused, "Your comment couldn't be saved.");
    for (const kind of ['tooLong', 'notAccepted'] as const) {
      const reply = commentReply({ kind });
      assert.ok('status' in reply);
      assert.deepEqual([reply.status, reply.data], [400, { notice: NOTICES.commentRefused }]);
    }
  });
});
