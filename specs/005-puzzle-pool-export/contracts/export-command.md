# Contract: `gauntlet.mjs export`

```text
node gauntlet.mjs export --levels <from>-<to> --count <N> [--first-seed <S>] [--out <file>]
```

| Argument | Default | Meaning |
|---|---|---|
| `--levels` | required | a level (`5`) or a range (`1-10`) |
| `--count` | required | verified puzzles per level, at least 1 |
| `--first-seed` | `0` | first seed of every level |
| `--out` | `pool/export-<12 hex of version>.jsonl` | output file, overwritten |

**Output**: the file of [pool records](pool-record.md); a report on standard output, one line per level:

```text
level V: 30 records, 31 seeds, failures attempts 0 work 1 cutoff 0, 12.4 s
```

**Exit codes**: `0` every level complete; `1` usage error or unreadable arguments; `2` at least one level stopped
short at `MAX_FAILED_SEEDS`.

**Determinism**: equal arguments and generator version give a byte-identical file.

The skill's existing commands are unchanged; `export` is listed in the usage text.
