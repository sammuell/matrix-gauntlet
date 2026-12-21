---

description: "Task list for Puzzle Pool Export"
---

# Tasks: Puzzle Pool Export

**Input**: Design documents from `specs/005-puzzle-pool-export/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (pool-record.md, export-command.md,
library-entry.md), quickstart.md

**Tests**: Required. The constitution (principle I) makes every change test-first: each implementation task has a
test task before it that must fail first. The workspace move (T001–T004) is a rename of files and relies on the
existing tests and the smoke run.

**Organization**: one phase per user story, in priority order. Each phase is its own commit (or a few); run
`pnpm test` in `tools/gauntlet` before every commit, `pnpm build` before committing a changed `gauntlet.mjs`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Paths are relative to the repository root; tool code lives in `tools/gauntlet/`

---

## Phase 1: Setup (Workspace at the Repository Root)

**Purpose**: Move the workspace root up so the export, the library entry and later `apps/web` live in one
workspace (plan, "Structure Decision"; research §5).

- [X] T001 Create branch `005-puzzle-pool-export` from `main` and commit the spec kit documents of `specs/005-puzzle-pool-export/` and the "Website MVP" section of `ROADMAP.md` as the first commit
- [X] T002 Move `tools/gauntlet/pnpm-workspace.yaml` to `pnpm-workspace.yaml` at the root with `packages: [tools/gauntlet]` and the `allowBuilds` setting kept; add a private root `package.json` with `packageManager` copied from `tools/gauntlet/package.json` and no dependencies
- [X] T003 Run `pnpm install` at the root so `pnpm-lock.yaml` moves to the root; delete `tools/gauntlet/pnpm-lock.yaml`; add `pool/` to `.gitignore`
- [X] T004 Run `pnpm build` in `tools/gauntlet` and confirm type check, tests, compile and smoke run pass unchanged (spec US3 scenario 2, SC-004); commit

---

## Phase 2: Foundational (Io Additions)

**Purpose**: The export needs a generator version, a clock for the report and a default output folder, all injected
through `Io` so tests stay deterministic (research §1, §2). Blocks US1.

- [X] T005 Write failing tests in `tools/gauntlet/test/pool/generatorVersion.test.ts`: `generatorVersionOf(bytes)` returns 64 lowercase hex digits, equal bytes give equal versions, one changed byte gives a different version (data-model.md, "Generator version")
- [X] T006 Implement `generatorVersionOf` in `tools/gauntlet/src/pool/generatorVersion.ts` (SHA-256 hex of the bytes)
- [X] T007 Extend `Io` in `tools/gauntlet/src/io.ts` with `generatorVersion(): string`, `now(): number` (ms, only for the report) and `poolFolder: string`; give `fakeIo` in `tools/gauntlet/test/io.ts` a fixed version, a clock the test can advance, and `pool` as folder
- [X] T008 Wire the real `Io` in `tools/gauntlet/src/main.ts`: `generatorVersion` reads `process.argv[1]` once and returns `generatorVersionOf` of its bytes, `now` is `Date.now`, `poolFolder` is `pool` beside `.claude` (the repository root, found from the bundle's own path); run `pnpm test`, commit

**Checkpoint**: version, clock and folder injectable; nothing uses them yet.

---

## Phase 3: User Story 1 - Export a stock of puzzles per level (Priority: P1) 🎯 MVP

**Goal**: `gauntlet.mjs export` writes one pool record per verified puzzle as JSON Lines and prints a report per
level (contracts/export-command.md).

**Independent Test**: export 5 puzzles for each of levels I, V and X; every line holds every field of
contracts/pool-record.md, and regenerating each record's level and seed gives the same puzzle.

### Tests for User Story 1 ⚠️

> Write these tests first and see them fail.

- [X] T009 [P] [US1] Write failing tests in `tools/gauntlet/test/pool/poolRecord.test.ts` for `poolRecordOf(generated, version)` on a generated puzzle of a fixed level and seed: identity `PoolRecord.level`, `PoolRecord.seed`, `PoolRecord.generatorVersion`; definition `PoolRecord.format` equals `DEFINITION_FORMAT`, `PoolRecord.scene`, `PoolRecord.question`; picking columns `PoolRecord.novelty`, `PoolRecord.difficulty` equals `solution.difficulty.total`, `PoolRecord.fieldClass`, `PoolRecord.hasHiddenField`, `PoolRecord.hasNoise`; `PoolRecord.answer` is an index into `PoolRecord.optionSvgs`; `PoolRecord.blueprint` and `PoolRecord.solution` present; keys in the order of contracts/pool-record.md (data-model.md, "Pool record", validation rules)
- [X] T010 [P] [US1] Write failing tests in `tools/gauntlet/test/pool/exportPool.test.ts` for `exportPool(request, deps)` with an injected generate: seeds run from the first seed upward per level with a fresh state; a `GenerateFailure` is counted by its ending and the next seed follows; the count per level is reached; a level stops short after `MAX_FAILED_SEEDS` failures; records come in level order, then seed order; the report per level holds records, seeds, failures by ending and time from `Io.now` (data-model.md, "Export"; research §3)
- [X] T011 [P] [US1] Write failing tests in `tools/gauntlet/test/exportCommand.test.ts` with `fakeIo`: usage error and exit 1 for missing `--levels` or `--count`, a bad range, a count below 1; `--levels 5` and `--levels 1-10` both parse; default `--out` is `pool/export-<12 hex of version>.jsonl`; the written file is one JSON line per record; the report lines match contracts/export-command.md; exit 0 when complete, 2 when a level stopped short
- [X] T012 [US1] Write a failing test in `tools/gauntlet/test/pool/exportPool.test.ts` with the real generate: two exports with equal arguments give identical output (FR-007), and every record of a small export (levels 1, 5, 10, count 2) equals `poolRecordOf` of a fresh `generate` for its level and seed (SC-002)

### Implementation for User Story 1

- [X] T013 [US1] Implement `PoolRecord` and `poolRecordOf` in `tools/gauntlet/src/pool/poolRecord.ts`: fields as cited in T009, SVGs from `renderPuzzle({ scene, question })`; make T009 pass
- [X] T014 [US1] Implement `exportPool` and `MAX_FAILED_SEEDS = 50` in `tools/gauntlet/src/pool/exportPool.ts`: the loop of T010, returning records and a report per level; make T010 and T012 pass
- [X] T015 [US1] Implement `exportCommand` in `tools/gauntlet/src/exportCommand.ts` following the pattern of `renderCommand.ts` and register `export` in `COMMANDS` in `tools/gauntlet/src/gauntlet.ts`; make T011 pass
- [X] T016 [US1] Add `export` to the command table of `tools/gauntlet/README.md` so `test/repository.test.ts` passes
- [X] T017 [US1] Extend `tools/gauntlet/scripts/smoke.js`: run `export --levels 1 --count 1` into a temp folder and check exit 0 and one parseable line; run `pnpm build`; commit

**Checkpoint**: the export works from the compiled bundle; quickstart steps 2 and 3 pass.

---

## Phase 4: User Story 2 - The SVGs give nothing away (Priority: P1)

**Goal**: prove that the public fields of a record never depend on the answer (contracts/pool-record.md,
"Guarantees").

**Independent Test**: stored SVGs equal `renderPuzzle` of the stored definition; one puzzle with two answers gives
equal SVGs.

### Tests for User Story 2 ⚠️

- [X] T018 [P] [US2] Write tests in `tools/gauntlet/test/pool/poolRecord.test.ts`: `PoolRecord.matrixSvg` and `PoolRecord.optionSvgs` equal `renderPuzzle({ scene, question })` of the same record (data-model.md, "Pool record", validation rules); a generated puzzle copied with a different `answer` gives a record whose fields other than `answer`, `blueprint` and `solution` are equal (SC-003)
- [X] T019 [P] [US2] Write a test in `tools/gauntlet/test/pool/poolRecord.test.ts` that every id and attribute value in the option SVGs is built only from the puzzle hash and the option letter (acceptance scenario 3)

### Implementation for User Story 2

- [X] T020 [US2] If T018 or T019 fails, fix `tools/gauntlet/src/pool/poolRecord.ts` (never `renderPuzzle`'s input, which has no answer, constitution IV); otherwise commit the tests as the guard

**Checkpoint**: the record format is safe to serve; the public/private split holds by test.

---

## Phase 5: User Story 3 - The generator is a package the web can use (Priority: P2)

**Goal**: a second package imports `generate`, `renderPuzzle` and `poolRecordOf` by package name
(contracts/library-entry.md).

**Independent Test**: `workspace.test.ts` imports the entry by package name and renders a puzzle; the smoke run of
`gauntlet.mjs` is unchanged.

### Tests for User Story 3 ⚠️

- [X] T021 [US3] Write a failing test in `tools/gauntlet/test/workspace.test.ts`: `import('matrix-gauntlet-tools')` exposes exactly the names of contracts/library-entry.md, and `poolRecordOf(generate({ level, seed }), version)` works through it

### Implementation for User Story 3

- [X] T022 [US3] Create `tools/gauntlet/src/index.ts` re-exporting the names of contracts/library-entry.md, with no side effects on import
- [X] T023 [US3] Add `"exports": { ".": "./src/index.ts" }` to `tools/gauntlet/package.json` so the package resolves itself by name; make T021 pass; run `pnpm build`; commit

**Checkpoint**: all three stories work; `apps/web` can join the workspace in slice 2.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T024 [P] Add glossary entries to `CLAUDE.md` for *pool*, *pool record*, *stock*, *generator version* and *export*, then use them in `tools/gauntlet/README.md` (constitution III)
- [X] T025 Run quickstart.md steps 1–4 and fix what fails, in the files the failing step names
- [X] T026 Mark slice 1 done in "Website MVP" in `ROADMAP.md`; run `pnpm test`; commit

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: after Setup; blocks US1.
- **US1 (Phase 3)**: after Phase 2.
- **US2 (Phase 4)**: after T013 (needs `poolRecordOf`); independent of the command (T015).
- **US3 (Phase 5)**: after T013 (exports `poolRecordOf`); independent of US2.
- **Polish (Phase 6)**: after all stories.

### Within Each User Story

- Tests first, failing; then the smallest implementation; refactor with tests green.
- `poolRecord` before `exportPool` before `exportCommand`.

### Parallel Opportunities

- T009, T010, T011: different test files.
- T018, T019: both in `poolRecord.test.ts`, written together.
- After T013: US2 (T018–T020) and US3 (T021–T023) can run side by side.
- T024 alongside T025.

---

## Parallel Example: User Story 1

```text
Task: "Failing tests for poolRecordOf in tools/gauntlet/test/pool/poolRecord.test.ts"
Task: "Failing tests for exportPool in tools/gauntlet/test/pool/exportPool.test.ts"
Task: "Failing tests for exportCommand in tools/gauntlet/test/exportCommand.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 and 2.
2. Phase 3: the export runs and writes reproducible records.
3. **Stop and validate**: quickstart steps 2 and 3.

### Incremental Delivery

1. Setup + Foundational → workspace at the root, version and clock injectable.
2. US1 → export works.
3. US2 → no-leak guarantee under test.
4. US3 → library entry for slice 2.
5. Polish → glossary, quickstart, roadmap.

---

## Notes

- [P] tasks = different files, no dependencies.
- Never edit `gauntlet.mjs` by hand; `pnpm build` writes it.
- Export output in `pool/` is never committed.

---

## Phase 7: Convergence

- [X] T027 Update the header comment of `tools/gauntlet/scripts/smoke.js` so it also names the export of one puzzle from the compiled bundle per Constitution II (partial)
