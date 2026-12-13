import { runChecks } from './src/checks/index.ts';
import { drawBlueprint } from './src/generator/blueprint.ts';
import { drawFeatures, drawOptions, withSolutionOnly } from './src/generator/draft.ts';
import { randomFrom } from './src/generator/random.ts';
const level = Number(process.argv[2]) as 7;
const random = randomFrom(Number(process.argv[3]));
const msgs = new Map<string, number>();
const start = Date.now();
for (let b = 0; b < 6; b++) {
  const bp = drawBlueprint({ level, seed: 1 }, random);
  console.log(bp.layers.map((l) => l.rule + '@' + l.carrier).join(' | '), bp.arrangement, bp.question, bp.hidden);
  for (let v = 0; v < 3; v++) {
    const f = drawFeatures(random, bp); if (!f) continue;
    const d = withSolutionOnly(bp, f, null);
    for (let o = 0; o < 3; o++) {
      const op = drawOptions(random, d); if (!op) { console.log('no options'); break; }
      const t = Date.now();
      const fs = runChecks({ ...d, options: op.options, answer: op.answer }, 1).filter((x) => x.severity === 'error');
      console.log('  checks', Date.now() - t, 'ms', fs.map((x) => x.message.slice(0, 110)));
    }
  }
}
console.log('total', Date.now() - start);
