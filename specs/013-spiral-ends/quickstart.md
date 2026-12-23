# Quickstart: validate Spiral Ends

In `tools/gauntlet` (Node 24, pnpm). Shapes and fields: [contracts/definition-and-pins.md](contracts/definition-and-pins.md), [data-model.md](data-model.md).

## 1. Tests and build

```powershell
pnpm test
```

```powershell
pnpm build
```

```powershell
pnpm gate
```

Expected: all green; every gate level passes, and no seed ends by the cutoff (SC-004).

## 2. Pinned variants (SC-001, SC-002)

Outer end:

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs generate --level 2 --seed 1 --layer "progression(across=1,down=1)/matrix@spiral:outer"
```

Two ends:

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs generate --level 4 --seed 1 --layer "progression(across=1,down=1)/matrix@spiral:inner" --layer "progression(start=free,step=-1)/row@spiral:outer"
```

Run each of the five forms (outer ±1, outer free start, outer ±2, two ends easier, two ends harder) for 10 seeds through the preview page. Expected: exactly one correct option; both ends readable in every field, also at phone width; the explanation names each changing end.

## 3. Legibility preview (FR-011)

```powershell
pnpm preview
```

Expected: a section with outer-end and two-ended spirals for every spiral shape, line style and region size. The maintainer accepts by eye; a shape or size that fails is left out.

## 4. Shares (one-off, not a test)

Count over a few thousand blueprints per level: puzzles with a spiral are not more frequent than before; inner, outer and two ends come out roughly equal (FR-013).

## 5. Website

```powershell
pnpm --dir ../../apps/web test
```

Expected: green.
