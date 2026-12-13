/** Entry point of the compiled gauntlet.mjs. */

import { readFileSync, writeFileSync } from 'node:fs';
import { run } from './gauntlet.ts';

process.exitCode = run(process.argv.slice(2), {
  readFile: (path) => readFileSync(path, 'utf8'),
  writeFile: (path, content) => writeFileSync(path, content, 'utf8'),
  print: (text) => process.stdout.write(`${text}\n`),
});
