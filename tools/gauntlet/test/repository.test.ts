/** The package is the one home of drawing and commands (C-15): no second shapes package, a README that lists every command. */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fakeIo } from './io.ts';
import { run } from '../src/gauntlet.ts';

const PACKAGE = join(import.meta.dirname, '..');

describe('repository', () => {
  it('keeps the outline geometry only in src/render/shapes.ts: tools/shapes is gone', () => {
    assert.equal(existsSync(join(PACKAGE, '..', 'shapes')), false);
  });

  it('lists every command of the usage text in the README command table', () => {
    const io = fakeIo({});
    run([], io);
    const commands = [...io.output.matchAll(/^ {2}([a-z]+) /gm)].map(([, name]) => name);
    const table = readFileSync(join(PACKAGE, 'README.md'), 'utf8').split('## Commands')[1]?.split('\n## ')[0] ?? '';
    const listed = [...table.matchAll(/^\| `([a-z]+)/gm)].map(([, name]) => name);
    assert.ok(commands.length > 0);
    assert.deepEqual([...listed].sort(), [...commands].sort());
  });
});
