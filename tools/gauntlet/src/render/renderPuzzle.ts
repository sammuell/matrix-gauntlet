// A puzzle definition as SVG text: the matrix and one SVG per option, drawn deterministically from the
// scene and the question alone, so the answer and the solution never reach the picture.
import type { PuzzleDefinition } from '../definition.ts';
import { FIELD_SIZE, drawField, frame } from './field.ts';
import { drawMatrix } from './matrix.ts';
import { spiralGapOf } from './shapes.ts';
import { serialize, svgRoot } from './svg.ts';

export interface RenderedPuzzle {
  readonly matrix: string;
  readonly options: readonly { readonly letter: string; readonly svg: string }[];
}

const MATRIX_ID_PREFIX = 'm-';
const FIRST_LETTER = 'A'.charCodeAt(0);

export function renderPuzzle({ scene, question }: PuzzleDefinition): RenderedPuzzle {
  const pictures = [...scene.fields.flat(), ...scene.options].flatMap((picture) => picture ?? []);
  const spiralGap = spiralGapOf(pictures);
  return {
    matrix: serialize(drawMatrix(scene, question, { idPrefix: MATRIX_ID_PREFIX, spiralGap })),
    options: scene.options.map((picture, index) => {
      const letter = String.fromCharCode(FIRST_LETTER + index);
      const field = drawField(picture, scene.separations, [0, 0], { idPrefix: `${letter.toLowerCase()}-`, spiralGap });
      return { letter, svg: serialize(svgRoot(FIELD_SIZE, FIELD_SIZE, [{ ...field, children: [...field.children, frame()] }])) };
    }),
  };
}
