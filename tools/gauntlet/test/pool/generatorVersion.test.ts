import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generatorVersionOf } from '../../src/pool/generatorVersion.ts';

describe('generator version', () => {
  it('is 64 lowercase hex digits', () => {
    assert.match(generatorVersionOf(new TextEncoder().encode('bundle')), /^[0-9a-f]{64}$/);
  });

  it('is the same for the same bundle', () => {
    const bundle = new TextEncoder().encode('// generated\nexport {};\n');
    assert.equal(generatorVersionOf(bundle), generatorVersionOf(Uint8Array.from(bundle)));
  });

  it('changes when one byte of the bundle changes', () => {
    assert.notEqual(generatorVersionOf(Uint8Array.of(1, 2, 3)), generatorVersionOf(Uint8Array.of(1, 2, 4)));
  });
});
