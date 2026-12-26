# Implementation Plan: Countable Rays

**Branch**: `017-count-rays` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

Rays become something a count layer counts (0–8), next to shapes and dots, and a new carrier `rayStart` rotates them. Both reuse existing rules, so the solver and the website stay as they are and the puzzle definition only accepts new fill orders; the work is in the blueprint, the scene, the legibility limit and the explanation words. See [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript, run by Node 24, compiled to `gauntlet.mjs`

**Primary Dependencies**: none at run time; esbuild and tsc to build

**Storage**: N/A

**Testing**: `node --test`; `pnpm gate`; eye check on `pnpm preview`

**Target Platform**: command line, and the website through `matrix-gauntlet-tools`

**Project Type**: command line tool and library

**Performance Goals**: within the existing work budget and cutoff

**Constraints**: no existing check loosened; a seed may give another puzzle than before

**Scale/Scope**: about 10 source modules of `tools/gauntlet/src`

## Constitution Check

| Principle | Status |
|---|---|
| I Test-first | Pass: each step starts with a failing test; one unit test for `MIN_RAY_LENGTH`; no tally of random picks |
| II Clean code | Pass: one predicate for "stroke figure"; ray placement in a module of its own; no flag arguments |
| III Glossary | Pass with work: add "ray count" and "start ray"; extend "carrier" and "fill order" |
| IV Generator and verifier | Pass: rays are drawn only by `generate`; the rules are ones the solver supports |
| V Fair, legible | Pass: rays are offered only at legible sizes; open eye check of small rays on the preview |
| VI Levels | Pass: levels come from the catalog entries; `rayStart` takes those of `sectorStart` |

Re-checked after design: unchanged.

## Project Structure

```text
specs/017-count-rays/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/commands.md
└── tasks.md            # /speckit-tasks

tools/gauntlet/
├── src/
│   ├── rayPlaces.ts            # new: ray fill orders, scatter orders, rays shown
│   ├── legibility.ts           # MIN_RAY_LENGTH
│   ├── strokeFigures.ts        # the "stroke figure" predicate
│   ├── rules/axes.ts           # rayStart entries
│   ├── generator/              # carriers, blueprint, room, draft, scene, strokeElements, pins, solution
│   └── explanation/            # words and sentences for rays
├── test/
├── scripts/previewCases.ts
└── docs/                       # rules.md, drawing.md, verification.md
```

**Structure Decision**: the existing single project; one new module for ray placement.

## Build order

1. Count of rays alone in the whole field, fill order, 0–8 (spec story 1).
2. The other count families and arithmetic (story 2).
3. Ray rotation, alone and with a count (story 4).
4. Beside other layers, with the size limit (story 1, shared case).
5. Random rays (story 3).
6. Explanation words, docs, glossary, preview cases, eye check.

## Complexity Tracking

No violations.
