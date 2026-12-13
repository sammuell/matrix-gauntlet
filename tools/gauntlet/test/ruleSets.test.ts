import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RULE_SET_CASES, ruleSetFingerprint } from './ruleSets.cases.ts';

const golden: Record<string, { count: number; hash: string }> = JSON.parse(readFileSync(new URL('./golden/ruleSets.json', import.meta.url), 'utf8'));

describe('rule sets', () => {
  for (const entry of RULE_SET_CASES) {
    it(`${entry.name}: keys, levels and description lengths are unchanged`, () => {
      assert.deepEqual(ruleSetFingerprint(entry), golden[entry.name]);
    });
  }
});
