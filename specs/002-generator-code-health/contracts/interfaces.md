# Contracts: Generator Code Health, Low-Hanging Fruit

## External (unchanged)

The CLI `gauntlet.mjs` (`generate`, `render`, `verify`, `level`, …), its arguments, its printed output and the puzzle
definition format do not change. For any `--level` and `--seed` with a fresh `--state`, `generate` prints the same
text before and after this feature. The failure message of `generate` keeps its wording.

## Internal (changed)

```ts
// src/checks/types.ts
export type CheckDependency = 'matrix' | 'options' | 'scene';
export interface Check {
  readonly name: CheckName;
  /** The smallest part of the draft whose redraw can change the outcome. */
  readonly dependsOn: CheckDependency;
  run(context: CheckContext): readonly Finding[];
}

// src/generator/generate.ts
export const STAGES = ['values', 'options', 'search'] as const;
export type Stage = (typeof STAGES)[number];
export class GenerateFailure extends Error {
  readonly seed: number;
  readonly blueprint: Blueprint | null;
  readonly stageFailures: ReadonlyMap<Stage, number>;
  readonly checkFailures: ReadonlyMap<CheckName, number>;
  /** Top key of both maps summed per key: what the CLI prints as "most frequent failure". */
  readonly mostFrequentFailure: Stage | CheckName | null;
  /** Stages and checks summed per key: the one place they add up. */
  failureCounts(): ReadonlyMap<Stage | CheckName, number>;
}

// src/generator/random.ts
export function sceneSeedOf(seed: number): number;

// src/optional.ts
export function definedOnly<T extends object>(fields: T): { [K in keyof T]?: Exclude<T[K], undefined> };
export function mapDefined<T, R>(value: T | undefined, convert: (present: T) => R): R | undefined;

// src/generator/levels.ts
export interface LevelDraw { /* as today */ readonly sameDirection: boolean }
```

Callers of `GenerateFailure.failures` move to `stageFailures` and `checkFailures`; `src/generateCommand.ts` moves from `mostFrequentCheck` to `mostFrequentFailure`.
