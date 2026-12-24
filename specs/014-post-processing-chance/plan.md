# Implementation Plan: Post-Processing and Offset Draws, Erasure Rename

**Branch**: `014-post-processing-chance` (not created yet; the work tree is on `main`) | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

Three changes to the generator: whether a rule is post-processed (25%) and whether an arithmetic rule has offset 0 (50%) become draws of their own, after family and carrier; arithmetic is drawn only as sum, the two differences and the absolute difference; the set operation "difference" is renamed to "erasure". The verifier, the format numbers and all weights stay. Design in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript (strict), Node 24 runs `.ts` directly
**Primary Dependencies**: none at run time; esbuild and `tsc` for the build
**Storage**: none changed; the website's database is truncated and refilled by the user
**Testing**: `node --test` (`pnpm test`), generator gate (`pnpm gate`)
**Target Platform**: the skill's `gauntlet.mjs`; the website imports the package
**Project Type**: command line tool and library in `tools/gauntlet`
**Performance Goals**: every gate seed within the time limit, as today
**Constraints**: same seed, same puzzle on every machine
**Scale/Scope**: about 10 source files, plus tests, fixtures and docs

## Constitution Check

| Principle | How the plan meets it | Result |
|---|---|---|
| I. Test-First | Each draw change starts with a failing test on a pure function with a fixed random source; the rename relies on existing tests and fixtures (pure rename). No distribution tests; shares are measured once. | Pass |
| II. Clean Code | The variant draw gets one small module; both chances are named constants there; no flag arguments. | Pass |
| III. Glossary, American English | "erasure" and "offset" get glossary entries; "difference" keeps its arithmetic meaning. | Pass |
| IV. Program generates, verifier guards | Verifier unchanged; `gauntlet.mjs` rebuilt, not edited. | Pass |
| V. Fair, legible puzzles | No check changes; dropped arithmetic forms stay counter-rules. | Pass |
| VI. Levels are an indication | No level or difficulty changes. | Pass |
| Technical constraints | Format numbers stay: the shape of the definition and of the solution block does not change, only names inside them. Determinism holds. | Pass |

Re-checked after design: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/014-post-processing-chance/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/rule-names.md
├── quickstart.md
└── tasks.md          # by /speckit-tasks
```

### Source Code

```text
tools/gauntlet/
├── src/generator/variants.ts      # new: the draw among the variants of one family and carrier
├── src/generator/blueprint.ts     # drawLayer uses it
├── src/generator/candidates.ts    # only the four arithmetic forms are candidates
├── src/rules/sets.ts, axes.ts     # erasure names
├── src/explanation/setSentences.ts
├── test/                          # new variants test; renamed strings and two fixtures
├── docs/, README.md
CLAUDE.md                          # glossary
.claude/skills/matrix-gauntlet/gauntlet.mjs   # rebuilt
```

**Structure Decision**: the existing package; one new module.

## Order of work

One commit each, in the order of the spec's priorities:

1. The glossary entries, the two doc fixes and the spec documents.
2. Post-processing draw.
3. Offset draw and the four arithmetic forms.
4. Erasure rename.
5. Docs, `pnpm build`, `pnpm gate`, one-off measurement of the shares.

`pnpm build` runs before any commit that changes `gauntlet.mjs`.

## Complexity Tracking

No violations.
