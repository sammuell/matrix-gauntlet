// The 3×3 matrix: every shown field as drawField draws it, the "?" on the question field and hatching on
// the hidden field, each field framed.
import type { Position } from '../definition.ts';
import type { Point, Scene } from '../scene.ts';
import { GUIDE_COLOR, LINE_COLOR } from './colors.ts';
import { FIELD_SIZE, drawField, frame, needsHalo, type FieldContext } from './field.ts';
import { haloFilter } from './halo.ts';
import { element, svgRoot, type SvgElement } from './svg.ts';

const FIELDS_ACROSS = 3;
const MIDDLE = FIELD_SIZE / 2;

/**
 * The "?" as a fixed path around the middle of the field, about 40 px high: no font, so it looks the same in
 * every viewer and golden SVGs compare exactly. A hook (arc over the top, then down to the stem) and a dot.
 */
const QUESTION_HOOK = 'M-9,-9A9,9 0 1 1 6.4,-2.6L0,3V7';
const QUESTION_DOT: Point = [0, 15];
const QUESTION_STROKE = 5;
const QUESTION_DOT_RADIUS = 3.5;

/** Hatching of the hidden field: thin gray lines at 45°, 8 px apart; shapes are never hatched, so it cannot be mistaken for one. */
const HATCHING_SPACING = 8;
const HATCHING_ANGLE = 45;
const HATCHING_WIDTH = 1;

export function drawMatrix(scene: Scene, question: Position, matrixContext: Omit<FieldContext, 'haloId'>): SvgElement {
  const hatchingId = `${matrixContext.idPrefix}hatching`;
  const haloId = `${matrixContext.idPrefix}halo`;
  const context: FieldContext = { ...matrixContext, haloId };
  let hidden = false;
  const fields = scene.fields.flatMap((row, rowIndex) => row.map((picture, column) => {
    const index = rowIndex * FIELDS_ACROSS + column;
    const corner: Point = [column * FIELD_SIZE, rowIndex * FIELD_SIZE];
    const translate = `translate(${corner[0]} ${corner[1]})`;
    if (picture !== null) {
      const drawn = drawField(picture, scene.separations, corner, { ...context, idPrefix: `${context.idPrefix}${index}-` });
      return { ...drawn, children: [...drawn.children, frame()] };
    }
    if (rowIndex === question.row && column === question.column) return element('g', { transform: translate }, [questionMark(), frame()]);
    hidden = true;
    return element('g', { transform: translate }, [
      element('rect', { x: 0, y: 0, width: FIELD_SIZE, height: FIELD_SIZE, fill: `url(#${hatchingId})` }),
      frame(),
    ]);
  }));
  const size = FIELDS_ACROSS * FIELD_SIZE;
  const defs = [...(needsHalo(scene.fields.flat()) ? [haloFilter(haloId)] : []), ...(hidden ? [hatching(hatchingId)] : [])];
  return svgRoot(size, size, [...(defs.length > 0 ? [element('defs', {}, defs)] : []), ...fields]);
}

function questionMark(): SvgElement {
  const [cx, cy] = QUESTION_DOT;
  return element('g', { 'data-question': '', transform: `translate(${MIDDLE} ${MIDDLE})`, fill: LINE_COLOR }, [
    element('path', { d: QUESTION_HOOK, fill: 'none', stroke: LINE_COLOR, 'stroke-width': QUESTION_STROKE, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    element('circle', { cx, cy, r: QUESTION_DOT_RADIUS }),
  ]);
}

export function hatching(id: string): SvgElement {
  return element('pattern', {
    id, patternUnits: 'userSpaceOnUse', width: HATCHING_SPACING, height: HATCHING_SPACING, patternTransform: `rotate(${HATCHING_ANGLE})`,
  }, [element('line', { x1: 0, y1: 0, x2: 0, y2: HATCHING_SPACING, stroke: GUIDE_COLOR, 'stroke-width': HATCHING_WIDTH })]);
}
