# Contract: Maintainer Commands

Extends `specs/006-web-daily-puzzles/contracts/maintainer-commands.md`.

## `maintain renew-pool`

Renews the active pool now (FR-015). Prints one line per level:

```text
level 1: 30 active, 30 never active before
...
```

Exit 1, changing nothing, when a level has no puzzle in the stock: `renew-pool: no puzzle of level 8 in the stock.`

## `maintain stats --from <day> --to <day>`

Gains the columns `runs`, `runners`, `won`, `failed`, `expired`, counted on the day the run started (Swiss time).
`runners` are the players who started a run that day. A run without outcome that has been idle for 24 hours counts as
expired; one still in progress counts only in `runs` and `runners`.
