/** Entry point of the compiled gauntlet.mjs. */

import { randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { run } from './gauntlet.ts';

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
});
