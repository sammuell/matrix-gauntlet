import { generate, GenerateFailure } from './src/generator/generate.ts';
import type { Level } from './src/levels.ts';
const level = Number(process.argv[2]) as Level;
const n = Number(process.argv[3] ?? 6);
for (let seed = 1; seed <= n; seed++) {
  const t = Date.now();
  let r = 'ok';
  try { generate({ level, seed }); } catch (e) { if (e instanceof GenerateFailure) r = 'FAIL ' + JSON.stringify([...e.failures]) + ' ' + e.blueprint?.layers.map((l) => l.rule + '@' + l.carrier).join(' | '); else throw e; }
  console.log(level, seed, r, Date.now() - t, 'ms');
}
