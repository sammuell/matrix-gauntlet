# Feature Specification: Generator Code Health, Low-Hanging Fruit

**Feature Branch**: `002-generator-code-health`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "There are a number of code health issues on the roadmap. i would like to fix the low hanging fruits"

## Clarifications

### Session 2026-12-20

- Q: Does a check that reads the options always depend on them? → A: No. A check declares what
  can change its outcome, not what it reads; every case of an operation reads the options but
  depends on the matrix, which keeps the generator's draws as they were (FR-001).

## Scope

The roadmap section "Generator code health" lists 17 items from the tech-debt review of
2026-12-18. This feature takes the items that are cheap and carry little risk: each is a rename,
a move, a named constant or a typed name, and none changes what the generator draws.

| Roadmap item | Taken | Why |
|---|---|---|
| 1. Typed check dependency | Yes, the typing only | Declaring what a check depends on is small; running matrix-only checks once per draft of values changes the retry flow and stays on the roadmap |
| 4. Room geometry in its own module | Yes | A move of existing functions, no new logic |
| 6. Level gating as a table, named constants | Yes | Small files; keeps the gating replaceable |
| 10. Small cleanups | Yes | Local edits |
| 16. Typed failure keys | Yes | Types only |
| 17. Backlog IDs out of comments | Yes | Comments only |
| 2, 3, 5, 7, 8, 9, 11, 12, 13, 14, 15 | No | Change behavior, the distribution of puzzles, or span many files; each needs its own feature |

## User Scenarios & Testing *(mandatory)*

The users are the maintainers of the generator and verifier, and the players, who must see no
change.

### User Story 1 - Renaming a check cannot silently break the retry logic (Priority: P1)

A maintainer renames or adds a check. Today the generator keeps the names of the checks that
read only the matrix in a separate list of strings; a rename leaves a stale name there, and the
generator then redraws options where it should redraw values, without any error.

**Why this priority**: The only item in scope that guards against a silent wrong behavior.

**Independent Test**: Every check declares what it depends on (matrix, options or scene); the
generator derives the option-independent checks from that declaration. A test fails when a check
lacks the declaration, and the type checker rejects an unknown value.

**Acceptance Scenarios**:

1. **Given** a check whose outcome only a new matrix can change, **When** it fails during generation, **Then**
   the generator draws new values, as today, without any list of check names to keep in step.
2. **Given** a maintainer renames such a check, **When** the tests run, **Then** they pass and
   the retry behavior is unchanged.
3. **Given** a new check without the declaration, **When** the project is type-checked, **Then**
   it fails to compile.

---

### User Story 2 - Failure reasons cannot mix stage names and check names (Priority: P2)

A maintainer reads why generation failed. Today stage names (values, options, search) and check
names share one untyped failure map, so a typo or a check named like a stage goes unnoticed.

**Why this priority**: Same kind of guard as story 1, cheap, and touches the same file.

**Independent Test**: The failure report keys are typed so that a stage name and a check name
cannot be confused; an unknown key fails to compile.

**Acceptance Scenarios**:

1. **Given** a generation that fails, **When** the failure is reported, **Then** stage failures
   and check failures are kept apart and their counts equal today's counts for the same seed.

---

### User Story 3 - Room geometry and level gating are found where expected (Priority: P2)

A maintainer looks for the room math the blueprint needs (legible base grade, smallest radius,
strokes of a spiral, figure mates) or for what a level allows. Today the room math sits in the
scene module and the gating is spread over level comparisons and chained conditions.

**Why this priority**: Prepares the larger items 5, 7 and 3 and keeps the level gating
replaceable, as the project expects levels to give way to pure difficulty later.

**Independent Test**: The room math lives in its own module that the blueprint and the scene
both use; the scene module no longer exports it. What each level allows is read from one table
per level. The full test suite and the corpus pass unchanged.

**Acceptance Scenarios**:

1. **Given** the blueprint needs the room of a layer, **When** a maintainer follows its imports,
   **Then** they land in the room module, not the scene module.
2. **Given** a maintainer wants to see what level III allows, **When** they open the level
   gating, **Then** one table entry per level lists it, with no comparison like `level === 3`
   elsewhere.
3. **Given** the inline random choice in picking the wide layer and the derived seed of the
   scene, **When** a maintainer reads them, **Then** each has a name that says why.

---

### User Story 4 - Comments and small code tell the rule, not the backlog (Priority: P3)

A maintainer reads a source comment. Today some comments cite backlog IDs (for example SF14,
GF1, D-02, R3, O1) that mean nothing once the backlog is gone, and a few small leftovers remain
(an import in the middle of a file, an outdated doc comment, a function that only forwards, a
repeated pattern for optional fields).

**Why this priority**: Pure readability; lowest risk, lowest urgency.

**Independent Test**: A search of the source for backlog ID patterns finds none; each touched
comment still states its rule in words. The listed leftovers are gone.

**Acceptance Scenarios**:

1. **Given** a comment that cited a backlog ID, **When** the ID is removed, **Then** the comment
   still says the rule in its own words.
2. **Given** the forwarding function, **When** it is removed, **Then** its callers use the
   function it forwarded to.
3. **Given** the repeated "add this field only if defined" pattern, **When** it is replaced,
   **Then** one named helper does it everywhere it appeared.

---

### Edge Cases

- A check that reads the options does not by itself depend on them: what counts is whether other
  options can change its outcome. Every case of an operation reads the options, but a table entry
  the full lines leave open stays open whatever the options show, so it depends on the matrix, as
  the generator has always treated it.
- A backlog ID that is also a glossary term or part of a rule's name (not a backlog reference)
  stays.
- Test files may name backlog IDs in test titles; they follow the same rule as source comments.
- The scene seed derivation must give exactly today's seed, or every replay changes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: For every level and seed, the generator MUST produce exactly the same puzzle,
  options, scene and solution block as before this feature.
- **FR-002**: Every check MUST declare what it depends on, the smallest part of a draft whose
  redraw can change its outcome: the matrix, the options, or the scene.
- **FR-003**: The generator MUST derive which checks are option-independent from that
  declaration; no list of check names may remain.
- **FR-004**: The failure report MUST keep stage failures and check failures apart with typed
  keys.
- **FR-005**: The room geometry MUST live in its own module, used by both blueprint and scene.
- **FR-006**: What each level allows MUST come from one table with an entry per level; no level
  comparison may remain outside it.
- **FR-007**: The inline probability in picking the wide layer and the scene seed derivation MUST
  each be a named constant or named function.
- **FR-008**: Source and test comments MUST NOT cite backlog IDs; the rule each ID stood for MUST
  remain in words. The IDs may stay in commit messages and docs.
- **FR-009**: The import in the middle of the blueprint module, the outdated doc comment above
  the rotation clash rule, the forwarding name function and the repeated optional-field pattern
  MUST be removed or replaced.
- **FR-010**: Every change MUST follow the project's working method: a failing test first where
  behavior is guarded (FR-002–FR-004, FR-006, FR-007), the existing tests and corpus as safety net
  for pure moves and comment edits, and no dead code left behind.
- **FR-011**: The roadmap MUST mark the items done in this feature, and keep the remaining part of
  item 1 (run matrix-only checks once per draft of values) as an open item.

### Key Entities

- **Check**: a verifier rule; gains a declaration of what it depends on.
- **Failure report**: the counts of why generation failed, split into stage failures and check
  failures.
- **Room**: the space a layer has in a field, and the math on it (legible base grade, smallest
  radius, strokes of a spiral, figure mates).
- **Level gating table**: per level, the rules, structures and features that level allows.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For a fixed set of at least 10 seeds on each of the 10 levels, the generated output
  is byte-identical before and after the feature.
- **SC-002**: All existing tests and the corpus pass; the full test run takes no longer than
  before (within 10%).
- **SC-003**: A search of source and tests finds 0 backlog ID references (today about 47).
- **SC-004**: 0 hand-kept lists of check names remain; renaming any check needs a change in 1
  place only.
- **SC-005**: 0 comparisons of a level with a literal number remain outside the level gating table
  (named thresholds such as "fill order from level IV" keep their one home).
- **SC-006**: Roadmap items 4, 6, 10, 16 and 17 are marked done, and item 1 is reduced to its
  open part.

## Assumptions

- "Low-hanging fruit" means low effort and low risk: no change to what the generator draws, so
  no player-visible change and no change in the distribution of puzzles.
- Item 1 is split: the typed declaration is in scope, running checks once per draft of values is
  a behavior change and stays out.
- Item 6 is taken whole, since `levels.ts` and the level check in `fitsDirection` are small.
- Item 4 is a move; memoizing the room math (item 15) stays out.
- No git branch is created by this command (no hook is registered); the branch name above is the
  suggested one.
- One commit per roadmap item, each passing `pnpm test` in `tools/gauntlet`.
