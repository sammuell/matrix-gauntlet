import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand } from '../../src/lib/server/maintain/command.ts';

describe('parseCommand', () => {
  it('reads the commands of the maintainer contract', () => {
    assert.deepEqual(parseCommand(['migrate']), { name: 'migrate' });
    assert.deepEqual(parseCommand(['renew-pool']), { name: 'renew-pool' });
    assert.deepEqual(parseCommand(['import', 'pool/export.jsonl']), { name: 'import', file: 'pool/export.jsonl' });
    assert.deepEqual(parseCommand(['stats', '--from', '2027-01-04', '--to', '2027-01-10']), { name: 'stats', from: '2027-01-04', to: '2027-01-10' });
  });

  const refused: readonly (readonly string[])[] = [
    [], ['publish'], ['import'], ['schedule', '--from', '2027-01-04', '--days', '7'], ['explanations', 'file.json'],
    ['stats', '--to', '2027-01-10'], ['stats', '--from', 'monday', '--to', '2027-01-10'],
  ];
  for (const argv of refused) {
    it(`refuses "${argv.join(' ')}" with one line`, () => {
      const parsed = parseCommand(argv);
      assert.ok('error' in parsed);
      assert.doesNotMatch(parsed.error, /\n/);
    });
  }
});
