// The golden puzzles: one fixed seed per level. Their definitions are stored in test/golden/puzzles, so the golden
// SVGs in test/golden/svg change only when the renderer does, not when the generator draws something else.
import type { RenderedPuzzle } from '../../src/render/renderPuzzle.ts';

export interface GoldenPuzzle {
  readonly name: string;
  readonly level: number;
  readonly seed: number;
}

/** Seed 1 on every level but 10, which finds no puzzle within the time limit for seeds 1–4. */
const SEEDS = [1, 1, 1, 1, 1, 1, 1, 1, 1, 5];

const LEVEL_PUZZLES: readonly GoldenPuzzle[] = SEEDS.map((seed, index) => {
  const level = index + 1;
  return { name: `level-${String(level).padStart(2, '0')}`, level, seed };
});

/** Puzzles a check by eye found drawn wrong (M-01), kept so the fix stays. */
export const FIXTURE_PUZZLES: readonly GoldenPuzzle[] = [
  // Options C and G have 0 sectors: they must still show their dividing lines.
  { name: 'level-09-seed-15', level: 9, seed: 15 },
];

export const GOLDEN_PUZZLES: readonly GoldenPuzzle[] = [...LEVEL_PUZZLES, ...FIXTURE_PUZZLES];

/** Path below test/golden and text of every SVG of a rendered golden puzzle. */
export function goldenSvgFiles(name: string, rendered: RenderedPuzzle): Array<[path: string, svg: string]> {
  return [[`svg/${name}/matrix.svg`, rendered.matrix], ...rendered.options.map(({ letter, svg }): [string, string] => [`svg/${name}/option-${letter}.svg`, svg])];
}
