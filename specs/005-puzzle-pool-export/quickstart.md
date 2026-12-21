# Quickstart: Puzzle Pool Export

Validation scenarios for slice 1. Commands run in PowerShell from the repository root unless noted.

## Prerequisites

- Node 24, pnpm as in `tools/gauntlet/package.json`.
- `pnpm install` at the repository root (the workspace root after this slice).

## 1. Workspace and existing behavior (US3)

```powershell
pnpm install
```

```powershell
pnpm --dir tools/gauntlet build
```

Expected: type check, tests, compile and smoke run pass; `workspace.test.ts` imports the entry by package name.

## 2. Export a small stock (US1)

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs export --levels 1-10 --count 5 --first-seed 0
```

Expected: `pool/export-<version>.jsonl` with 50 lines, a report line per level, exit 0. Every line parses and holds
every field of [contracts/pool-record.md](contracts/pool-record.md).

## 3. Determinism and reproduction (US1, SC-002)

Run step 2 twice to different `--out` files and compare them:

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs export --levels 5 --count 5 --out pool/a.jsonl
```

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs export --levels 5 --count 5 --out pool/b.jsonl
```

```powershell
(Get-FileHash pool/a.jsonl).Hash -eq (Get-FileHash pool/b.jsonl).Hash
```

Expected: `True`. The automated test also regenerates each record's seed and compares the puzzle.

## 4. Nothing gives the answer away (US2, SC-003)

Covered by tests: stored SVGs equal `renderPuzzle` of the stored definition; one puzzle rendered with two answers
gives equal SVGs.

