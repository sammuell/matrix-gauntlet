# Research: Puzzle Pool Export

## 1. Where the export runs, and how the generator version is computed

- **Decision**: `export` is a command of the compiled `gauntlet.mjs`. `main.ts` gives `Io` a `generatorVersion()`
  that returns the SHA-256 (hex) of the running bundle's own bytes (`process.argv[1]`, read once). Tests inject a
  fixed version.
- **Rationale**: the clarification asks for a hash of the compiled bundle. Hashing the file that actually runs means
  the version names exactly the code that drew the puzzles; no second build configuration is needed, and nothing has
  to be bumped by hand.
- **Alternatives considered**: a script under `scripts/` that builds the bundle in memory with esbuild and hashes the
  output, then generates from source. Rejected: it duplicates the compile options of `package.json` and could hash
  code other than what ran. A hash of the source files: rejected by the clarification.

## 2. Output format

- **Decision**: JSON Lines, one pool record per line, UTF-8, written to the file named by `--out` (default
  `pool/export-<first 12 hex digits of the version>.jsonl` at the repository root, gitignored). The report goes to
  standard output, never into the file.
- **Rationale**: an import script reads it line by line without the generator and without loading the whole file
  (FR-010). Keeping times out of the file keeps two exports byte-identical (FR-007).
- **Alternatives considered**: one JSON array (has to be read whole); one file per puzzle (thousands of files, no
  single unit to import); SQL inserts (ties slice 1 to the database schema of slice 2).

## 3. Seeds and failures

- **Decision**: per level, seeds run from `--first-seed` upward, each with a fresh state (no rule type avoided).
  A seed whose run ends without a puzzle is counted with its ending (`attempts`, `work`, `cutoff`) and the next seed
  follows. A level stops after `MAX_FAILED_SEEDS` (50) failed seeds and is reported as short; the export still
  writes the levels it completed and exits non-zero.
- **Rationale**: the gate shows every level gives a puzzle for most seeds, so 50 failures mean something is broken,
  not unlucky. The cutoff is a time limit and can differ between machines; it never enters a record, only the report.
- **Alternatives considered**: stopping the whole export on the first short level (loses hours of work on long
  exports); no limit (can run forever).

## 4. Rule type, difficulty and other picking columns

- **Decision**: take them from what `generate` already returns:
  `novelty` (kind `rule` or `structure` and its name) from the blueprint, `difficulty` as `solution.difficulty.total`,
  `fieldClass`, `hidden !== null`, `noise !== null` from the blueprint.
- **Rationale**: the spec assumes no new measure. The novelty is what the run in slice 3 avoids after a wrong answer;
  a pinned blueprint has `novelty: null`, which the export never produces since it pins nothing.
- **Alternatives considered**: computing a rule type per layer (more data than the run needs; the full blueprint is in
  the record anyway).

## 5. Library entry and the workspace

- **Decision**: a private root `package.json` and `pnpm-workspace.yaml` (`packages: [tools/gauntlet]`, with the
  `allowBuilds` setting moved along). `tools/gauntlet/package.json` gets `"exports": { ".": "./src/index.ts" }`; the
  entry re-exports `generate`, `GenerateFailure`, `renderPuzzle`, `readDefinition`, `poolRecordOf` and their types.
- **Rationale**: the web app in slice 2 is TypeScript and bundled by its own tooling, which reads `.ts` sources
  directly; Node also runs them, because pnpm links workspace packages by symlink and Node resolves the real path
  outside `node_modules`, where type stripping applies. No build step for the library.
- **Alternatives considered**: publishing a compiled `dist/` (a second build to keep in step); importing the bundle
  `gauntlet.mjs` (a CLI, not an API).
- **Risk**: SvelteKit's server bundling of a linked `.ts` package; checked in slice 2 by the hello-world deploy, and
  in this slice by `workspace.test.ts`, which imports the entry by package name.

## 6. SVGs and the answer

- **Decision**: the record's SVGs come from `renderPuzzle({ scene, question })`, the same function `render` uses.
  Ids carry only the puzzle hash of scene and question and the option letter.
- **Rationale**: the renderer's input type has no answer, so an answer-dependent SVG is impossible by construction;
  the test renders the stored definition again and compares it with the stored SVGs, and renders one puzzle with two
  different answers to show the SVGs are equal (SC-003).
- **Note for slice 2**: the SVGs take their colors from the CSS variables `--text-primary`, `--surface-1` and
  `--border-strong` (as the widget and `scripts/previewPage.ts` set them); the web page must set them too. The SVGs
  carry `width`, `height` and `viewBox`, so CSS can scale them to the phone width.

## 7. Legibility at phone width

- **Decision**: not checked in this slice. Slice 2 checks it on the real page, with its real layout and theme.
- **Rationale**: a preview page here would guess the web layout; the real page is the one players see.
- **Alternatives considered**: a phone-width preview page of exported records (dropped on 2026-12-21).

## 8. Running time

- **Decision**: no time target and no timed test (dropped on 2026-12-21). The report still prints the time per level.
- **Rationale**: the export runs offline; the work budget of `generate` already bounds every seed. Gate measurement
  of 2026-12-20: the slowest seed of levels VII–X takes 1.75 s.
