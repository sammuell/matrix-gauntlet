// Runs gauntlet.mjs verify on every fixture and compares the exit codes:
// valid/ 0, invalid/ 1, unsupported/ 2.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const compiled = join(root, '..', '..', '.claude', 'skills', 'matrix-gauntlet', 'gauntlet.mjs');
const expected = { valid: 0, invalid: 1, unsupported: 2 };

let failures = 0;
for (const [folder, code] of Object.entries(expected)) {
  const directory = join(root, 'test', 'fixtures', folder);
  for (const name of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
    const result = spawnSync(process.execPath, [compiled, 'verify', join(directory, name)], { encoding: 'utf8' });
    if (result.status === code) continue;
    failures++;
    console.error(`${folder}/${name}: expected exit ${code}, got ${result.status}\n${result.stdout}${result.stderr}`);
  }
}
if (failures > 0) process.exit(1);
console.log('Smoke run passed');
