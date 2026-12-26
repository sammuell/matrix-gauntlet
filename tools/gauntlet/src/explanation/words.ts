/** The words for the identifiers of a solution block; another language is another set of these tables. */

import type { SpiralEnd } from '../model.ts';

/** What a rule runs on, as the label of its layer names it. */
export const PROPERTY_WORDS: Readonly<Record<string, string>> = {
  type: 'shape',
  fill: 'fill',
  lineStyle: 'line style',
  strokeWidth: 'line thickness',
  size: 'size',
  count: 'number of elements',
  sectors: 'filled sectors',
  sectorStart: 'first filled sector',
  rayStart: 'start ray',
  corners: 'number of corners',
  rotation: 'direction',
  position: 'position',
  spiral: 'number of strokes',
  places: 'positions',
  symbols: 'symbols',
  sides: 'sides',
};

export const DOT_COUNT_WORDS = 'number of dots';
export const RAY_COUNT_WORDS = 'number of rays';

/** A spiral layer is named by the end that changes. */
export const END_WORDS: Readonly<Record<SpiralEnd, string>> = { inner: 'inner end', outer: 'outer end' };

export const SHAPE_WORDS: Readonly<Record<string, string>> = {
  circle: 'circle', teardrop: 'teardrop', lens: 'lens', triangle: 'triangle', square: 'square', pentagon: 'pentagon',
  hexagon: 'hexagon', heptagon: 'heptagon', octagon: 'octagon', arrow: 'arrow', dart: 'dart', dot: 'dot', stroke: 'line',
};

export const SHAPE_PLURALS: Readonly<Record<string, string>> = {
  circle: 'circles', teardrop: 'teardrops', lens: 'lenses', triangle: 'triangles', square: 'squares', pentagon: 'pentagons',
  hexagon: 'hexagons', heptagon: 'heptagons', octagon: 'octagons', arrow: 'arrows', dart: 'darts', dot: 'dots', stroke: 'lines',
};

export const FILL_WORDS: Readonly<Record<string, string>> = { black: 'black', white: 'white', gray: 'gray' };

export const LINE_STYLE_WORDS: Readonly<Record<string, string>> = {
  solid: 'solid', longDash: 'long dashes', shortDash: 'short dashes', dotted: 'dotted', dashDot: 'dash-dot', wavy: 'wavy', zigzag: 'zigzag',
};

export const EMPTY_WORD = 'empty';

/** By grade, from 1. */
export const SIZE_WORDS: readonly string[] = ['tiny', 'small', 'medium', 'large'];
export const STROKE_WIDTH_WORDS: readonly string[] = ['thin', 'medium', 'thick'];

/** By rotation step of 45° clockwise from tip up. */
export const DIRECTION_WORDS: readonly string[] = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'];
/** By place of the ring of 8, clockwise from the top. */
export const PLACE_WORDS: readonly string[] = ['top', 'top right', 'right', 'bottom right', 'bottom', 'bottom left', 'left', 'top left'];

/** By scope and line number from 1: a diagonal wraps around, so its fields name it. */
export const DIAGONAL_WORDS: Readonly<Record<'diagonal' | 'antiDiagonal', readonly string[]>> = {
  diagonal: [
    'the diagonal from top left to bottom right',
    'the diagonal through the top middle, middle right and bottom left fields',
    'the diagonal through the top right, middle left and bottom middle fields',
  ],
  antiDiagonal: [
    'the diagonal from top right to bottom left',
    'the diagonal through the top middle, middle left and bottom right fields',
    'the diagonal through the top left, middle right and bottom middle fields',
  ],
};

export const NOISE_SENTENCES: Readonly<Record<string, string>> = {
  rotationPerShape: 'The direction of the shapes changes randomly and **carries no rule**.',
  rotationPerField: 'The direction of the shapes changes from field to field at random and **carries no rule**.',
  size: 'The size changes randomly and **carries no rule**.',
  type: 'The shape changes randomly and **carries no rule**.',
  sectorPosition: 'Where the filled sectors start is random and **carries no rule**.',
  lineStyle: 'The line style changes randomly and **carries no rule**.',
  countPlaces: 'Where the elements sit is random and **carries no rule**.',
};
