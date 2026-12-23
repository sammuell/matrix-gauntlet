/** Structures arrange the layers instead of giving them a rule (docs/rules.md, "Structures"). */

import type { Level } from '../level.ts';

/** How the layers of a puzzle sit in a field. */
export type Arrangement = 'single' | 'separate' | 'bundle' | 'nesting' | 'overlay';

export interface Structure {
  readonly name: string;
  readonly level: Level;
}

/**
 * The structures that are a novelty on their level. The third layer of level X is not listed: every puzzle of that
 * level has three layers, so it is no choice; the novelty there is the layer with a rule of level VII–IX.
 */
export const STRUCTURES: readonly Structure[] = [
  { name: 'secondLayer', level: 3 },
  { name: 'differentDirections', level: 4 },
  { name: 'featureBundle', level: 4 },
  { name: 'nesting', level: 6 },
  { name: 'overlay', level: 7 },
];

/** The arrangements that may be drawn once unlocked, and the level that unlocks each. */
export const ARRANGEMENT_LEVELS: Readonly<Record<Exclude<Arrangement, 'single'>, Level>> = { separate: 3, bundle: 4, nesting: 6, overlay: 7 };

/** The arrangement a structure forces when it is the novelty; the others leave the arrangement to the draw. */
export const FORCED_ARRANGEMENT: Readonly<Record<string, Arrangement>> = {
  secondLayer: 'separate',
  featureBundle: 'bundle',
  nesting: 'nesting',
  overlay: 'overlay',
};

/** The most layers a puzzle has, the two ends of a spiral counted each: the options combine at most 3 features. */
export const MAX_LAYERS = 3;

/** A feature bundle carries two features, from level VI also three (2×2×2 options). */
export const THREE_FEATURE_BUNDLE_FROM_LEVEL: Level = 6;
