// Writes preview-renderer.html (the golden puzzles and one section per change of plans/svg-renderer.md) and preview-spirals.html
// (every spiral case, apart so each page stays quick to open), at full size, light and dark, drawn by render. Open them
// in a browser to check by eye; the pages check nothing themselves beyond flagging a case whose seed no longer shows
// its change.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDefinition } from '../src/definition.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';
import { GOLDEN_PUZZLES } from '../test/render/goldenPuzzles.ts';
import { CASE_SECTIONS, previewSectionOf, SPIRAL_CASE_SECTION } from './previewCases.ts';
import { directionalShapesSection, outerEndSection, triangleSection, triangleSpiralSection, twoEndSection } from './previewShapes.ts';
import { outerEndPuzzlesSection, twoEndPuzzlesSection } from './previewSpirals.ts';
import { previewPage, type PreviewSection } from './previewPage.ts';
import { strokePuzzleSections, strokeSection } from './previewStrokes.ts';


function goldenSection(): PreviewSection {
  return {
    title: 'Golden puzzles',
    cases: GOLDEN_PUZZLES.map(({ name, level, seed }) => {
      const definition = readDefinition(readFileSync(new URL(`../test/golden/puzzles/${name}.json`, import.meta.url), 'utf8'));
      return { title: `Level ${level}, seed ${seed}`, rendered: typeof definition === 'string' ? definition : renderPuzzle(definition) };
    }),
  };
}

function writePage(file: string, title: string, sections: readonly PreviewSection[]): void {
  const output = new URL(`../${file}`, import.meta.url);
  writeFileSync(output, previewPage(title, sections));
  console.log(`Wrote ${fileURLToPath(output)}`);
}

writePage('preview-renderer.html', 'Matrix Gauntlet renderer preview', [strokeSection(), ...strokePuzzleSections(), goldenSection(), directionalShapesSection(), triangleSection(), ...CASE_SECTIONS.map(previewSectionOf)]);
writePage('preview-spirals.html', 'Matrix Gauntlet spiral preview', [outerEndSection(), outerEndPuzzlesSection(), twoEndSection(), twoEndPuzzlesSection(), triangleSpiralSection(), previewSectionOf(SPIRAL_CASE_SECTION)]);
