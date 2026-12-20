# Implementation Plan: Arrow Shapes

**Branch**: `001-arrow-shape` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-arrow-shape/spec.md`

## Summary

Add two directional shapes, the arrow and the dart, that the generator draws as type values,
base figures and turning figures. Make the directional shapes an explicit list (teardrop, arrow,
dart, triangle) instead of deriving them from rotation counts, so pentagon and heptagon stop
turning and, in a nesting, only the inner figure turns. A turning triangle adds 0.5 difficulty,
recorded in the puzzle definition so `difficulty` and `verify` see it. The renderer switches from
corner counts to shape names so shapes off the corner scale can be drawn. Details:
[research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.8, strict; Node 24 runs `.ts` directly for tests

**Primary Dependencies**: none at runtime; dev: esbuild (bundles `gauntlet.mjs`), typescript, `@types/node`

**Storage**: files: puzzle definition JSON (`os.tmpdir()/matrix-gauntlet/puzzle.json`), fixtures and golden files in `tools/gauntlet/test`

**Testing**: `node --test` (`pnpm test`), `pnpm build` (type check, tests, compile, smoke), `pnpm gate` (~2 min), `pnpm preview` for checks by eye

**Target Platform**: Node CLI `.claude/skills/matrix-gauntlet/gauntlet.mjs`, run by the skill on Windows, macOS, Linux

**Project Type**: CLI tool (generator, verifier, renderer) inside a Claude skill

**Performance Goals**: `generate` finds a verified puzzle within its 10 s limit on every level; the gate's share of passing seeds does not drop (SC-003)

**Constraints**: deterministic per seed; puzzle definition `format` 1 stays readable; legibility limits only in `src/legibility.ts`; no distribution tests (testing scope)

**Scale/Scope**: 2 new shapes; about 10 source modules touched (`pools.ts`, `scene.ts`, `blueprint.ts`, `legibility.ts`, `difficulty.ts`, `model.ts`, `render/shapes.ts`, `render/field.ts`, `generator/draft.ts`, `checks/legibility.ts`), plus docs, skill and golden files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Test-First | Every step below starts with a failing test; the render refactor (step 4) is a pure rename on the existing outline tests; legibility by eye on the preview, one unit test per limit | Pass |
| II. Clean Code | Directional shapes become a list (data), not a derivation; new limits are named constants in `legibility.ts`; `distinctRotations` and `OUTER_ORIENTED_SHAPES` are removed once unused; no flag arguments | Pass |
| III. Glossary | "directional shape" added before code; code names follow (`DIRECTIONAL_SHAPES`); "arrow", "dart" used everywhere | Pass |
| IV. Program generates, verifier guards | Shapes come only from the generator; the skill gets one wording line, computes nothing; `gauntlet.mjs` only via `pnpm build`; `render` still reads only `scene` and `question` | Pass |
| V. Fair, legible puzzles | Minimum radius per new shape; runtime `legibility` check covers them; no sector fill, outer figure or spiral on them | Pass |
| VI. Levels are an indication | No new level, novelty or level number; the triangle cost is a difficulty part, not gating | Pass |
| Technical constraint: `format` bump | New optional feature field `shapes` (R6). Format stays 1: old definitions stay valid with the same meaning, as with `sectorFill` and `placement` before. Justified below | Pass, justified |
| Quality gates | `pnpm test` before every commit; `pnpm build` before committing `gauntlet.mjs`; `pnpm gate` after generator steps; golden rewrite once, reviewed | Pass |

Re-check after Phase 1: unchanged; data-model and contracts add no violation.

## Project Structure

### Documentation (this feature)

```text
specs/001-arrow-shape/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R11
├── data-model.md        # Phase 1: shapes, lists, definition field, difficulty part
├── quickstart.md        # Phase 1: how to check the feature end to end
├── contracts/
│   └── cli.md           # Phase 1: what changes in generate, render, difficulty, verify output
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
tools/gauntlet/
├── src/
│   ├── generator/
│   │   ├── pools.ts         # BASE_SHAPES + arrow, dart; DIRECTIONAL_SHAPES list; distinctRotations removed
│   │   ├── scene.ts         # DIRECTIONAL_SHAPES use; outer figure never turns; writes rotation `shapes`
│   │   ├── blueprint.ts     # sector shapes without arrow, dart
│   │   └── draft.ts         # carries `shapes` into the definition
│   ├── render/
│   │   ├── shapes.ts        # ShapeType by name; arrow and dart outlines
│   │   └── field.ts         # name check instead of corner count
│   ├── legibility.ts        # MIN_ARROW_RADIUS, MIN_DART_RADIUS, maxSectorPieces 0
│   ├── difficulty.ts        # TRIANGLE_DIRECTION_DIFFICULTY part
│   └── model.ts             # optional feature field `shapes`
├── test/                    # one test file per touched module, fixtures, golden files
├── scripts/previewCases.ts  # arrow and dart cases next to triangle and teardrop
├── docs/drawing.md, docs/rules.md, README.md
.claude/skills/matrix-gauntlet/
├── SKILL.md                 # direction wording for directional shapes
└── gauntlet.mjs             # rebuilt by pnpm build
CLAUDE.md                    # glossary: directional shape (done)
ROADMAP.md                   # shapes line removed when done
```

**Structure Decision**: single existing project `tools/gauntlet`; no new modules. Each step below
is its own commit (constitution: each step of a plan is its own commit).

## Steps

1. **Rename** `ORIENTED_SHAPES` → `DIRECTIONAL_SHAPES`, comments and `docs/drawing.md` (R11). Pure
   rename on the existing tests.
2. **Explicit directional list** (R1, R2): red tests: a rotating puzzle never draws pentagon or
   heptagon; a nesting with rotation noise keeps the outer figure's rotation 0; teardrop and
   triangle still turn. Then the list, `outerShapesOf` without rotation filter, `applyNoise` skips
   the outer figure; remove `distinctRotations`, `OUTER_ORIENTED_SHAPES`.
3. **Triangle difficulty** (R6): red tests: `model` reads `shapes`; `puzzleDifficulty` adds
   0.5 once for a rotation feature listing `triangle`, 0 for teardrop and without the field; the
   generator writes `shapes`. Then the code; README "Puzzle format" and difficulty table.
4. **Render by name** (R3): pure refactor of `ShapeType`; existing outline tests stay green.
5. **Arrow and dart outlines** (R4): red tests: closed path, tip at the top, every point within
   r, 8 rotations give 8 different outlines, every line style and stroke width draws. Then
   geometry; preview cases next to triangle and teardrop.
6. **Legibility** (R5): red tests, one per limit: minimum radius of arrow and dart; no sector
   division; not an outer shape. Tune the numbers on `pnpm preview` by eye, light and dark.
7. **Into the pools** (R7, R10): red tests: type carrier, type noise, base figure and rotation
   can draw arrow and dart (by list content, not by counting draws); `DIRECTIONAL_SHAPES` is
   exactly the 4 names. Then `BASE_SHAPES`; SKILL.md direction line; `docs/rules.md`.
7a. **Black-only small arrow and dart** (R5 amendment, FR-007a): by-eye render of black arrow and
   dart at 6, 7, 8, 10, 12 px, 8 directions, thin and medium; lower limit 7 px for both (picked
   2026-12-20). Red tests:
   black arrow and dart legible below the fill limits, down to the new limit; white and gray not;
   a figure with a fill rule or fill noise, or in an overlaid layer, keeps the fill limits; the
   generator picks black for a small arrow or dart. Then `legibility.ts`, the generator,
   `docs/drawing.md`.
8. **Golden and gate** (R9): `scripts/writeGolden.ts`, review the diff, `pnpm gate`,
   `pnpm build`; ROADMAP line removed.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Definition gains a field without a `format` bump | `difficulty` and `verify` must see whether a triangle turns | A bump to 2 would make every stored format-1 definition unreadable by `render`, for an optional field old definitions don't need |
