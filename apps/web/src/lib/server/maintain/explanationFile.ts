/** The explanation file (contracts/explanation-file.md): written by `schedule`, read back by `explanations`. */

import type { Day } from '../clock.ts';
import type { OptionSvg } from '../store/store.ts';

export interface ExplanationEntry {
  readonly position: number;
  readonly puzzleId: number;
  readonly level: number;
  readonly matrixSvg: string;
  readonly optionSvgs: readonly OptionSvg[];
  readonly solutionLetter: string;
  readonly solution: unknown;
  readonly explanation: string;
}

export interface ExplanationFile {
  readonly sets: readonly { readonly day: Day; readonly puzzles: readonly ExplanationEntry[] }[];
}
