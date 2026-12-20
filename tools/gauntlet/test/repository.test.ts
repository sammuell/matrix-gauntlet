/** The repository keeps its docs in step with the code, and its comments free of backlog references. */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fakeIo } from './io.ts';
import { run } from '../src/gauntlet.ts';

const PACKAGE = join(import.meta.dirname, '..');

/** A backlog ID: one to three capitals, maybe a dash, a number and a letter. IDs rot once the backlog is gone. */
const BACKLOG_ID = /\b(?:(?:SF|GF|HF|FR)-?\d+[a-z]?|[ACDM]-\d{2}[a-z]?|[HOPRV]\d+)\b/;

/** The prose of a line: a comment, or the title of a test. Code and string data such as SVG paths are left out. */
function proseOf(line: string): string {
  const title = /\b(?:it|describe)\('([^']*)'/.exec(line)?.[1] ?? '';
  const comment = /^\s*(?:\/\*\*?|\*)(.*)$/.exec(line)?.[1] ?? /\/\/(.*)$/.exec(line)?.[1] ?? '';
  return `${title} ${comment}`;
}

function sourceFiles(folder: string): readonly string[] {
  return readdirSync(join(PACKAGE, folder), { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.ts')).map((file) => join(folder, file));
}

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

  it('cites no backlog ID in a comment or a test title: the rule stays in words, the ID in commits and docs', () => {
    const cited = ['src', 'scripts', 'test'].flatMap(sourceFiles).flatMap((file) =>
      readFileSync(join(PACKAGE, file), 'utf8')
        .split(/\r?\n/)
        .flatMap((line, index) => (BACKLOG_ID.test(proseOf(line)) ? [`${file}:${index + 1}`] : [])),
    );
    assert.deepEqual(cited, []);
  });
});
