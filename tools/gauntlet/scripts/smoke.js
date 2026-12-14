// Runs gauntlet.mjs verify on every fixture and compares the exit codes (valid/ 0, invalid/ 1, unsupported/ 2),
// then generate on every level with a fixed seed and a state file of its own.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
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
// A seed that gives a puzzle on every level today; the gate test covers many seeds.
const SEED = '7';
const state = mkdtempSync(join(tmpdir(), 'gauntlet-smoke-'));
for (let level = 1; level <= 10; level++) {
  const result = spawnSync(process.execPath, [compiled, 'generate', '--level', String(level), '--seed', SEED, '--state', join(state, 'last.json')], { encoding: 'utf8' });
  if (result.status === 0) continue;
  failures++;
  console.error(`generate --level ${level}: exit ${result.status}\n${result.stdout}${result.stderr}`);
}
rmSync(state, { recursive: true, force: true });
if (failures > 0) process.exit(1);
console.log('Smoke run passed');
