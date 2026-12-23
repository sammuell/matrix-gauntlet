# Quickstart: check Shapes Turn About Their Circumcircle

## Tools

```
cd tools/gauntlet
pnpm test
pnpm build
pnpm gate
pnpm preview
```

Expected: tests and build pass; `gate` shows no level failing more often than before the change.

By eye in `preview.html` (SC-002, SC-003, FR-009):

- all 8 rotations of triangle and dart, at full and minimum size;
- darts and triangles mixed, white, gray and black;
- triangle divided into 2–8, above all 3 and 6, at radius 20;
- triangle spiral: every line style, 7 strokes countable.

## Website

No code change. Afterwards, by hand: wipe the stock, then

1. `node .claude/skills/matrix-gauntlet/gauntlet.mjs export --levels 1-10 --count 100 --out pool/export.jsonl`
2. `pnpm --filter matrix-gauntlet-web maintain import ../../pool/export.jsonl`
3. `pnpm --filter matrix-gauntlet-web maintain renew-pool`
