# Implementation Plan: Shapes Turn About Their Circumcircle

**Branch**: `012-circumcircle-shapes` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

Draw every shape and spiral around the center of its circumcircle, make the triangle isosceles with a 50° tip,
set the dart's notch to 0.3 r, divide the triangle into 3 and 6 by corners and side middles,
Definition format and website stay as they are. Details: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript (strict), Node 24

**Primary Dependencies**: none at run time; esbuild for the bundle

**Storage**: none

**Testing**: `node --test`, golden outlines and SVGs, `pnpm gate`, legibility by eye on `pnpm preview`

**Target Platform**: Node (skill and export)

**Project Type**: CLI library

**Performance Goals**: none new

**Constraints**: deterministic per seed and generator version

**Scale/Scope**: renderer (2 modules), a few constants and comments, docs, skill

## Constitution Check

| Principle | Status |
|---|---|
| I Test-first | Pass: each step starts with a failing test; goldens rewritten only for the wanted drawing change |
| II Clean code | Pass: shift code and `circumcenter()` removed; one spiral construction; named constants |
| III Glossary | Pass: entry "directional shape" updated |
| IV Program generates, verifier guards | Pass: bundle rebuilt, never edited; `render` input unchanged |
| V Fair, legible puzzles | Pass: limits checked by eye, raised where needed |
| VI Levels are an indication | Pass: no level logic touched |
| Technical constraints | Pass: definition shape and format unchanged |

Re-check after design: unchanged, no violations.

## Project Structure

```text
tools/gauntlet/
├── src/render/shapes.ts      # placement, triangle, dart, spiral
├── src/render/sectors.ts     # boundaries of a division
├── src/{legibility,difficulty}.ts, src/generator/pools.ts   # comments, limits if needed
├── scripts/previewCases.ts, previewShapes.ts                # by-eye cases
├── test/                     # render tests, goldens, fixtures
└── docs/drawing.md, docs/rules.md, README.md
.claude/skills/matrix-gauntlet/ # rebuilt gauntlet.mjs, references/drawing.md
CLAUDE.md                       # glossary
```

**Structure Decision**: existing layout; no new module.

## Order of steps (one commit each)

1. Placement about the circumcircle center; `circumcenter()` removed (goldens).
2. Spiral construction from side lines, still with the equilateral triangle (goldens).
3. Isosceles triangle and triangle sector boundaries (goldens).
4. Dart notch (goldens).
5. Legibility check by eye, limits, `pnpm gate`.
6. Docs, glossary, skill, rebuilt bundle.

## Complexity Tracking

No violations.
