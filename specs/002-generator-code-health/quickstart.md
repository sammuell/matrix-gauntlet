# Quickstart: Validate Generator Code Health

All commands in `tools/gauntlet`.

## 1. Baseline (once, on `main`, before the first change)

```powershell
node scripts/fingerprint.ts > $env:TEMP\fingerprint-before.txt
```

Expected: 100 lines `level seed hash`, levels 1–10, seeds 0–9. Takes a few minutes (60 s limit per run).

## 2. After every commit

```powershell
pnpm test
```

```powershell
node scripts/fingerprint.ts > $env:TEMP\fingerprint-after.txt
```

```powershell
Compare-Object (Get-Content $env:TEMP\fingerprint-before.txt) (Get-Content $env:TEMP\fingerprint-after.txt)
```

Expected: tests pass; `Compare-Object` prints nothing (SC-001, FR-001, FR-004).

## 3. At the end

```powershell
pnpm build
```

```powershell
pnpm gate
```

Expected: both pass; `gauntlet.mjs` recompiled with no change in behavior.

## 4. Spot checks

| Criterion | How |
|---|---|
| SC-003 no backlog IDs | the repository test for the ID pattern passes |
| SC-004 one place per check name | `rg OPTION_INDEPENDENT src` finds nothing |
| SC-005 level gating in one table | `rg "level (===\|>=\|<=\|<\|>) \d" src` finds nothing outside `generator/levels.ts` |
| FR-005 room module | `rg "from './scene.ts'" src/generator/blueprint.ts src/generator/draft.ts` imports no room function |
| SC-006 roadmap | `ROADMAP.md` marks items 4, 6, 10, 16, 17 done and keeps the open half of item 1 |
