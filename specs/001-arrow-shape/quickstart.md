# Quickstart: check the arrow shapes end to end

Run from `tools/gauntlet`. Contract: [contracts/cli.md](./contracts/cli.md); data:
[data-model.md](./data-model.md).

## Prerequisites

- Node 24, pnpm; `pnpm install` done.

## 1. Tests and build

```powershell
pnpm test
```

```powershell
pnpm build
```

Expected: all tests pass; smoke run of every fixture and every level passes.

## 2. Check by eye

```powershell
pnpm preview
```

Open `preview.html`, light and dark mode. Expected (SC-002):
- arrow and dart in all 8 directions, each direction unmistakable;
- every size grade, fill, line style and stroke width readable at the minimum radius;
- "size grades 1–4" cases: every grade on the whole field, a 2×2 and a 3×3 grid; small arrow
  and dart drawn black, still pointing clearly;
- dart not mistaken for triangle or teardrop.

## 3. A turning arrow

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs generate --level 2 --layer "progression(step=1)/row@rotation" --seed 1 --state $env:TEMP\arrow-state-1.json
```

Repeat with other seeds and fresh state files until the scene's turning figure is `arrow` or
`dart`. Expected: the figure's `rotation` changes by 45° per field; exactly one option shows
the correct direction; exit 0.

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs render
```

Expected: SVGs in `os.tmpdir()/matrix-gauntlet/svg/` show the arrow turning.

## 4. A turning triangle costs 0.5

Generate as in 3 until the turning figure is `triangle`, then:

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs difficulty $env:TEMP\matrix-gauntlet\puzzle.json
```

Expected: part `triangle direction` = 0.5; with a teardrop it is 0.

## 4a. A small arrow in black (FR-007a)

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs generate --level 6 --seed 7
```

Expected: every arrow below 12 px (and dart below 14 px) in the scene has `"fill":"black"`;
no `legibility` error; exit 0. The same scene is the fixture
`tools/gauntlet/test/fixtures/scenes/level-06-seed-7-black-arrow.json`.

## 5. Nesting with rotation noise

Generate nestings with rotation noise (levels with noise) until one appears. Expected: the
outer figure is never pentagon or heptagon because of the rotation, and its `rotation` is 0
in every field and option.

## 6. Gate

```powershell
pnpm gate
```

Expected: no level's share of passing seeds drops (SC-003).
