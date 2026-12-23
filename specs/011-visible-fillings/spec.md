# Feature Specification: Visible Fillings

**Feature Branch**: `011-visible-fillings`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "as suggested, spirals should never have filling of any kind. I also found this in the explanation.html file: the filled sectors are never filled, is the rendering correct? i just see that some teardrops have a vertical line."

## Background

Three defects make puzzles carry a rule that the player cannot see.

1. **Spiral with filling.** A spiral is drawn as a line only, so filled sectors, a start piece or a fill put on the
   same figure never show (Level IV, seed 4).
2. **Halves are never filled.** A shape divided into 2 pieces shows no filled piece: with 1 filled half only the
   dividing line shows, and with 2 filled halves not even that (Level V, seed 1). The counts 0 and 1 look alike.
3. **Fill under filled sectors.** A shape with filled sectors never shows its own fill, so a fill rule on it is
   invisible (Level V, seed 18).

In a scan of 2,000 generated puzzles (200 per level), about 25 had the first defect, 23 the second and 5 the third.

## Clarifications

### Session 2026-12-23

- Q: May a shape have both a fill and filled sectors? → A: Never both a fill rule and filled sectors on one shape.
  A fourth fill color that could allow it is a separate feature.
- Q: Should the generator reject a puzzle in which two options are drawn the same? → A: No. A rejection would hide an
  internal bug; the puzzle goes through, so that a player can report it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Filled halves show (Priority: P1)

A player sees a shape divided into two halves and can tell whether none, one or both halves are filled.

**Why this priority**: The drawing is wrong: the stored facts are right, but every such puzzle is unsolvable.

**Independent Test**: Draw each divided shape with every number of pieces and every number of filled pieces, and check
by eye and by test that each looks different and shows exactly that many pieces filled.

**Acceptance Scenarios**:

1. **Given** a shape divided into halves with one filled, **When** it is drawn, **Then** that half is filled and the
   other is not.
2. **Given** both halves filled, **When** it is drawn, **Then** the whole shape is filled and the dividing line still
   shows.
3. **Given** Level V, seed 1, **When** its solved matrix is shown, **Then** the lower figures of the row with the "?"
   show 2, 0 and 1 filled halves, as the explanation says.

---

### User Story 2 - A spiral never has a filling (Priority: P1)

A player never meets a puzzle whose rule or noise runs on the filling of a spiral.

**Why this priority**: Such a puzzle has an invisible rule, and several of its options look the same, so picking the
correct one is luck.

**Independent Test**: Generate many puzzles per level and check that no figure drawn as a spiral carries a fill,
filled sectors or a start piece, neither as a rule nor as noise.

**Acceptance Scenarios**:

1. **Given** any generated puzzle, **When** a figure is a spiral, **Then** no layer and no noise sets a filling of that
   figure.
2. **Given** a puzzle whose other figure is not the spiral (separate figures, or the inner figure of a spiral),
   **When** it is generated, **Then** that other figure may still be filled.

---

### User Story 3 - A fill rule always shows (Priority: P1)

A player never meets a fill rule on a shape that has filled sectors.

**Why this priority**: Such a rule is invisible, and the explanation names colors that no picture shows.

**Independent Test**: Generate many puzzles per level and check that no shape carries both a fill rule and filled
sectors.

**Acceptance Scenarios**:

1. **Given** any generated puzzle, **When** a shape has filled sectors or a start piece, **Then** no rule or noise
   sets its fill.

---

### Edge Cases

- A layer may turn the start of the filling on a halved shape: each start must show a different half.
- A filled piece covers its whole share of the shape also for thirds and for wavy or zigzag outlines, leaving no
  unfilled sliver at the outline.
- A shape with filled sectors is drawn with black pieces on the page color, whatever fill it was given without a
  rule.
- A spiral in a feature bundle leaves no other filling carrier for that bundle; the generator draws another
  combination instead of failing more often.
- Pinned requests and replays of seeds that had a defect give another puzzle.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A divided shape MUST show exactly the stated number of filled pieces, for every number of pieces from 2
  to 8, every start, both fill directions and every shape that may be divided.
- **FR-002**: A figure drawn as a spiral MUST NOT carry a fill, filled sectors or a start piece, neither by a rule nor
  by noise.
- **FR-003**: The explanation of a puzzle MUST only name features that show in its pictures.
- **FR-004**: The sample page MUST include a halved shape and a spiral beside a filled figure.
- **FR-005**: Every level MUST still give a puzzle for all of its gate seeds.
- **FR-006**: Puzzles exported before this change MUST be replaced by a new export before they are served.
- **FR-007**: A shape with filled sectors or a start piece MUST NOT carry a fill rule or fill noise.

### Key Entities

- **Figure**: what is drawn in a region of a field: an outline shape or a spiral. Only an outline shape can have a
  filling.
- **Filling**: the fill of a shape, its filled sectors and where they start.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 2,000 generated puzzles (200 per level), none has a spiral with a filling, and none has a fill rule on a shape with
  filled sectors.
- **SC-002**: For every divided shape, each number of filled pieces gives a picture of its own.
- **SC-003**: The maintainer confirms on the sample page that filled halves can be read at phone width.

## Assumptions

- "Filling of any kind" means the fill of the shape, filled sectors and the start piece. A spiral keeps its line
  style, stroke width, number of strokes, direction and position.
- Halved shapes stay allowed; only their drawing is wrong.
- Nothing is deployed, so stored puzzles are not repaired: the maintainer exports again and loads a fresh database, as
  `specs/010-templated-explanations` already requires.
- The generator version changes, so the same level and seed may give another puzzle than before.
- Out of scope: a check that rejects look-alike options, a fourth fill color, other legibility questions, and the wording of explanations.
