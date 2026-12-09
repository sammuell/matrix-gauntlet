/** Example puzzles shared by several tests. */

import { BOTTOM_RIGHT, nominal, ordinal, placeset, type RawPuzzle } from './helpers.ts';

const COLOURS = ['outline', 'grey', 'white'];

/**
 * The puzzle from 2026-12-09 (level VII): three places above and three below a line.
 * Field 3 = field 1 ∪ field 2, then top and bottom swapped; the colour is latin.
 * Places: 0-2 top left/middle/right, 3-5 bottom left/middle/right.
 * The number of circles also follows c = a + b - 1, because the two fields always share one place.
 * Options as in the picture: A 3 grey at the wrong places, E the solution.
 */
export function orFlipPuzzle(options: RawPuzzle['options'] = OR_FLIP_OPTIONS): RawPuzzle {
  return {
    level: 7,
    anchor: 'horizontalLine',
    features: [
      placeset('circles', 'halves6', 'setOperation(op=or,post=mirrorTopBottom)/row', [
        [[0, 4], [1, 4, 5], [1, 2, 3, 4]],
        [[2, 3], [0, 3], [0, 3, 5]],
        [[1, 5], [0, 1], [2, 3, 4]],
      ]),
      nominal('colour', COLOURS, 'latin/row', [
        ['outline', 'grey', 'white'],
        ['grey', 'white', 'outline'],
        ['white', 'outline', 'grey'],
      ]),
    ],
    hidden: [],
    question: BOTTOM_RIGHT,
    options,
    answer: 4,
  };
}

export const OR_FLIP_OPTIONS: RawPuzzle['options'] = [
  { circles: [0, 1, 5], colour: 'grey' },
  { circles: [2, 3, 4], colour: 'outline' },
  { circles: [2, 3], colour: 'grey' },
  { circles: [2, 3], colour: 'outline' },
  { circles: [2, 3, 4], colour: 'grey' },
  { circles: [0, 1, 5], colour: 'outline' },
];

/** The same puzzle without option A, so counting and colour alone find the solution. */
export const OR_FLIP_OPTIONS_WITHOUT_BLOCKER: RawPuzzle['options'] = [
  { circles: [0, 5], colour: 'grey' },
  ...OR_FLIP_OPTIONS.slice(1),
];

/**
 * A valid level IV puzzle that passes every check: count + 1 per row from a free start (4 values in
 * the options, it has the higher rule level), fill latin per column (2 values). Answer: 3, white.
 */
export function validLevel4(): RawPuzzle {
  const counts = [3, 2, 4, 1];
  const fills = ['grey', 'white'];
  return {
    level: 4,
    anchor: 'frame',
    features: [
      ordinal('count', 1, 9, 'progression(start=free,step=1)/row', [
        [2, 3, 4],
        [5, 6, 7],
        [1, 2, 3],
      ]),
      nominal('fill', ['black', 'white', 'grey'], 'latin/column', [
        ['black', 'white', 'grey'],
        ['white', 'grey', 'black'],
        ['grey', 'black', 'white'],
      ]),
    ],
    hidden: [],
    question: BOTTOM_RIGHT,
    options: fills.flatMap((fill) => counts.map((count) => ({ count, fill }))),
    answer: 4,
  };
}

/** Count + 1 in every row, from a free start (level IV). */
export function countPuzzle(): RawPuzzle {
  return {
    level: 4,
    anchor: 'frame',
    features: [
      ordinal('count', 1, 9, 'progression(start=free,step=1)/row', [
        [1, 2, 3],
        [4, 5, 6],
        [2, 3, 4],
      ]),
    ],
    hidden: [],
    question: BOTTOM_RIGHT,
    options: [{ count: 3 }, { count: 5 }, { count: 4 }, { count: 6 }],
    answer: 2,
  };
}
