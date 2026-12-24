# Quickstart: validate the change

All commands run in `tools/gauntlet`.

## Tests and build

```powershell
pnpm build
```

```powershell
pnpm gate
```

Both pass.

## Erasure

```powershell
node src/main.ts generate --level 6 --seed 1 --layer "setOperation(op=firstErasedBySecond)/row@places:corners4" --state $env:TEMP\gauntlet-state.json
```

A puzzle comes out. The same command with `firstMinusSecond` is refused as an unknown rule. Names in [contracts/rule-names.md](./contracts/rule-names.md).

## Pictures unchanged by the rename

After `node scripts/writeGolden.ts`, `git diff --stat test/golden` shows no changed SVG.

## Shares

Measure once over 20,000 blueprints per level and compare with SC-001 to SC-004 and SC-006 in [spec.md](./spec.md).

## Website

After deploying: empty the data tables (keep the migrations table), import the new export, run `maintain renew-pool`.
