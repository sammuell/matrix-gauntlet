# Matrix Gauntlet Constitution

## Core Principles

### I. Test-First (NON-NEGOTIABLE)

- Every change MUST start with a failing `node --test` test (red), then the smallest change
  that makes it pass (green), then a refactor while the tests stay green.
- Pure renames MAY rely on the existing tests and the calibration corpus as the safety net.
- A puzzle that fools the verifier MUST become a fixture before the fix.
- Every check, rule family and the solver MUST have their own tests.
- Legibility is checked by eye on preview pages (`pnpm preview`), with one unit test per
  limit in `legibility.ts`; frequency or distribution tests of random picks are NOT written.

Rationale: the verifier is the only thing standing between the generator and an unfair
puzzle; untested code there is a wrong puzzle waiting to happen.

### II. Clean Code

Rules follow *Clean Code* (Martin); the code in brackets names the heuristic.

- Names MUST say what something is or does (N1); a function's name MUST say what it does,
  so the reader need not open it (G20).
- Modules and functions MUST be small and do one thing (G30).
- No duplication: shared logic MUST live in one function or catalog entry (G5).
- Functions take at most three arguments, ideally zero to two; related values are grouped
  into an object (F1).
- No flag arguments: a boolean that switches behavior MUST become two functions (F3).
- Complicated conditions MUST be named, e.g. as a predicate function (G28).
- No magic numbers: every limit is a named constant in its one home (e.g. `legibility.ts`);
  docs keep the reasons and point to the module (G25).
- One pattern for one job: equal things are named and built the same way across modules
  (G11); for domain terms see principle III.
- Data lives in catalogs and tables, behavior in functions.
- Comments say why, not what; no comment repeats the code (C3) and no code is commented
  out, since git keeps the history (C5).
- No dead code: unused functions and impossible branches MUST be removed in the same change
  that makes them so (G9).
- Everything that could break is tested (T1); see principle I.

Rationale: the rule toolkit grows level by level; small named functions, one home per fact
and catalogs keep each addition local and safe to refactor.

### III. One Glossary, American English

- Code, tests, comments, docs, specs and the skill MUST use the terms of the glossary in
  `CLAUDE.md`, with the meaning given there.
- Spelling MUST be American English (color, center, gray).
- Terms the glossary marks as easily confused MUST NOT be swapped (e.g. matrix vs. grid,
  field vs. place, level vs. grade vs. step, correct vs. right).
- A new concept MUST get a glossary entry before its name is used in prose outside the module
  that defines it (skill, specs, docs, user-facing output), or when it could be confused with
  an existing term. Names local to one module are explained by their comment.

Rationale: puzzle explanations, verifier messages and code all speak to the same domain;
one vocabulary keeps them consistent and searchable. The glossary holds the shared
vocabulary, not every identifier: an entry that only repeats a code comment drifts from it.

### IV. The Program Generates, the Verifier Guards

- Every puzzle MUST come from `gauntlet.mjs generate`, which draws until the verifier passes.
  The skill MUST NOT invent rules, values, positions, options or shapes, compute a value, or
  draw a picture itself; it presents what `generate` and `render` return.
- `gauntlet.mjs` is compiled from `tools/gauntlet/src` and MUST NOT be edited by hand.
- `render` MUST read only `scene` and `question`, so the picture never depends on the answer
  or the solution.
- A rule the solver does not support MUST NOT be drawn by the generator; it waits on
  `ROADMAP.md` until it has solver support and tests.

Rationale: puzzles redrawn or reasoned from prose by an LLM produce drawing and logic errors;
a deterministic, verified program does not.

### V. Fair, Legible Puzzles

- Every puzzle MUST have exactly one correct option; no counter-rule within the margin may
  lead to another option, and a shortcut is an error when no layer carrying the puzzle's
  level is left.
- Distractors MUST each show a typical reasoning error.
- Every element MUST meet the minimum sizes in `legibility.ts`.
- No hints: the introduction is only number, level and lives (plus the fixed hatching
  sentence); the solution block MUST NOT be revealed before the user answers.

Rationale: the Gauntlet tests reasoning; an ambiguous, unreadable or hinted puzzle tests
nothing.

### VI. Levels Are an Indication

- Level, difficulty and description length are separate measures and MUST stay separate.
- Difficulty is first-class catalog data; level gating MUST stay replaceable by a pure
  difficulty score, so level numbers are looked up in the catalog, not hard-wired.
- Design docs name no level; what a level draws lives in `src/generator/levels.ts` and the
  rule specs.

Rationale: a switch from level gating to pure difficulty is likely; hard-wired levels
would block it.

## Technical Constraints

- Tools: TypeScript (strict, `tsc --noEmit`), Node 24 running `.ts` directly for tests,
  pnpm, `node --test`, esbuild bundling to `.claude/skills/matrix-gauntlet/gauntlet.mjs`.
- Dependencies stay dev-only; the compiled `gauntlet.mjs` MUST run with Node alone.
- The puzzle definition carries a `format` number; a change to its shape MUST bump it, and
  `render` and `verify` MUST refuse an unknown format.
- Determinism: a given `--seed` with a fresh `--state` MUST reproduce the same puzzle.

## Development Workflow and Quality Gates

- `pnpm test` in `tools/gauntlet` MUST pass before every commit.
- `pnpm build` (type check, tests, compile, smoke run) MUST pass before a changed
  `gauntlet.mjs` is committed.
- Changes to generator draws SHOULD be checked with `pnpm gate`, which runs about 2 minutes.
- Golden files are rewritten (`scripts/writeGolden.ts`) only after a wanted change of a rule
  set or a drawing, never to silence a failing test.
- If a description-length change makes a corpus puzzle in `test/fixtures/valid` fail, the
  table is wrong, not the puzzle.
- Each step of a plan is its own commit; tables in docs that a test keeps in step with the
  code MUST be regenerated, not edited by hand.

## Governance

- This constitution supersedes other practices; `CLAUDE.md` holds the glossary and runtime
  guidance and MUST NOT contradict it.
- Amendments are made with `/speckit-constitution`, state their reason, and update dependent
  docs in the same change.
- Versioning: MAJOR for removing or redefining a principle, MINOR for a new principle or
  section or materially expanded guidance, PATCH for wording and clarifications.
- Every spec, plan and review MUST check compliance with these principles; a deviation MUST
  be justified in the plan's complexity tracking.

**Version**: 1.2.0 | **Ratified**: 2026-12-19 | **Last Amended**: 2026-12-20
