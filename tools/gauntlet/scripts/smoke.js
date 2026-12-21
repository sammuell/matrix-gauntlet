// Runs gauntlet.mjs verify on every fixture and compares the exit codes (valid/ 0, invalid/ 1, unsupported/ 2),
// then generate on every level with a fixed seed and a state file of its own, and render each puzzle generated,
// and finally export one puzzle, whose record must carry the hash of the compiled bundle as its generator version.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
// A seed that gives a puzzle on every level today; `pnpm gate` covers many seeds.
const SEED = '7';
const state = mkdtempSync(join(tmpdir(), 'gauntlet-smoke-'));
for (let level = 1; level <= 10; level++) {
  const result = spawnSync(process.execPath, [compiled, 'generate', '--level', String(level), '--seed', SEED, '--state', join(state, 'last.json')], { encoding: 'utf8' });
  if (result.status !== 0) {
    failures++;
    console.error(`generate --level ${level}: exit ${result.status}\n${result.stdout}${result.stderr}`);
    continue;
  }
  // The skill renders every puzzle it generates, so a puzzle that render cannot draw fails the smoke run too.
  const puzzle = join(state, `level-${level}.json`);
  writeFileSync(puzzle, result.stdout);
  const rendered = spawnSync(process.execPath, [compiled, 'render', puzzle], { encoding: 'utf8' });
  if (rendered.status === 0) continue;
  failures++;
  console.error(`render --level ${level}: exit ${rendered.status}\n${rendered.stdout}${rendered.stderr}`);
}
// The export hashes the bundle it runs from, so only the compiled file shows that reading itself works.
const pool = join(state, 'pool.jsonl');
const exported = spawnSync(process.execPath, [compiled, 'export', '--levels', '1', '--count', '1', '--first-seed', SEED, '--out', pool], { encoding: 'utf8' });
const lines = exported.status === 0 ? readFileSync(pool, 'utf8').trim().split('\n') : [];
if (lines.length !== 1 || !/^[0-9a-f]{64}$/.test(JSON.parse(lines[0]).generatorVersion)) {
  failures++;
  console.error(`export: exit ${exported.status}, ${lines.length} lines\n${exported.stdout}${exported.stderr}`);
}
rmSync(state, { recursive: true, force: true });
if (failures > 0) process.exit(1);
console.log('Smoke run passed');
