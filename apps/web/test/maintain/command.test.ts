import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand } from '../../src/lib/server/maintain/command.ts';

describe('parseCommand', () => {
  it('reads the commands of the maintainer contract', () => {
    assert.deepEqual(parseCommand(['migrate']), { name: 'migrate' });
    assert.deepEqual(parseCommand(['renew-pool']), { name: 'renew-pool' });
    assert.deepEqual(parseCommand(['import', 'pool/export.jsonl']), { name: 'import', file: 'pool/export.jsonl' });
    assert.deepEqual(parseCommand(['schedule', '--from', '2027-01-04', '--days', '7']), { name: 'schedule', from: '2027-01-04', days: 7 });
    assert.deepEqual(parseCommand(['explanations', 'daily/schedule-2027-01-04.json']), { name: 'explanations', file: 'daily/schedule-2027-01-04.json' });
    assert.deepEqual(parseCommand(['stats', '--from', '2027-01-04', '--to', '2027-01-10']), { name: 'stats', from: '2027-01-04', to: '2027-01-10' });
  });

  const refused: readonly (readonly string[])[] = [
    [], ['publish'], ['import'], ['schedule', '--from', '2027-01-04'], ['schedule', '--from', 'monday', '--days', '7'],
    ['schedule', '--from', '2027-01-04', '--days', '0'], ['stats', '--to', '2027-01-10'], ['explanations'],
  ];
  for (const argv of refused) {
    it(`refuses "${argv.join(' ')}" with one line`, () => {
      const parsed = parseCommand(argv);
      assert.ok('error' in parsed);
      assert.doesNotMatch(parsed.error, /\n/);
    });
  }
});
