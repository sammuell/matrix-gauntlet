import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { commentError } from '../../src/lib/server/store/commentError.ts';

const TEXT = 'my secret comment';

describe('the error of a failed write of a comment', () => {
  it("keeps the database's code and drops the text, which the original holds in message, parameters and cause (FR-015)", () => {
    const cause = Object.assign(new Error(`near '${TEXT}'`), { code: 'ER_DATA_TOO_LONG', sql: `insert '${TEXT}'` });
    const original = new DrizzleQueryError('insert into comments', [1, TEXT], cause);
    assert.match(inspect(original), /secret/);
    const error = commentError(original);
    assert.match(error.message, /ER_DATA_TOO_LONG/);
    assert.doesNotMatch(inspect(error, { depth: null, showHidden: true }), /secret/);
  });

  it('says so when there is no code', () => {
    assert.match(commentError(new Error(TEXT)).message, /unknown/);
  });
});
