// What a rule needs drawn besides its elements (docs/drawing.md, "Place model"): the dividing line of side as
// sign, or the places of a set operation that fills empty places, shown by guide lines or faint dots.
import { GUIDE_COLOR } from './colors.ts';
import { STROKE_WIDTH } from './shapes.ts';
import { element, formatNumber, type SvgElement } from './svg.ts';
import type { Point, Separation } from '../scene.ts';

/** The side of every element depends on the dividing line, so it must not get lost among the outlines. */
const DIVIDING_LINE_WIDTH = STROKE_WIDTH.medium;
/** Guide lines only show where the places are; thin, so they stay behind the elements. */
const GUIDE_LINE_WIDTH = STROKE_WIDTH.thin;
/** Small enough never to be mistaken for a counted dot, which is at least MIN_DOT_RADIUS. */
const FAINT_DOT_RADIUS = 1.5;

const pointData = ([x, y]: Point): string => `${formatNumber(x)},${formatNumber(y)}`;

export function separationOf(separation: Separation): SvgElement {
  switch (separation.kind) {
    case 'line': {
      const { from: [x1, y1], to: [x2, y2] } = separation;
      return element('line', { x1, y1, x2, y2, stroke: GUIDE_COLOR, 'stroke-width': DIVIDING_LINE_WIDTH });
    }
    case 'guideLines':
      return element('path', {
        d: separation.lines.map(([from, to]) => `M${pointData(from)}L${pointData(to)}`).join(''),
        fill: 'none',
        stroke: GUIDE_COLOR,
        'stroke-width': GUIDE_LINE_WIDTH,
      });
    case 'faintDots':
      return element('g', { fill: GUIDE_COLOR }, separation.centers.map(([cx, cy]) => element('circle', { cx, cy, r: FAINT_DOT_RADIUS })));
  }
}
