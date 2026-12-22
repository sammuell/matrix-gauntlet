/** The hosting clones the repository and knows only npm: `npm run build` and `npm start` at its root must do. */

import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const REPOSITORY = new URL('../../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, REPOSITORY), 'utf8');
const { packageManager, scripts } = JSON.parse(read('package.json'));

it('builds with the pnpm version of the repository, fetched by npx', () => {
  const versions = scripts.build.match(/pnpm@[\d.]+/g);
  assert.deepEqual([...new Set(versions)], [packageManager]);
});

it('starts the built server with the settings beside it', () => {
  // One command, no `cd … &&`: a shell in between could outlive a restart and keep the port.
  assert.equal(scripts.start, 'node --env-file=apps/web/.env apps/web/build/index.js');
});
