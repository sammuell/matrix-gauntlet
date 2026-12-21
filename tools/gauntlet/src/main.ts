/** Entry point of the compiled gauntlet.mjs. */

import { randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from './gauntlet.ts';
import { generatorVersionOf } from './pool/generatorVersion.ts';

/** The running bundle: .claude/skills/matrix-gauntlet/gauntlet.mjs, three folders below the repository root. */
const BUNDLE = fileURLToPath(import.meta.url);
const REPOSITORY_ROOT = join(dirname(BUNDLE), '..', '..', '..');

let version: string | undefined;

process.exitCode = run(process.argv.slice(2), {
  readFile: (path) => readFileSync(path, 'utf8'),
  writeFile: (path, content) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, 'utf8');
  },
  print: (text) => process.stdout.write(`${text}\n`),
  stateFile: join(tmpdir(), 'matrix-gauntlet', 'last.json'),
  puzzleFile: join(tmpdir(), 'matrix-gauntlet', 'puzzle.json'),
  svgFolder: join(tmpdir(), 'matrix-gauntlet', 'svg'),
  newSeed: () => randomInt(1, 2 ** 31),
  // Read only when asked: the skill's commands never need it.
  generatorVersion: () => (version ??= generatorVersionOf(readFileSync(BUNDLE))),
  now: () => Date.now(),
  poolFolder: join(REPOSITORY_ROOT, 'pool'),
});
