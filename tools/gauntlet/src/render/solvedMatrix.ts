// The solved matrix, shown only after the answer: every field drawn, the "?" field framed in the solution color and
// the hidden field hatched only along the inside of its frame, so its content stays free. It depends on the
// answer by design, so it is kept apart from renderPuzzle, which reads only scene and question.
import type { Position as DefinitionPosition, PuzzleDefinition } from '../definition.ts';
import type { SolvedFields } from '../generator/scene.ts';
import { ALL_POSITIONS, samePosition, type Position } from '../matrix.ts';
import { SOLUTION_COLOR } from './colors.ts';
import { FIELD_SIZE } from './field.ts';
import { drawMatrix, hatching } from './matrix.ts';
import { puzzleIdPrefix, spiralGapOfScene } from './renderPuzzle.ts';
import { element, serialize, type SvgElement } from './svg.ts';

const SOLVED_ID_PREFIX = 's-';
/** Twice the field frame: clearly a marking, still thinner than the gap to the nearest place. */
const SOLUTION_FRAME_WIDTH = 5;
/** Wide enough to read as hatching, narrow enough to leave the places near the frame free. */
const HATCHING_BAND_WIDTH = 8;

export function renderSolvedMatrix({ scene, question }: PuzzleDefinition, solvedFields: SolvedFields): string {
  const idPrefix = `${puzzleIdPrefix(scene, question)}${SOLVED_ID_PREFIX}`;
  const hatchingId = `${idPrefix}hatching`;
  const matrix = drawMatrix({ ...scene, fields: solvedFields }, question, { idPrefix, spiralGap: spiralGapOfScene(scene) });
  const hidden = hiddenPositions(scene, question);
  let fieldIndex = 0;
  const children = matrix.children.map((child) => {
    if (child.tag !== 'g') return child;
    const position = ALL_POSITIONS[fieldIndex];
    fieldIndex += 1;
    if (position === undefined) return child;
    if (isAt(position, question)) return withMarking(child, solutionFrame());
    if (hidden.some((other) => samePosition(other, position))) return withMarking(child, hatchingBand(hatchingId));
    return child;
  });
  const defs = hidden.length > 0 ? [element('defs', {}, [hatching(hatchingId)])] : [];
  return serialize({ ...matrix, children: [...defs, ...children] });
}

/** The fields the puzzle shows blank: the hidden fields, never the "?" field. */
function hiddenPositions(scene: PuzzleDefinition['scene'], question: DefinitionPosition): readonly Position[] {
  return ALL_POSITIONS.filter((position) => scene.fields[position.row]?.[position.column] === null && !isAt(position, question));
}

/** A definition's position is read from JSON, so it is compared by value, not typed as a matrix index. */
function isAt(position: Position, other: DefinitionPosition): boolean {
  return position.row === other.row && position.column === other.column;
}

function withMarking(field: SvgElement, marking: SvgElement): SvgElement {
  return { ...field, children: [...field.children, marking] };
}

export function solutionFrame(): SvgElement {
  return insetRect(SOLUTION_FRAME_WIDTH, { stroke: SOLUTION_COLOR, 'data-solution': '' });
}

function hatchingBand(hatchingId: string): SvgElement {
  return insetRect(HATCHING_BAND_WIDTH, { stroke: `url(#${hatchingId})`, 'data-hidden': '' });
}

/** A square stroke of the given width lying just inside the field's edge. */
function insetRect(width: number, attributes: Record<string, string>): SvgElement {
  const inset = width / 2;
  return element('rect', { x: inset, y: inset, width: FIELD_SIZE - width, height: FIELD_SIZE - width, fill: 'none', 'stroke-width': width, ...attributes });
}
