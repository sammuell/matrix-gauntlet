import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { confirmationOf } from '../src/lib/comment.ts';

describe('what the feedback page says after "Save comment" (FR-008)', () => {
  it('confirms a comment that is stored now, changed or not', () => {
    assert.equal(confirmationOf({ before: '', after: 'B fits too' }), 'Comment saved.');
    assert.equal(confirmationOf({ before: 'B fits too', after: 'B fits too' }), 'Comment saved.');
  });

  it('confirms the removal of one', () => assert.equal(confirmationOf({ before: 'B fits too', after: '' }), 'Comment removed.'));

  it('confirms nothing when there was none before or after', () => assert.equal(confirmationOf({ before: '', after: '' }), ''));
});
