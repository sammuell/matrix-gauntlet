/** Entry point of the compiled verify.mjs. */

import { readFileSync, writeFileSync } from 'node:fs';
import { main } from './cli.ts';

process.exitCode = main(process.argv.slice(2), {
  readFile: (path) => readFileSync(path, 'utf8'),
  writeFile: (path, content) => writeFileSync(path, content, 'utf8'),
  print: (text) => process.stdout.write(`${text}\n`),
});
