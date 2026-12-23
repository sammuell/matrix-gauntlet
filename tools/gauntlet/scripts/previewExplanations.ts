// Writes preview-explanations.html: for each sample case the solved matrix and the explanation the website would show, in the
// light and the dark theme. The maintainer reads it before a big export; the page checks nothing itself.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { explanationOf } from '../src/explanation/explanation.ts';
import { generate } from '../src/generator/generate.ts';
import { solutionBlock } from '../src/generator/solution.ts';
import { renderSolvedMatrix } from '../src/render/solvedMatrix.ts';
import { SAMPLE_CASES, type SampleCase } from './explanationCases.ts';
import { previewPage, type PreviewCase } from './previewPage.ts';

const OUTPUT = new URL('../preview-explanations.html', import.meta.url);

function previewCase(request: SampleCase): PreviewCase {
  const generated = generate(request);
  const { puzzle, scene, solvedFields } = generated;
  return {
    title: `Level ${request.level}, seed ${request.seed}`,
    rendered: { matrix: renderSolvedMatrix({ scene, question: puzzle.question }, solvedFields), options: [] },
    text: explanationOf(solutionBlock(generated)),
  };
}

writeFileSync(OUTPUT, previewPage('Matrix Gauntlet explanations', [{ title: 'Solved matrix and explanation', cases: SAMPLE_CASES.map(previewCase) }]));
console.log(`Wrote ${fileURLToPath(OUTPUT)}`);
