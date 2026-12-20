import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { definedOnly, mapDefined } from '../src/optional.ts';

describe('definedOnly', () => {
  it('leaves out undefined fields and keeps null and falsy ones', () => {
    const fields = definedOnly({ a: 1, b: undefined, c: null, d: 0, e: '' });
    assert.deepEqual(fields, { a: 1, c: null, d: 0, e: '' });
    assert.equal('b' in fields, false);
  });
});

describe('mapDefined', () => {
  it('converts a value that is there and keeps a missing one missing', () => {
    assert.equal(mapDefined('7', Number), 7);
    assert.equal(mapDefined(undefined, Number), undefined);
  });
});
