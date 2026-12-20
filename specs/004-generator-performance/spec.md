# Feature Specification: Generator Performance

**Feature Branch**: `004-generator-performance`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "The above stuff": the performance analysis of the generator from the same
session, a list of eight findings ranked by impact, each with a suggested solution.

## Scope

The analysis profiled `generate` on gate seeds 1–20 of levels I, IV, VII and X on the reference machine
(2026-12-20). Levels I–VI finish in milliseconds. Level VII passes 20 of 20 seeds in 5 s in total. Level X
passes only 10 of 20 seeds in 63 s; every failure used up the work budget after 4–6 s. The work budget is
counted in solver work, not time, so a faster solver alone does not make more seeds succeed: work must be
saved, or the budget raised once the same work takes less time.

The findings, ranked by impact:

1. Checks that depend on the matrix run again on every option attempt, though their result is the same for
   every option attempt of one draft. Measured: running each once per draft lifts level X from 10 to 17 of
   20 seeds. This is roadmap item 1 of "Generator code health".
2. The solver's search over the matrix creates new arrays and a new matrix for every assignment. Measured:
   changing one matrix in place halves the wall time of levels VII and X with identical outcomes.
3. The distractor explanations try every pair of values for two unknown fields of a line (512 × 512 on a
   3×3 grid of places) for every set operation, though set operations act on each place on its own.
4. The `realWork` check's search over the matrix tries every arrangement of interchangeable unseen values,
   up to 9⁶ assignments per rule and line, and tests the rule only on a complete matrix.
5. One search may use up most of the work budget (2,000,000 assignments × 26 units against 65,000,000), so
   a single draft can end the run.
6. The work weights and the work budget were measured on today's solver; after a faster solver they
   overcharge and hold back seeds that would finish in time.
7. All checks run on every draft, even after one has already failed; cheap checks such as legibility run
   after the expensive solver checks.
8. Small, repeated costs in the solver's rules: sorting and joining to compare sets, rebuilding a domain on
   every call, copying a table for every completion.
9. Room geometry is computed again for every direction of the regions and every layer (base grade and smallest
   radius while the regions are fitted and the blueprint is built). This is roadmap item 11 of "Generator code
   health". It is not solver work, so the work budget does not count it and it never decides a seed. Measured
   (levels III, V, VI, VIII, seeds 1–20): drawing blueprints, room geometry included, takes 0.8 % of the
   generator's time, so the gain is small. Its value is that each result has one home, and that the roadmap
   item's open question, the effect on the gate's running time, gets answered.

Out of scope: better options that block every easier shortcut, new rules or structures, and any change to
what the verifier accepts.

## User Scenarios & Testing *(mandatory)*

The users are the players, who wait for the next puzzle and lose a run when no puzzle comes, and the
maintainers, who run the gate and replay seeds.

### User Story 1 - More hard seeds give a puzzle (Priority: P1)

A player on level VII–X asks for the next puzzle. Today half of the level X seeds end without one, because
the generator spends its work budget repeating checks it has already done. After the change the generator
does each check that depends only on the matrix once per draft, so the same budget reaches far more seeds.

**Why this priority**: The largest effect for the smallest change (finding 1): measured 10 → 17 of 20 level X
seeds. It also clears roadmap item 1 and the main cause named under "Raise the gate of levels VII–X".

**Independent Test**: Run the gate seeds of levels VII–X before and after; count successes per level.
Seeds that succeed before keep exactly the same puzzle.

**Acceptance Scenarios**:

1. **Given** a draft of the matrix with several option attempts, **When** the checks run on each option
   attempt, **Then** each check that depends only on the matrix is computed once for that draft and its
   result reused.
2. **Given** a level and seed that succeed today, **When** generated after the change, **Then** the same
   puzzle comes out.
3. **Given** the level X gate seeds 1–20, **When** generated with the unchanged work budget, **Then** at
   least 17 give a verified puzzle.

---

### User Story 2 - The same work takes less time (Priority: P2)

A player waits for a puzzle; a maintainer waits for the gate. The solver's searches do the same work with
fewer allocations and fewer tried assignments (findings 2, 3, 4, 8), so every run is faster and no answer of
the solver changes.

**Why this priority**: Halves wall time on its own (finding 2, measured) and makes the solver cheap enough
that a larger work budget fits in the same time. Without P3 it does not add seeds; with P3 it does.

**Independent Test**: The fingerprint of every level and seed (`scripts/fingerprint.ts`) is identical before
and after for every seed that succeeds today; the solver's tests pass unchanged; wall time of the level X gate
seeds drops.

**Acceptance Scenarios**:

1. **Given** any puzzle and rule, **When** the solver searches, **Then** it returns the same set of values for
   the "?" as before, and the same answer to "does this rule fit".
2. **Given** a set operation on a line with two unknown fields, **When** its completions are searched,
   **Then** the search works place by place instead of trying every pair of field values.
3. **Given** a rule that only compares values, **When** the matrix is searched with unseen values,
   **Then** arrangements that differ only by renaming unseen values are tried once.
4. **Given** the level X gate seeds, **When** generated, **Then** total wall time is at most half of today's.

---

### User Story 3 - The work budget matches the faster solver (Priority: P3)

A maintainer recalibrates the work weights and the work budget on the faster solver, so the budget again
means "about half the cutoff on the reference machine". More seeds of levels VII–X finish, and the gate bars
rise to what the generator now reaches.

**Why this priority**: Turns the time saved by P2 into puzzles for the player. Depends on P1 and P2.

**Independent Test**: Run the calibration script; set weights and budget from it; run the gate; every bar is
met and none is lower than today.

**Acceptance Scenarios**:

1. **Given** the faster solver, **When** the calibration runs, **Then** the work of one line assignment and of
   one matrix assignment are measured again and the budget is set so that every successful gate seed ends
   within half the cutoff.
2. **Given** the new budget, **When** the gate runs, **Then** each level's bar is raised to its new count of
   successful seeds and no bar drops.
3. **Given** a single search whose worst case exceeds a named share of the budget, **When** it would start,
   **Then** it is refused and counted as a failed search stage, so the generator moves on to another draft
   instead of ending the run.

---

### User Story 4 - Doomed drafts end early (Priority: P4)

The generator learns as early and as cheaply as possible that a draft cannot pass: checks that depend only on
the matrix run before any options are drawn, and cheap checks run before expensive ones, stopping at the first
blocking error (findings 1b and 7).

**Why this priority**: Saves the cost of drawing options and of the expensive checks on drafts that fail
anyway. It changes the order in which random draws happen, so puzzles of seeds may change; that makes it the
riskiest step, done last.

**Independent Test**: Gate before and after: no bar drops, total time of levels VII–X drops. The failure report
still names which stages and checks failed.

**Acceptance Scenarios**:

1. **Given** a draft whose matrix fails a check that depends only on the matrix, **When** generated, **Then** no
   options are drawn for it.
2. **Given** a draft in the generator, **When** a check finds a blocking error, **Then** the remaining, more
   expensive checks of that draft are skipped.
3. **Given** `gauntlet.mjs verify` on a puzzle file, **When** it runs, **Then** it still reports the findings of
   every check, as today.

---

### User Story 5 - Room geometry is computed once per attempt (Priority: P5)

A maintainer reads or changes how a layer's room sets its base grade and smallest radius. Today these are
computed again for every direction of the regions and every layer while one blueprint is drawn. After the
change, each is computed once per blueprint attempt and room, and reused (finding 9, roadmap item 11).

**Why this priority**: The smallest effect on time (0.8 % of the generator's time); done last, as a code-health
step that closes a roadmap item and measures its effect, as the item asks.

**Independent Test**: The fingerprint of every level and seed is identical before and after; a test shows that
the base grade and smallest radius of one room are computed once within one blueprint attempt; the gate's
running time before and after is recorded.

**Acceptance Scenarios**:

1. **Given** one blueprint attempt, **When** the regions are fitted for every direction and the blueprint is built,
   **Then** the base grade and smallest radius of each layer in each room are computed once and reused.
2. **Given** a new blueprint attempt, **When** its rooms are measured, **Then** nothing from an earlier attempt is
   reused.
3. **Given** any level and seed, **When** generated after the change, **Then** the outcome is identical: the same
   puzzle, or the same failure with the same failure counts.

---

### Edge Cases

- A search too large to verify (`SearchTooLargeError`) inside a check run once per draft: its error is reused for
  every option attempt of that draft, as it would have been found again each time.
- A check that depends on the matrix but reads the options for its message (e.g. `everyCase` naming the option a
  table leads to): it must either move to depend on the options, or its message must not depend on them, so the
  result reused across option attempts stays correct.
- A draft with no hidden field: `realWork` reports nothing, and nothing changes.
- The work budget is used up in the middle of a search run once per draft: the run ends as today, reported as
  "work budget used up".
- The verifier outside the generator (`verify`, `try`) has no work budget and no option attempts; it must give the
  same findings as before for every puzzle in the corpus.
- Determinism: a given seed with a fresh state must still reproduce the same puzzle on every machine.
- Room geometry of the same layers in another direction of the regions is a different room: it is kept apart, not
  reused across directions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Within one draft of the matrix, each check that depends only on the matrix MUST be computed at most
  once; option attempts of the draft MUST reuse its findings.
- **FR-002**: Every check MUST declare truthfully what it depends on; a check whose findings change with the
  options MUST NOT be marked as depending only on the matrix.
- **FR-003**: The solver MUST return the same results as today for every puzzle, view, rule and set of unknown
  fields; changes to how it searches MUST NOT change what it finds.
- **FR-004**: The solver's search over the matrix MUST NOT create a new matrix or a new assignment per tried
  assignment.
- **FR-005**: The search for set operations on a line MUST work place by place, or otherwise avoid trying every
  pair of values of two unknown fields.
- **FR-006**: The search over the matrix for rules that only compare values MUST try arrangements that differ only
  by renaming unseen values once, and SHOULD reject a partial assignment as soon as a complete line breaks the rule.
- **FR-007**: The distractor explanations MUST search only the line of the "?" of each rule, not lines that do not
  bear on it.
- **FR-008**: Work MUST stay deterministic: the same request MUST use the same work on every machine; work charged
  MUST reflect the assignments actually tried.
- **FR-009**: A single search MUST NOT be allowed to use more of the work budget than a named share of it; a search
  stopped at that limit MUST count as a failed search stage, and the generator MUST move on to another draft.
- **FR-010**: The work weights and the work budget MUST be recalibrated with `scripts/workRate.ts` after the solver
  changes, and their documented measurements and date updated.
- **FR-011**: The gate bars of levels VII–X MUST be raised to the counts reached after the change; no bar may drop.
- **FR-012**: In the generator, checks that depend only on the matrix SHOULD run before options are drawn, and the
  checks of a draft SHOULD stop at the first blocking error, cheapest checks first.
- **FR-013**: `verify` and `try` MUST still run every check and report every finding.
- **FR-014**: A failed run MUST still report which stages and checks failed and how often. Once checks stop at the
  first blocking error (FR-012), the counts include only the first blocking check of each draft.
- **FR-015**: Every change MUST start with a failing test, per the constitution; a change meant to keep every draw
  MUST be checked with the fingerprint script before and after.
- **FR-016**: Within one blueprint attempt, the base grade and the smallest radius of each layer in a given room MUST
  be computed at most once and reused; nothing MUST be reused across blueprint attempts.
- **FR-017**: The gate's running time MUST be measured before and after FR-016 and the result recorded where roadmap
  item 11 is closed.

### Key Entities

- **Draft**: one draw of field values for a blueprint, with the solver results and check findings that do not depend
  on the options; shared by all its option attempts.
- **Check dependency**: what a check's findings depend on: the matrix, the options, or the scene.
- **Work, work budget, work weights**: as in the glossary; the weights convert line and matrix assignments into work
  so that work tracks time on the reference machine.
- **Room geometry**: the base grade and smallest radius a layer's room allows; depends on the layers and the
  direction of the regions of one blueprint attempt.
- **Search limit**: the most work one search may use, a named share of the work budget.
- **Gate bar**: the number of gate seeds per level that must give a verified puzzle.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After P1, at least 17 of the 20 level X gate seeds give a verified puzzle (today 10), with the work
  budget unchanged.
- **SC-002**: After P1 and P2, every gate seed that succeeds today gives the identical puzzle (fingerprint unchanged).
- **SC-003**: After P2, the total time of the level X gate seeds is at most half of today's (63 s on the reference
  machine, 2026-12-20).
- **SC-004**: After P3, every successful gate seed ends within half the 10 s cutoff on the reference machine, and
  levels VII–X together reach more successful seeds than after P1.
- **SC-005**: No gate bar drops at any step; the full gate (`pnpm gate`) runs in less time than today.
- **SC-006**: Players never wait longer than today: the slowest generation stays within the 10 s cutoff.
- **SC-007**: Every corpus puzzle in `test/fixtures` gets the same verdict from `verify` as before. The only changes
  allowed are two: the finding "a table per place … leads to …" comes from `tableCounterRule` instead of `everyCase`,
  and the intended arrangement's open case no longer names an option.
- **SC-008**: After P5, every level and seed gives the identical outcome (fingerprint unchanged), and the time spent
  drawing blueprints is no higher than before.

## Assumptions

- The reference machine is the maintainer's development machine, as in `specs/003-attempts-not-clock`.
- Timings and seed counts come from the analysis on 2026-12-20; small variance between runs is expected and the
  criteria leave room for it.
- The prototypes of findings 1 and 2 in the analysis were scratch copies; they show the size of the effect, not the
  final code.
- Steps that keep every draw (P1, P2) come first and are checked with the fingerprint script; steps that change
  draws (P3, P4) come after and are checked with the gate. P5 keeps every draw and can be done at any point; it is
  independent of the solver steps.
- Seeds whose puzzle changes in P3 or P4 are not a regression, as long as no gate bar drops and every puzzle passes
  the verifier.
- Golden files are not rewritten: no rule set or drawing changes.
- Each finding is its own commit, per the constitution.
- Roadmap items 1 and 11 of "Generator code health" are closed by P1 and P5; the roadmap entry "Raise the gate of levels VII–X" is
  updated with the new bars, not removed.
