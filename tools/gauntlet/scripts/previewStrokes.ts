// The stroke page of the preview: every stroke of each stroke layout alone, all together and in mixed figures, drawn
// from hand-made scenes. A check by eye that each stroke reads as shown or absent (testing scope: legibility by eye).
import { generate } from '../src/generator/generate.ts';
import { parsePins } from '../src/generator/pins.ts';
import { solutionBlock } from '../src/generator/solution.ts';
import { strokeElements } from '../src/generator/strokeElements.ts';
import { layoutOf, STROKE_LAYOUT_NAMES, type StrokeLayoutName } from '../src/layouts.ts';
import { layerMatricesOf } from '../src/render/layerMatrices.ts';
import { renderPuzzle } from '../src/render/renderPuzzle.ts';
import type { Picture, Scene } from '../src/scene.ts';
import type { PreviewCase, PreviewSection } from './previewPage.ts';

const FIELD = { x: 5, y: 5, width: 90, height: 90 } as const;
const QUESTION = { row: 2, column: 2 } as const;

function figure(name: StrokeLayoutName, indexes: readonly number[]): Picture {
  return strokeElements({ region: 'whole', box: FIELD }, layoutOf(name), indexes);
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

/** The operators with the level each appears on. */
const OPERATORS = [['or', 5], ['and', 5], ['xor', 6], ['firstErasedBySecond', 6], ['secondErasedByFirst', 6]] as const;
const DIRECTIONS = ['row', 'column'] as const;
const OPTION_LETTERS = 'ABCDEFGH';

/** Ten generated puzzles of one layout to solve by eye, and apart from them their solutions. */
function puzzleSections(layout: StrokeLayoutName): readonly PreviewSection[] {
  const puzzles = DIRECTIONS.flatMap((direction) => OPERATORS.map(([op, level], index) => {
    const layer = `setOperation(op=${op})/${direction}@places:${layout}`;
    const seed = index + DIRECTIONS.indexOf(direction) * OPERATORS.length;
    return { op, direction, ...generate({ level, seed, pins: parsePins({ layers: [layer] }) }) };
  }));
  const cases = puzzles.map(({ puzzle, scene }, index) => ({ title: `Puzzle ${index + 1}`, rendered: renderPuzzle({ scene, question: puzzle.question }) }));
  const answers = puzzles.map(({ puzzle, op, direction }, index) => `${index + 1}: ${OPTION_LETTERS[puzzle.answer]} (${op}, by ${direction})`).join(' · ');
  return [{ title: `Puzzles on ${layout}`, cases }, { title: `Solutions on ${layout}`, cases: [], note: answers }];
}

/** The three combinations of a stroke overlay; the directions change from puzzle to puzzle. */
const OVERLAYS = [
  ['latin(orientation=rising)/matrix', 'latin(orientation=falling)/matrix'],
  ['latin(orientation=rising)/matrix', 'constant/row'],
  ['constant/row', 'constant/column'],
  ['latin(orientation=falling)/matrix', 'constant/column'],
] as const;
const PUZZLES_PER_LAYOUT = 10;

/** Ten overlays of one layout to solve by eye, and apart from them each one's letter and two layers. */
function overlaySections(layout: StrokeLayoutName): readonly PreviewSection[] {
  const puzzles = Array.from({ length: PUZZLES_PER_LAYOUT }, (_unused, seed) => {
    const layers = OVERLAYS[seed % OVERLAYS.length]!.map((rule) => `${rule}@places:${layout}`);
    return generate({ level: 9, seed, pins: parsePins({ layers }) });
  });
  const cases = puzzles.map(({ puzzle, scene }, index) => ({ title: `Overlay ${index + 1}`, rendered: renderPuzzle({ scene, question: puzzle.question }) }));
  const answers = puzzles.map((generated, index) => ({
    title: `Overlay ${index + 1}: ${OPTION_LETTERS[generated.puzzle.answer]}`,
    rendered: { drawings: layerMatricesOf(solutionBlock(generated)) },
  }));
  return [{ title: `Overlays on ${layout}`, cases }, { title: `Overlay solutions on ${layout}`, cases: answers }];
}

export function strokePuzzleSections(): readonly PreviewSection[] {
  return [...STROKE_LAYOUT_NAMES.flatMap(puzzleSections), ...STROKE_LAYOUT_NAMES.flatMap(overlaySections)];
}

export function strokeSection(): PreviewSection {
  return { title: 'Stroke figures', cases: STROKE_LAYOUT_NAMES.map(strokeCase) };
}
