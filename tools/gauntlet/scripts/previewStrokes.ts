// The stroke page of the preview: every stroke of each stroke layout alone, all together and in mixed figures, drawn
// from hand-made scenes. A check by eye that each stroke reads as shown or absent (testing scope: legibility by eye).
import { strokeElements } from '../src/generator/strokeElements.ts';
import { layoutOf, STROKE_LAYOUT_NAMES, type StrokeLayoutName } from '../src/layouts.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';
import type { Picture, Scene } from '../src/scene.ts';
import type { PreviewCase, PreviewSection } from './previewPage.ts';

const FIELD = { x: 5, y: 5, width: 90, height: 90 } as const;
const QUESTION = { row: 2, column: 2 } as const;

function figure(name: StrokeLayoutName, indexes: readonly number[]): Picture {
  return strokeElements('whole', FIELD, layoutOf(name), indexes);
}

/** Nothing, all, then mixes: every other stroke, the halves, and all but one. */
function mixes(size: number): readonly (readonly number[])[] {
  const all = Array.from({ length: size }, (_unused, index) => index);
  return [
    [], all,
    all.filter((index) => index % 2 === 0), all.filter((index) => index % 2 === 1),
    all.slice(0, size / 2), all.slice(size / 2),
    all.slice(1), all.slice(0, -1),
  ];
}

/** The mixes in the matrix, each stroke alone in the options. */
function strokeCase(name: StrokeLayoutName): PreviewCase {
  const { size } = layoutOf(name);
  const figures = mixes(size).map((indexes) => figure(name, indexes));
  const fields = [0, 1, 2].map((row) => [0, 1, 2].map((column): Picture | null => figures[row * 3 + column] ?? null));
  const options = Array.from({ length: size }, (_unused, index) => figure(name, [index]));
  const scene = { fields, options, separations: [] } as unknown as Scene;
  return { title: name, rendered: renderPuzzle({ scene, question: QUESTION }), text: 'Matrix: empty, all, every other stroke (twice), each half (twice), all but one (twice). Options: each stroke alone.' };
}

export function strokeSection(): PreviewSection {
  return { title: 'Stroke figures', cases: STROKE_LAYOUT_NAMES.map(strokeCase) };
}
