# Implementation Plan: Puzzle Pool Export

**Branch**: `005-puzzle-pool-export` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Slice 1 of "Website MVP". The renderer already exists (`render`, reads scene and question only) and option order is
already shuffled by `generate`. The slice adds three things, each its own commit:

1. The pnpm workspace moves to the repository root; `tools/gauntlet` stays a package with its own scripts.
2. A library entry `tools/gauntlet/src/index.ts`: `generate`, `renderPuzzle`, `poolRecordOf`, `readDefinition` and
   their types, so a future `apps/web` imports functions instead of calling the CLI.
3. A new command `gauntlet.mjs export`: levels, count per level, first seed, output file. It generates seed by seed,
   writes one pool record per verified puzzle as one JSON line, and prints a report per level. The generator version
   is the SHA-256 of the running `gauntlet.mjs` itself (clarification of 2026-12-21).

Legibility at phone width is not checked here; it moves to the real page in slice 2.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24 running `.ts` directly for tests and scripts

**Primary Dependencies**: none at runtime; dev-only `typescript`, `esbuild`, `@types/node` (unchanged)

**Storage**: files: JSON Lines output of `export`, gitignored; no database in this slice

**Testing**: `node --test` in `tools/gauntlet`; smoke run of the compiled bundle

**Target Platform**: the maintainer's machine (export), any Node 24 (library consumers)

**Project Type**: library + CLI inside a pnpm workspace

**Performance Goals**: none; the export runs offline and the work budget of `generate` bounds every seed

**Constraints**: `gauntlet.mjs` runs with Node alone; deterministic output for equal arguments and version; the work
budget and cutoff of `generate` apply unchanged per seed

**Scale/Scope**: stock of a few hundred to a few thousand records per export; one record about 20–60 KB

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Test-first | Every step starts with a failing `node --test` test: record builder, export loop (injected generate and Io), version hashing, workspace resolution test. No distribution tests. | Pass |
| II. Clean code | `export` follows the existing command pattern (`Command`, `Io`); record building is a pure function apart from the loop; limits (`MAX_FAILED_SEEDS`) are named constants in their one home. No flag arguments. | Pass |
| III. Glossary | New concepts used in prose outside one module: *pool*, *pool record*, *stock*, *generator version*, *export*. They get glossary entries in `CLAUDE.md` before the docs and skill use them. | Pass (task) |
| IV. Program generates, verifier guards | Records come only from `generate`; SVGs only from `renderPuzzle(definition)`, which takes scene and question, never the answer. `gauntlet.mjs` rebuilt by `pnpm build`, never by hand. | Pass |
| V. Fair, legible | Every record passed the verifier inside `generate`. The answer and solution block live only in the private part of the record. | Pass |
| VI. Levels are an indication | Records store level, novelty and difficulty as separate columns; nothing in the export hard-wires a level beyond reading the arguments. | Pass |
| Technical constraints | No runtime dependency added; `format` stored in each record, unchanged definition shape; determinism kept (fresh state per puzzle). | Pass |
| Workflow | `pnpm test` before every commit; `pnpm build` for the bundle change; one commit per step. | Pass |

No violations. Complexity tracking stays empty.

**Re-check after Phase 1 design**: still passes. The contracts keep the answer out of the public fields (V), add no
runtime dependency (technical constraints), and name the glossary entries to add (III).

## Project Structure

### Documentation (this feature)

```text
specs/005-puzzle-pool-export/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── export-command.md
│   ├── pool-record.md
│   └── library-entry.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
package.json                     # new: private workspace root, no dependencies
pnpm-workspace.yaml              # moved from tools/gauntlet; lists tools/gauntlet (apps/* added in slice 2)
pnpm-lock.yaml                   # moved to the root by pnpm install
.gitignore                       # + pool/ (export output)
tools/gauntlet/
├── package.json                 # + "exports": { ".": "./src/index.ts" }
├── src/
│   ├── index.ts                 # new: library entry
│   ├── pool/
│   │   ├── poolRecord.ts        # new: PoolRecord type and poolRecordOf(generated, version)
│   │   ├── exportPool.ts        # new: the loop over levels and seeds, failure limit, report
│   │   └── generatorVersion.ts  # new: version from bundle bytes
│   ├── exportCommand.ts         # new: argument parsing, writes the file, prints the report
│   ├── gauntlet.ts              # + export in COMMANDS
│   ├── io.ts                    # + generatorVersion(), now() for the report, poolFolder on Io
│   └── main.ts                  # Io.generatorVersion hashes the running file
└── test/
    ├── pool/                    # new: poolRecord, exportPool, generatorVersion tests
    ├── exportCommand.test.ts    # new
    └── workspace.test.ts        # new: the library entry resolves by package name
```

**Structure Decision**: the generator stays where it is (`tools/gauntlet`); the pool code gets its own folder
`src/pool/` beside `render/` and `generator/`. The workspace root moves up so `apps/web` can join in slice 2.

## Complexity Tracking

None.
