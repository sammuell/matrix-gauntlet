# Feature Specification: Attempts, Not the Clock

**Feature Branch**: `003-attempts-not-clock`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "On the roadmap i identified an issue that the generator depends on wall time. Generator code health number 7"

## Clarifications

### Session 2026-12-20

- Q: What sets the budget, given that time sits inside single draws (level X seed 3: one
  blueprint, one value draw, one option draw, 12.9 s in the solver searches of the option draw),
  so blueprint, value and option counts cannot bound it? → A: A work budget: the solver's
  assignments, weighted by kind and counted over the whole run. It is deterministic and tracks
  time closely enough to replace the clock (FR-009). This goes beyond the roadmap's wording
  ("attempt counts"), which assumed time grows with attempts.

## Scope

Roadmap item 7 of "Generator code health": the elapsed time is checked in all three attempt loops
of the generator (blueprint, values, options), so a slow or busy machine gives up on a seed that
passes elsewhere. The generator's outcome for a seed must depend on the seed and the request only.
Attempt counts and a work budget set the budget; the time limit stays only as an outer cutoff that
protects the player from waiting too long.

Out of scope: other roadmap items, including item 1 (matrix-dependent checks once per draft) and
item 12 (room geometry computed once), even though both make attempts cheaper. Any speed-up is
welcome but not required here.

## User Scenarios & Testing *(mandatory)*

The users are the maintainers of the generator, who replay seeds and run the gate, and the
players, who must get a puzzle as before and never wait longer than today.

### User Story 1 - A seed gives the same outcome on every machine (Priority: P1)

A maintainer replays a seed that failed or passed on another machine, or in a busy test run, and
gets the same outcome: the same puzzle, or the same failure with the same failure counts.

**Why this priority**: Replays and the gate are the maintainers' main tools. Today a seed's
outcome can change with machine load, so a red gate can be noise and a replay can disagree with
the report it replays.

**Independent Test**: Generate a set of seeds at every level once at normal speed and once with
the machine artificially slowed (or the generator made to see time pass faster); every outcome
and every failure count is identical, as long as the outer cutoff is not reached.

**Acceptance Scenarios**:

1. **Given** a level and seed that yield a puzzle, **When** generated on a machine two to three
   times slower, **Then** the same puzzle comes out.
2. **Given** a level and seed that fail, **When** generated on a slower machine, **Then** the
   same failure comes out, with the same stage and check failure counts and the same last
   blueprint.
3. **Given** the gate seeds, **When** the gate runs while other test files run in parallel,
   **Then** its count of successful seeds per level is the same as in a quiet run.

---

### User Story 2 - The player never waits longer than today (Priority: P2)

A player asks for the next puzzle. The generator either delivers one or reports a failure within
the same time limit as today, however many attempts remain.

**Why this priority**: Determinism must not cost the player waiting time. The outer cutoff is the
safety net for a machine far slower than expected.

**Independent Test**: Make the generator see the time limit run out partway through a seed; it
stops at once and reports that the cutoff, not the attempt budget, ended the run.

**Acceptance Scenarios**:

1. **Given** a seed whose attempts would take longer than the time limit, **When** generated,
   **Then** the generator stops at the time limit, as today.
2. **Given** a run stopped by the cutoff, **When** the failure is printed, **Then** it says that
   time ran out, distinct from a failure because all attempts were used up.

---

### User Story 3 - Failures can be reproduced without the clock (Priority: P3)

A maintainer needs a generation that fails, for tests of the failure report. Today such a test
forces a failure with a very short time limit, which depends on the machine being slow enough.
The maintainer instead gets a failure from a small attempt budget or a seed known to exhaust it.

**Why this priority**: Removes the last tests whose result depends on the clock; smaller value
than the generator change itself.

**Independent Test**: The test of a failed generation passes on any machine speed, and fails if
the attempt budget logic is broken.

**Acceptance Scenarios**:

1. **Given** a request that cannot succeed within its attempt budget, **When** generated,
   **Then** it fails the same way on every run, regardless of machine speed.

---

### Edge Cases

- Cutoff reached exactly while the last check of a draft runs: the draft is not accepted after
  the cutoff unless it already passed; the outcome is reported as a cutoff.
- A seed whose attempts end just under the cutoff on a fast machine and just over on a slow one:
  only here may the outcome differ between machines, and the report says it was the cutoff.
- The attempt budget is used up long before the time limit: the generator fails at once rather
  than continuing to draw until the time limit.
- An attempt loop that ends early for its own reason (same check failing repeatedly, failures of
  checks that depend on the matrix, no options found) keeps that behavior; only the clock is
  removed from the loop conditions.
- `generate` run after a wrong answer retries without the exclusion of the last rule type; each
  of the two runs has its own attempt budget and its own outer cutoff, as each has its own time
  limit today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The number of blueprint, value and option attempts MUST be bounded only by attempt
  counts and the existing early-exit rules, never by elapsed time inside the loops.
- **FR-002**: For a given request (level, seed, pins, avoided rule type, history), the outcome
  MUST be identical on every run that ends before the outer cutoff: same puzzle, or same failure
  with the same failure counts and last blueprint.
- **FR-003**: The time limit MUST remain as one outer cutoff on the whole run, with the same
  default as today (10 s), and stop the run once reached.
- **FR-004**: A failure MUST say whether attempts ran out, the work budget was used up, or the
  outer cutoff was reached, in the failure object and in the printed `generate` output.
- **FR-005**: The attempt budget MUST be sized so that every gate seed of levels I–VI, and every
  gate seed of levels VII–X that succeeds today, ends before the outer cutoff on the reference
  machine with margin (see SC-003).
- **FR-006**: The gate bars (seeds that must succeed per level) MUST NOT drop; the gate MUST
  count successes from the attempt budget, not from a shortened time limit.
- **FR-007**: Tests that force a failure MUST do so through the attempt budget or a known seed,
  not through a short time limit.
- **FR-008**: The attempt budget values MUST be named constants in the generator, documented with
  why each has its value.
- **FR-009**: The work of one run MUST be measured deterministically from the solver's searches,
  weighted so that it tracks time, and MUST end the run once it exceeds the work budget, also in
  the middle of a draw.
- **FR-010**: A successful run and a failure MUST report the work they used, so the budget can be
  recalibrated.

### Key Entities

- **Attempt budget**: the counts of blueprint, value and option attempts that bound one run, plus
  the existing early-exit limits (same check failing repeatedly; failures of checks that depend
  on the matrix), and the work budget.
- **Work**: the weighted count of the solver's assignments in one run; the same for a request on
  every machine.
- **Outer cutoff**: the time limit on the whole run; a safety net, not part of the outcome of a
  seed on a normal machine.
- **Failure cause**: attempts ran out, work budget used up, or time ran out; carried by the
  failure next to the stage and check failure counts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % of gate seeds give the same outcome and the same failure counts when the
  generator runs at normal speed and at one third of normal speed (the cutoff lifted for the
  comparison).
- **SC-002**: The gate gives the same count of successful seeds per level in 10 out of 10 runs,
  including runs alongside the rest of the test suite.
- **SC-003**: On the reference machine, the slowest gate seed ends in at most half the outer
  cutoff, leaving room for a machine twice as slow before the cutoff can change an outcome.
- **SC-004**: No test in `tools/gauntlet` passes or fails depending on machine speed, other than
  tests of the cutoff itself, which make the generator see time pass instead of waiting.
- **SC-005**: Players wait no longer than today: the slowest successful generation stays within
  the 10 s limit.

## Assumptions

- The reference machine is the maintainer's development machine, where the gate runs today.
- The existing attempt counts (40 blueprints, 10 values, 20 options, and the early-exit limits)
  stay; the work budget is what keeps the slowest seeds within half the cutoff.
- Seeds that today run past the time limit may now fail on the work budget instead; the gate bars
  still MUST NOT drop.
- Determinism holds only up to the outer cutoff; a run cut off by time is allowed to differ
  between machines, and says so.
- The gate's own 5 s time limit may be replaced by the outer cutoff, since success now comes from
  the attempt budget.
- No change to what a successful run draws for a seed that today succeeds well before the time
  limit: those seeds keep their puzzle.
