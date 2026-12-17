// Writes preview.html: the golden puzzles at full size, light and dark, drawn by render. Open it in a browser to
// check by eye; the page checks nothing itself.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDefinition } from '../src/definition.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';
import { GOLDEN_PUZZLES } from '../test/render/goldenPuzzles.ts';
import { previewPage, type PreviewSection } from './previewPage.ts';

const OUTPUT = new URL('../preview.html', import.meta.url);

function goldenSection(): PreviewSection {
  return {
    title: 'Golden puzzles',
    cases: GOLDEN_PUZZLES.map(({ name, level, seed }) => {
      const definition = readDefinition(readFileSync(new URL(`../test/golden/puzzles/${name}.json`, import.meta.url), 'utf8'));
      return { title: `Level ${level}, seed ${seed}`, rendered: typeof definition === 'string' ? definition : renderPuzzle(definition) };
    }),
  };
}

writeFileSync(OUTPUT, previewPage('Matrix Gauntlet renderer preview', [goldenSection()]));
console.log(`Wrote ${fileURLToPath(OUTPUT)}`);
