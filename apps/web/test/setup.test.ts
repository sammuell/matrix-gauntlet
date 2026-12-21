/** The test runner reaches server modules by their relative `.ts` paths. */

import { it } from 'node:test';
import assert from 'node:assert/strict';
import { SITE_NAME } from '../src/lib/server/site.ts';

it('imports a server module', () => {
  assert.equal(SITE_NAME, 'Matrix Gauntlet');
});
