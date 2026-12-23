# Feature Specification: Spiral Ends

**Feature Branch**: `013-spiral-ends`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "I want to implement spiral improvements as mentioned in the roadmap: two sided spirals, e.g. a spiral changing at the outer start and inner end simultaneously; changes at the outer start (instead of inner end); evaluate whether rotation can be added to spirals"

## Background

Today a spiral has one changing end: the inner end. The outer end is the same in every field, so the spiral always has its full size, and more strokes wind inward. Position and rotation of the spiral are the same in every field.

In this spec "outer start" from the request is the **outer end** of the glossary. With a change at either end, every field shows a connected piece of one spiral that stays where it is: a stroke that is shown lies at the same place in every field and option.

## Clarifications

### Session 2026-12-23

- Q: How far inward may the outer end of a spiral move, compared with the complete spiral? → A: No limit of its own; the largest spiral of a puzzle starts at 0, the first stroke of the full-size spiral. A turn limit would rule out step ±2 on a square although its strokes allow it.
- Q: What is the fewest strokes a spiral may show in any field or option? → A: 1 stroke, as the inner-end rules allow today. Changed on 2026-12-23 for two ends: a two-ended spiral shows at least 2 strokes.
- Q: May the two ends move independently, including both moving the same way so that the number of strokes stays the same? → A: Yes, each end draws its own step, so the piece may grow, shrink or slide, at levels IV and V.
- Q: Do the two ends of a spiral count as the two layers of a puzzle? → A: No, the two-ended spiral counts as one layer, so a second layer can be added at level IV already.
- Q: Which split between one-end and two-ended spirals should the generator aim for, and how are steps drawn? → A: Uniform: inner end only, outer end only and two ends equally often. Each changing end draws its step uniformly and on its own, from +1 and −1 where only step ±1 is allowed, else from +1, −1, +2 and −2.
- Q: How should the difficulty of a spiral and of a two-ended spiral be calculated? → A: One end weighs 2 at step ±1 and 3 at step ±2; a free start value adds 1. A two-ended spiral weighs the heavier end plus half the lighter one.
- Q: Should a moving outer end weigh more than a moving inner end? → A: No, both weigh the same.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Change at the outer end (Priority: P1)

A player gets a puzzle in which the spiral loses or gains strokes at its outer end while its inner end stays the same. The player finds the step and picks the option whose outer end is correct.

**Why this priority**: It is the building block of the two-ended spiral and already a playable puzzle on its own. It also settles whether a moving outer end can be read at all.

**Independent Test**: Generate puzzles pinned to an outer-end spiral rule, solve them by eye and confirm that exactly one option is correct and the explanation names the outer end.

**Acceptance Scenarios**:

1. **Given** a spiral rule on the outer end, **When** a puzzle is generated, **Then** every field and option shows the same inner end, and the outer end follows the rule along the rows or columns.
2. **Given** such a puzzle, **When** the player looks at the options, **Then** each distractor shows a typical reasoning error on the outer end.
3. **Given** an answered puzzle, **When** the player unfolds the explanation, **Then** it says that the spiral changes at its outer end and by how many strokes per field.

---

### User Story 2 - Both ends change at once (Priority: P2)

A player gets a puzzle in which the outer end and the inner end each follow their own progression. The player has to track both and pick the option where both are correct.

**Why this priority**: This is the roadmap's "Spiral with two ends" (two rows) and the main new difficulty. It needs User Story 1.

**Independent Test**: Generate puzzles pinned to a two-ended spiral, and confirm that the options combine correct and wrong values of both ends and that only one option is correct.

**Acceptance Scenarios**:

1. **Given** a two-ended spiral with step ±1 and both ends in the same direction, **When** a puzzle is generated, **Then** each end follows its own progression, and both count as separate features for the options.
2. **Given** the harder variant, **When** a puzzle is generated, **Then** at least one end has step ±2, or one end runs by row and the other by column.
3. **Given** a two-ended puzzle, **When** an option has one end correct and the other wrong, **Then** the option is wrong, and the options include this case for each end.
4. **Given** an answered two-ended puzzle, **When** the player unfolds the explanation, **Then** it explains both ends, each with its direction and step.

---

### Edge Cases

- The two ends never pass each other: every field and option shows at least 2 strokes. A single stroke is one line, on which neither end can be told.
- Outer ends one full turn apart differ only slightly in size. They may occur in one puzzle; the preview check decides whether a shape, line style or region size shows them clearly enough.
- When both ends move by the same step in the same direction, the number of strokes stays the same. The puzzle still needs exactly one correct option, and a player who only counts strokes is not led to a second one.
- A spiral in a small region or with few possible strokes may have no room for a two-ended progression: that layout or shape is not drawn.
- In a nesting, the inner figure stays inside the hole and clear of the strokes in every field and option, whichever end moves.
- A triangle spiral is wound only at full size and holds no inner figure. These limits stay.
- Wrong option values that fall outside the allowed strokes are not offered.

## Requirements *(mandatory)*

### Functional Requirements

**Outer end**

- **FR-001**: The generator MUST draw spiral rules in which only the outer end changes, in the same forms as for the inner end: step ±1, free start value and step ±2.
- **FR-002**: The inner-end variants MUST stay available.
- **FR-003**: A stroke MUST lie at the same place in every field and option of a puzzle, whichever ends move. The spiral MUST NOT be enlarged or recentered when its outer strokes are missing.
- **FR-004**: The complete spiral, with every stroke any field or option shows, MUST fit the field and keep the existing limits on strokes, gap, line style and stroke width. How far the outer end moves has no further limit: the strokes of the shape alone bound it.
- **FR-012**: The outermost stroke shown anywhere in a puzzle, in any field or option, MUST be the first stroke of the full-size spiral, so that the spirals are as large as possible.

**Two ends**

- **FR-005**: The generator MUST draw two-ended spirals in which each end has its own progression.
- **FR-006**: It MUST offer the two variants of the roadmap: step ±1 with both ends in the same direction (level IV), and step ±2 or different directions, one end by row and the other by column (level V). "Same direction" means both ends follow rows or both follow columns. In both variants each end draws its own step, so the piece may grow, shrink or slide with the same number of strokes.
- **FR-007**: The two ends MUST count as two features for the options, and the distractors MUST show reasoning errors for each end. Together they count as one layer, so a level with 2 layers may add a second layer to a two-ended spiral.
- **FR-013**: The generator MUST choose among spirals with only the inner end, only the outer end and both ends changing with equal chance; below the level of the two-ended spiral, between the two one-end kinds with equal chance. How often a puzzle has a spiral at all MUST NOT grow because of the new kinds.
- **FR-016**: A spiral MUST be able to carry a line style rule on its own figure, together with its stroke rule and a stroke width rule. Its shape, and so its corners, MUST be the same in every field and option. The line styles drawn MUST be ones that keep the strokes countable.
- **FR-014**: Each changing end MUST draw its step uniformly and independently of the other: from +1 and −1 where only step ±1 is allowed, else from +1, −1, +2 and −2. This holds for one-end spirals too, the existing inner-end ones included. The two rules of a two-ended spiral are drawn among the pairs that fit the shape's strokes.

**Fairness**

- **FR-008**: The verifier MUST treat the outer end and the inner end as features of their own: exactly one option is correct, and no counter-rule within the margin, for instance on the number of strokes, leads to another option.
- **FR-009**: Explanations MUST name the end that changes, its direction and its step, for every new variant.
- **FR-010**: New variants MUST have their own level and difficulty, so that they enter the draw, the export and the website pool like any other rule.
- **FR-015**: A spiral end MUST weigh 2 at step ±1 and 3 at step ±2, plus 1 for a free start value, so 4 at most. The outer end and the inner end weigh the same. A two-ended spiral MUST weigh its heavier end plus half its lighter end, so from 3 to 6. These weights apply to spirals only, the existing inner-end ones included; other progressions keep theirs.

**Legibility**

- **FR-011**: Preview pages MUST show outer-end and two-ended spirals for every spiral shape, line style and region size, and the maintainer MUST accept them by eye before the variants are drawn. A shape or size that fails is left out.

### Key Entities

- **Spiral**: a fixed sequence of strokes wound on a polygon; each field and option shows a connected piece of it.
- **End**: the outer end or the inner end of the shown piece, each a feature that can carry its own progression.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each new variant (three outer-end forms, two two-ended forms) gives a verified puzzle for every seed of the generator's gate run at its level.
- **SC-002**: In a sample of 10 puzzles per new variant, the maintainer finds exactly one correct option in each and can read both ends in every field without enlarging the picture, also at phone width.
- **SC-003**: Every new puzzle's explanation names the changing end or ends, so that a player can reproduce the solution from it.
- **SC-004**: Generating a puzzle of an affected level takes no longer than the current cutoff allows, with no seed stopped by the cutoff on the reference machine.

## Assumptions

- "Instead of inner end" means an additional variant; the inner-end variants are not replaced.
- A free start value and step ±2 on the outer end get the same levels as on the inner end.
- A two-ended spiral follows the existing rules for structures, nesting and line style or stroke width, as far as room and legibility allow.
- A player sees a moving outer end as strokes missing from the outside; a puzzle gives no extra frame or mark to locate them.
- The website is not live yet: all puzzles are erased and generated anew, so no stored puzzle has to stay valid.
- Rotating spirals, their evaluation included, are out of scope: they are on the roadmap.
- Deploy, export and import on the hosting are not part of this feature.
