// A puzzle definition as SVG text: the matrix and one SVG per option, drawn deterministically from the
// scene and the question alone, so the answer and the solution never reach the picture.
import { createHash } from 'node:crypto';
import type { PuzzleDefinition } from '../definition.ts';
import { FIELD_SIZE, drawField, frame, needsHalo } from './field.ts';
import { drawMatrix } from './matrix.ts';
import { spiralGapOf } from './shapes.ts';
import { haloFilter } from './halo.ts';
import { element, serialize, svgRoot } from './svg.ts';

export interface RenderedPuzzle {
  readonly matrix: string;
  readonly options: readonly { readonly letter: string; readonly svg: string }[];
}

const MATRIX_ID_PREFIX = 'm-';
const FIRST_LETTER = 'A'.charCodeAt(0);
/** Hex digits of the puzzle's hash in its ids: enough that two puzzles on one page practically never collide. */
const PUZZLE_ID_DIGITS = 8;

/**
 * The prefix of every id of the puzzle. `url(#…)` resolves to the first element with that id in the whole document,
 * so the chat or a preview page showing several puzzles needs ids unique per puzzle, not only per SVG; a hash of
 * the definition keeps them deterministic.
 */
export function puzzleIdPrefix(scene: PuzzleDefinition['scene'], question: PuzzleDefinition['question']): string {
  const hash = createHash('sha256').update(JSON.stringify({ scene, question })).digest('hex');
  return `p${hash.slice(0, PUZZLE_ID_DIGITS)}-`;
}

/** The gap between a spiral's turns, the same in every field and option of the puzzle. */
export function spiralGapOfScene(scene: PuzzleDefinition['scene']): number {
  return spiralGapOf([...scene.fields.flat(), ...scene.options].flatMap((picture) => picture ?? []));
}

export function renderPuzzle({ scene, question }: PuzzleDefinition): RenderedPuzzle {
  const spiralGap = spiralGapOfScene(scene);
  const puzzle = puzzleIdPrefix(scene, question);
  return {
    matrix: serialize(drawMatrix(scene, question, { idPrefix: `${puzzle}${MATRIX_ID_PREFIX}`, spiralGap })),
    options: scene.options.map((picture, index) => {
      const letter = String.fromCharCode(FIRST_LETTER + index);
      const idPrefix = `${puzzle}${letter.toLowerCase()}-`;
      const haloId = `${idPrefix}halo`;
      const field = drawField(picture, scene.separations, [0, 0], { idPrefix, spiralGap, haloId });
      const defs = needsHalo([picture]) ? [element('defs', {}, [haloFilter(haloId)])] : [];
      return { letter, svg: serialize(svgRoot(FIELD_SIZE, FIELD_SIZE, [...defs, { ...field, children: [...field.children, frame()] }])) };
    }),
  };
}
