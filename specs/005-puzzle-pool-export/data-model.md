# Data Model: Puzzle Pool Export

## Pool record

One puzzle as the website stores it. One JSON line in the export file. Full field list in
[contracts/pool-record.md](contracts/pool-record.md).

| Group | Fields | Source |
|---|---|---|
| Identity | `level`, `seed`, `generatorVersion` | arguments; `Io.generatorVersion()` |
| Definition | `format`, `scene`, `question` | `DEFINITION_FORMAT`; `generate` |
| Picking columns | `novelty`, `difficulty`, `fieldClass`, `hasHiddenField`, `hasNoise` | blueprint; `solution.difficulty.total` |
| Public | `matrixSvg`, `optionSvgs[]` (`letter`, `svg`) | `renderPuzzle({ scene, question })` |
| Private | `answer`, `blueprint`, `solution` | `generate`; `solutionBlock(puzzle, blueprint)` |

**Validation rules**

- Key: (`level`, `seed`, `generatorVersion`) is unique within an export; an import treats a second record with the
  same key as a duplicate.
- `answer` is an index into `optionSvgs`.
- `matrixSvg` and `optionSvgs` equal `renderPuzzle({ scene, question })` of the same record.
- `format` equals `DEFINITION_FORMAT` of the generator that wrote it.

**Public and private**: only the public group and the option letters may ever reach a client. The split is a
naming convention in this slice and becomes a column split in the database of slice 2.

## Export

One run of `gauntlet.mjs export`.

| Field | Meaning |
|---|---|
| levels | the levels to fill, e.g. I–X |
| count | verified puzzles wanted per level |
| first seed | where each level's seeds start |
| output file | JSON Lines of pool records |

**Report per level** (printed, not stored): records written, seeds tried, failures by ending (`attempts`, `work`,
`cutoff`), whether the level stopped short at `MAX_FAILED_SEEDS`, time taken.

**States of a level**: running → complete (count reached) or short (failure limit reached). The export exits 0 only
when every level is complete.

## Generator version

SHA-256 hex of the running `gauntlet.mjs`. Equal version, level and seed give the same puzzle. Not ordered: versions
are compared for equality only.
