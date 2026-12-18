/** The README lists every command of the usage text (C-15). */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fakeIo } from './io.ts';
import { run } from '../src/gauntlet.ts';

const PACKAGE = join(import.meta.dirname, '..');

describe('repository', () => {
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
