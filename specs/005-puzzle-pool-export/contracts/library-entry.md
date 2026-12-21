# Contract: Library Entry

Package `matrix-gauntlet-tools` in the root workspace, entry `tools/gauntlet/src/index.ts`
(`"exports": { ".": "./src/index.ts" }`).

| Export | Kind | Meaning |
|---|---|---|
| `generate(request)` | function | one verified puzzle for a level and seed; throws `GenerateFailure` |
| `GenerateFailure` | class | a run that ended without a puzzle, with its ending |
| `renderPuzzle(definition)` | function | matrix SVG and option SVGs from scene and question |
| `readDefinition(text)` | function | a puzzle definition from JSON, or the problem with it |
| `poolRecordOf(generated, version)` | function | the pool record of a generated puzzle |
| `DEFINITION_FORMAT` | constant | the definition format this version reads and writes |
| `Generated`, `GenerateRequest`, `PuzzleDefinition`, `RenderedPuzzle`, `PoolRecord`, `Level` | types | |

Only these names are public; everything else stays internal and may change without notice. The entry has no side
effects on import.
