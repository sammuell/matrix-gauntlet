// Rewrites the golden files: test/golden/ruleSets.json from the current rule sets, test/golden/outlines.json from
// the current outlines, and the golden SVGs from the stored golden puzzles. Run only when a rule set or a drawing is
// meant to change. A golden puzzle's definition is generated only when its file is missing: delete it to draw anew.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULE_SET_CASES, ruleSetFingerprint } from '../test/ruleSets.cases.ts';
import { outlineHashes } from '../test/render/shapeCases.ts';
import { GOLDEN_PUZZLES, goldenSvgFiles } from '../test/render/goldenPuzzles.ts';
import { fakeIo } from '../test/io.ts';
import { run } from '../src/gauntlet.ts';
import { readDefinition } from '../src/definition.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';

const GOLDEN = new URL('../test/golden/', import.meta.url);

function write(path: string, text: string): void {
  const file = fileURLToPath(new URL(path, GOLDEN));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

const golden = Object.fromEntries(RULE_SET_CASES.map((entry) => [entry.name, ruleSetFingerprint(entry)]));
write('ruleSets.json', `${JSON.stringify(golden, null, 2)}\n`);
write('outlines.json', `${JSON.stringify(outlineHashes(), null, 2)}\n`);

for (const { name, level, seed } of GOLDEN_PUZZLES) {
  const puzzleFile = `puzzles/${name}.json`;
  if (!existsSync(new URL(puzzleFile, GOLDEN))) {
    const io = fakeIo({});
    if (run(['generate', '--level', String(level), '--seed', String(seed)], io) !== 0) throw new Error(`No golden puzzle for ${name}: ${io.output}`);
    write(puzzleFile, io.output);
  }
  const definition = readDefinition(readFileSync(new URL(puzzleFile, GOLDEN), 'utf8'));
  if (typeof definition === 'string') throw new Error(`${puzzleFile}: ${definition}`);
  for (const [path, svg] of goldenSvgFiles(name, renderPuzzle(definition))) write(path, svg);
}
