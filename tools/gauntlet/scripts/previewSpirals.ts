// Generated puzzles of the pinned spiral variants for the preview page, so a maintainer can solve a sample of each by
// eye before the generator draws them: the picture, the solution and the explanation.
import { optionLetter } from '../src/checks/types.ts';
import { explanationOf } from '../src/explanation/explanation.ts';
import { generate } from '../src/generator/generate.ts';
import { parsePins } from '../src/generator/pins.ts';
import { solutionBlock } from '../src/generator/solution.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';
import type { PreviewCase, PreviewSection } from './previewPage.ts';
import { OUTER_END_VARIANTS, TWO_END_VARIANTS, type Variant } from './spiralVariants.ts';

const SEEDS = Array.from({ length: 10 }, (_unused, index) => index + 1);

function puzzleCase({ name, level, layers }: Variant, seed: number): PreviewCase {
  const title = `${name}, seed ${seed}`;
  try {
    const generated = generate({ level, seed, pins: parsePins({ layers }) });
    const { puzzle, scene } = generated;
    const text = `Solution: ${optionLetter(puzzle.answer)}\n${explanationOf(solutionBlock(generated))}`;
    return { title, rendered: renderPuzzle({ scene, question: puzzle.question }), text };
  } catch (error) {
    return { title, rendered: (error as Error).message };
  }
}

const casesOf = (variants: readonly Variant[]): readonly PreviewCase[] => variants.flatMap((variant) => SEEDS.map((seed) => puzzleCase(variant, seed)));

export function twoEndPuzzlesSection(): PreviewSection {
  return {
    title: 'Pinned puzzles with a two-ended spiral',
    note: 'Ten seeds of the easier and of the harder form. Each must have exactly one correct option, both ends must be readable in every field, also at phone width, and the explanation names each end.',
    cases: casesOf(TWO_END_VARIANTS),
  };
}

export function outerEndPuzzlesSection(): PreviewSection {
  return {
    title: 'Pinned puzzles with a changing outer end',
    note: 'Ten seeds of each form. Each must have exactly one correct option, and the inner end must stay put while the outer end reads in every field, also at phone width.',
    cases: casesOf(OUTER_END_VARIANTS),
  };
}
