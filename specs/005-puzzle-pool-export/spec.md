# Feature Specification: Puzzle Pool Export

**Feature Branch**: `005-puzzle-pool-export`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Slice 1 of the website MVP (see ROADMAP.md, "Website MVP"): generator core as a
shared package and SVG renderer. Move pnpm-workspace.yaml to the repository root so tools/gauntlet can be used as
a package by a future apps/web. Add a renderer that turns a puzzle's scene into SVG for the matrix and each option,
with shuffled option order fixed at generation and no hint of the answer in the SVG. Add an offline export that
generates puzzles per level and writes, per puzzle, seed, generator version, level, rule type, difficulty and other
picking columns, the SVGs, the answer, blueprint and solution JSON, in a form an import script can load later. The
skill keeps working unchanged. SVGs are checked by eye in a browser at phone size. No web app, no database yet."

## Scope

Slice 1 of "Website MVP" in `ROADMAP.md`. The website serves puzzles from a pool generated offline; this slice
produces that pool and makes the generator usable by a second consumer besides the skill.

What exists already and is reused, not rebuilt:

- `render` turns a puzzle definition into one SVG for the matrix and one per option. It reads only `scene` and
  `question`, so the picture never depends on the answer (constitution IV).
- `generate` shuffles the option order while drawing the options; the answer is the index of the correct option
  after the shuffle. The order is fixed once the puzzle exists.

What this slice adds:

1. The workspace root moves to the repository root, so a future web app can depend on the generator as a package.
2. The generator offers a library entry: generate a puzzle, render it, and describe it for the pool, callable
   without the command line.
3. An offline export that generates a stock of puzzles per level and writes one pool record per puzzle.

Out of scope: the web app, the database and the import script, daily puzzle sets and their explanations, runs,
timer, ratings, pool rotation, and checking legibility at phone width (done on the real page in slice 2).

## Clarifications

### Session 2026-12-21

- Q: What should decide the generator version stored in every pool record? → A: A hash of the compiled generator
  bundle; automatic, and it changes on every code change, so no change that could alter a puzzle is missed.

## User Scenarios & Testing *(mandatory)*

The users are the maintainer, who fills the pool and later imports it, and indirectly the players, who see the
exported SVGs on their phones.

### User Story 1 - Export a stock of puzzles per level (Priority: P1)

The maintainer runs one command with the levels, a count per level and a first seed. The generator draws puzzles
seed by seed and writes one record per verified puzzle: everything the website needs to show it, check the answer,
pick it for a run, explain it later and reproduce it.

**Why this priority**: The pool is the input of every later slice. Without it, slices 2 and 3 have nothing to serve.

**Independent Test**: Export 5 puzzles for each of levels I, V and X; every record holds all fields, its SVGs render,
and its answer matches the puzzle the same seed produces with `generate`.

**Acceptance Scenarios**:

1. **Given** levels I–X, a count of 30 and a first seed, **When** the export runs, **Then** it writes 30 records per
   level, each a puzzle that passed the verifier.
2. **Given** a seed whose run ends without a puzzle, **When** the export reaches it, **Then** it records the failure
   with its reason, moves to the next seed and still reaches the count.
3. **Given** an exported record, **When** its seed is generated again with the same generator version and a fresh
   state, **Then** the same puzzle comes out, SVGs and answer included.
4. **Given** the same arguments twice, **When** the export runs twice, **Then** both outputs are identical.

---

### User Story 2 - The SVGs give nothing away (Priority: P1)

A player who opens the page source sees only the matrix and the options. Nothing in the SVG text, its ids, its
element order or its file names tells which option is correct.

**Why this priority**: The answer check moves to the server so the solution cannot leak; an SVG that leaks it undoes
that decision. Equal priority with P1 because the pool is useless if it leaks.

**Independent Test**: For every exported record, the matrix SVG and option SVGs are compared with what `render`
produces from scene and question alone; ids and names of options depend only on the option letter.

**Acceptance Scenarios**:

1. **Given** an exported record, **When** its SVGs are produced, **Then** they are produced from scene and question
   only, exactly as `render` would.
2. **Given** two puzzles that differ only in which option is correct, **When** rendered, **Then** their SVGs are
   identical.
3. **Given** an option SVG, **When** inspected, **Then** its ids and attributes contain the option letter and the
   puzzle's hash, nothing derived from the answer.

---

### User Story 3 - The generator is a package the web can use (Priority: P2)

A future web app in `apps/web` depends on the generator inside the same workspace and calls generate, render and
describe as functions. The skill keeps working exactly as today.

**Why this priority**: Needed by slice 2, not by the export itself (the export can run inside `tools/gauntlet`).

**Independent Test**: A throwaway package in the workspace imports the library entry and renders a puzzle; the
skill's compiled `gauntlet.mjs` passes its smoke run with unchanged behavior.

**Acceptance Scenarios**:

1. **Given** the workspace at the repository root, **When** a second package depends on the generator, **Then** it
   resolves the library entry without copying files.
2. **Given** the change, **When** `pnpm build` runs in `tools/gauntlet`, **Then** type check, tests, compile and smoke
   run pass, and `gauntlet.mjs` still runs with Node alone.
3. **Given** any level and seed, **When** generated by the skill's CLI before and after, **Then** the output is the
   same.

---

### Edge Cases

- A level whose gate seeds do not all give a puzzle (levels VII–X can fail a seed): the export skips failures and
  reports how many seeds it used per level.
- A count larger than what a seed range yields within a sensible number of tries: the export stops that level after
  a named maximum of failed seeds and reports it, instead of running forever.
- The same seed exported twice for one level: records are keyed by level, seed and generator version, so a second
  export of the same key is a duplicate, not a new puzzle.
- A generator change after an export: records carry the generator version, so an import can tell old stock from new.
- The puzzle definition `format` changes: records carry it, and a record of an unknown format is refused by
  `render`, as today.
- Exported records contain the answer and the solution: the export file is private data and does not go into the
  repository's committed files.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The workspace root MUST be the repository root; `tools/gauntlet` MUST stay a package in it with its
  scripts working from its own folder.
- **FR-002**: The generator MUST offer a library entry with functions to generate a puzzle for a level and seed, to
  render a puzzle definition to SVG, and to describe a puzzle as a pool record.
- **FR-003**: The skill's `gauntlet.mjs` MUST behave as before for every command; it MUST still run with Node alone.
- **FR-004**: The export MUST take the levels, a count per level and a first seed, and generate seed by seed with a
  fresh state per puzzle until the count of verified puzzles per level is reached.
- **FR-005**: Each pool record MUST hold: level, seed, generator version, the puzzle definition (format, scene and
  question, so it can be rendered again without the seed), rule type, difficulty, field class of the "?", whether a
  hidden field is present, whether noise is present, the matrix SVG, one SVG per option with its letter, the answer,
  the blueprint and the solution block.
- **FR-006**: The SVGs of a record MUST be produced from scene and question only, identical to `render`'s output.
- **FR-007**: The export MUST be deterministic: the same arguments and generator version MUST give identical output.
- **FR-008**: The export MUST report per level the seeds used, the failures with their reasons, and the time taken;
  a level MUST stop after a named maximum of failed seeds.
- **FR-009**: The generator version MUST be a hash of the compiled generator bundle, computed automatically, so it
  changes with every code change and records of different generators are never mixed up. A change without effect on
  puzzles also gives a new version; old records stay usable through their stored definition.
- **FR-010**: The export output MUST be one file a later import script can read record by record without the
  generator.
- **FR-011**: Export output MUST NOT be committed; its default location MUST be ignored by git.

### Key Entities

- **Pool record**: one puzzle as the website stores it. Identity: level, seed, generator version. Public part: matrix
  SVG and option SVGs. Private part: answer, blueprint, solution block. Picking columns: rule type, difficulty, field
  class, hidden field, noise.
- **Export**: one run of the exporter; its output file of pool records and its report of seeds, failures and time
  per level.
- **Generator version**: the identity of the generator that produced a record; equal versions with equal level and
  seed give the same puzzle.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-002**: 100 % of exported records reproduce the same puzzle, SVGs and answer from their level, seed and
  generator version.
- **SC-003**: 0 exported SVGs differ between two puzzles that differ only in their answer.
- **SC-004**: The skill's smoke run and every existing test pass unchanged.

## Assumptions

- The export runs on the maintainer's machine; the generated stock is larger than the active pool of 30 per level
  (rotation picks from it in a later slice), so the count is an argument, not a constant.
- One output file of records, one per line, is enough for the import script in slice 2; the exact format is decided in
  the plan.
- "Rule type" and "difficulty" are the values the generator already computes for a blueprint; no new measure is
  introduced.
- A fresh state per puzzle means no rule type is avoided; avoiding the rule type after a wrong answer happens at
  pick time in the run (slice 3), using the rule type column.
- Explanations are not part of the record; daily puzzle explanations are written in slice 2.
