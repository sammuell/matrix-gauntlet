# Implementation Plan: Generator Code Health, Low-Hanging Fruit

**Branch**: `002-generator-code-health` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-generator-code-health/spec.md`

## Summary

Six roadmap items from "Generator code health" that change no draw: checks declare what they depend on (item 1,
typing half), the failure report splits stage and check keys (16), level gating becomes one table and two inline
values get names (6), the room math and field geometry leave `scene.ts` (4), small leftovers go (10), and backlog
IDs leave comments (17). A new `scripts/fingerprint.ts` proves for 100 level/seed pairs that output is identical
after each commit. Details: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.8, strict, `exactOptionalPropertyTypes`; Node 24 runs `.ts` directly

**Primary Dependencies**: none at runtime; dev: esbuild, typescript, `@types/node`

**Storage**: N/A (puzzle definition format unchanged)

**Testing**: `node --test` (`pnpm test`), `pnpm build`, `pnpm gate`; manual `node scripts/fingerprint.ts` before/after

**Target Platform**: Node CLI `.claude/skills/matrix-gauntlet/gauntlet.mjs`

**Project Type**: CLI tool (generator, verifier, renderer) inside a Claude skill

**Performance Goals**: `pnpm test` within 10% of today's run time (SC-002); generator speed unchanged

**Constraints**: byte-identical output per level and seed (FR-001); deterministic per seed; no new distribution tests

**Scale/Scope**: about 15 source files: `checks/types.ts`, every check module (one field each), `checks/index.ts`,
`generator/generate.ts`, `generator/levels.ts`, `generator/blueprint.ts`, `generator/draft.ts`,
`generator/random.ts`, `generator/scene.ts`, new `generator/room.ts`, new `generator/fieldGeometry.ts`, new
`optional.ts`, `generator/pins.ts`, `model.ts`, `generateCommand.ts`; about 47 comment edits; `ROADMAP.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Test-First | Red tests first for `dependsOn`, split failure maps, `sameDirection`, `sceneSeedOf`, `definedOnly`, the no-backlog-ID rule; moves (item 4) and comment edits rely on existing tests plus the fingerprint, as the principle allows for pure renames | Pass |
| II. Clean Code | Removes a hand-kept name list (G5), magic numbers (G25), a forwarding function and duplicated spreads (G5), mid-file imports; splits a 650-line module (G30); level gating as data | Pass |
| III. Glossary | New names use glossary terms. `Stage` becomes a type name, so "stage" (one of blueprint, values, options, search: the part of a draft the generator draws again) gets a glossary entry in `CLAUDE.md` first, in the item 16 commit. "Room" and "field geometry" are already used in the roadmap; "room" gets an entry with item 4 | Pass, with two glossary entries |
| IV. Program generates, verifier guards | No change to rules or draws; `gauntlet.mjs` rebuilt only via `pnpm build` | Pass |
| V. Fair, legible puzzles | Output identical, so fairness and legibility unchanged | Pass |
| VI. Levels are an indication | Gating moves into one replaceable table in `levels.ts`; `fitsDirection` stops hard-wiring level III | Pass (advances it) |
| Technical constraint: determinism, `format` | Same seed, same puzzle (fingerprint); format unchanged | Pass |
| Quality gates | `pnpm test` before each commit; `pnpm build` before committing `gauntlet.mjs`; `pnpm gate` at the end; no golden rewrite | Pass |

Re-check after Phase 1: unchanged. One point noted, not a violation: `everyCase` reads the options but keeps
`dependsOn: 'matrix'` to preserve today's retry flow; the field is defined as "what can change the outcome", and a
why-comment records it (research R2).

## Project Structure

### Documentation (this feature)

```text
specs/002-generator-code-health/
├── plan.md              # This file
├── research.md          # Decisions R1–R7 and commit order
├── data-model.md        # Changed in-code shapes
├── quickstart.md        # Fingerprint and gate validation
├── contracts/
│   └── interfaces.md    # CLI unchanged; changed TS interfaces
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
tools/gauntlet/
├── scripts/
│   └── fingerprint.ts           # new: hash of generate output per level and seed
├── src/
│   ├── optional.ts              # new: definedOnly
│   ├── model.ts                 # definedOnly
│   ├── generateCommand.ts       # definedOnly, failure maps
│   ├── checks/
│   │   ├── types.ts             # Check.dependsOn
│   │   ├── index.ts             # matrix-dependent checks derived
│   │   └── *.ts                 # one dependsOn per check; backlog IDs out
│   └── generator/
│       ├── generate.ts          # STAGES, split failures, sceneSeedOf
│       ├── levels.ts            # LEVELS table, sameDirection
│       ├── blueprint.ts         # imports, fitsDirection, comments, room imports
│       ├── draft.ts             # EQUAL_DIFFICULTY_TIE_CHANCE, room imports
│       ├── random.ts            # sceneSeedOf
│       ├── pins.ts              # definedOnly
│       ├── fieldGeometry.ts     # new: boxes, places, radii
│       ├── room.ts              # new: Room and room math
│       └── scene.ts             # drawing only; nominalName gone
└── test/
    ├── levels.test.ts           # new
    ├── optional.test.ts         # new
    ├── generate.test.ts         # split failures, dependsOn retry
    ├── checks-a.test.ts         # every check declares dependsOn
    ├── repository.test.ts       # no backlog IDs
    └── scene.test.ts            # import from room.ts
ROADMAP.md                       # items marked done
```

**Structure Decision**: single existing project `tools/gauntlet`; two new generator modules and one tiny shared
module, no new folders.

## Complexity Tracking

No violations to justify.
