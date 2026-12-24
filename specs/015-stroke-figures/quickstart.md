# Quickstart: check Stroke Figures end to end

Run in `tools/gauntlet`. Rule ids and pins: [contracts](contracts/definition-and-commands.md).

## Automated

```powershell
pnpm build
```

```powershell
pnpm gate
```

Both pass; no golden file or fixture of an existing puzzle changes (SC-005).

## By eye

```powershell
pnpm preview
```

The preview gets stroke pages: every layout with each operator and each combination. Check SC-003 on 10 puzzles per layout: every stroke readable in fields and options, exactly one correct option.

## Seeds (SC-002, SC-004)

A test generates 20 seeds per layout and kind of rule: no failure, none ended by work budget or cutoff.

## Examples (SC-001)

The first two example puzzles become fixtures in `test/fixtures/valid`, with their solutions. Their matrices are in [examples.md](examples.md).

## Explanation

Generate a pinned stroke overlay, then:

```powershell
node ../../.claude/skills/matrix-gauntlet/gauntlet.mjs layers
```

Two small matrices; together they give every field of the puzzle. The explanation says "lines" and names no place numbers.
