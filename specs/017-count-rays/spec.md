# Feature Specification: Countable Rays

**Feature Branch**: `017-count-rays`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "make rays also countable. opposite rays are clearly separated by the center dot, not an issue. no limit when counting, allow 0-8. we could add/remove rays clockwise or counterclockwise, at random starting position. random distribution can be allowed as noise, like with dots"

## Background

Today the rays of the `rays` layout only take set operations and overlay, which ask *which* rays a field shows. This feature adds rules on *how many* rays it shows, the way a count of dots works, and rules that *rotate* them, the way a rotating sector fill works.

## Clarifications

### Session 2026-12-26

- Q: How often should a count rule use rays instead of shapes? → A: Uniform pick over the available options, as elsewhere: rays are one option beside each shape that can be counted.
- Q: May the start ray differ between fields of one puzzle? → A: No, start ray and direction are the same in every field and option.
- Q: Are rays also rotatable? → A: Yes, include it: a rule may rotate the rays by moving the start ray from field to field.
- Author decision after mock puzzles: number rule and rotation on one layer are fine, and so are the smaller rays beside another layer.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rays grow and shrink around the center (Priority: P1)

A player sees a matrix in which every field shows rays from the center dot. The number of rays follows a rule, and the rays are added one next to the other, clockwise or counterclockwise from a start ray.

**Why this priority**: it is the smallest complete ray count puzzle and reads at a glance.

**Independent Test**: generate a progression puzzle on the number of rays, alone and beside another layer, solve it by eye and check that exactly one option fits.

**Acceptance Scenarios**:

1. **Given** a progression on the number of rays, **When** the player looks at any field, **Then** its rays stand next to each other, from the same start ray and in the same direction as in every other field.
2. **Given** a field with the value 0, **When** it is drawn, **Then** it shows the center dot alone.
3. **Given** two different puzzles, **When** their fill orders are drawn, **Then** start ray and direction may differ.

---

### User Story 2 - The other count rules on rays (Priority: P2)

The number of rays can carry any rule that the number of dots can carry: constant, Latin, Distribute Three, progression and arithmetic with counts.

**Why this priority**: variety; it builds on Story 1.

**Independent Test**: for each of these rule families, generate a ray count puzzle that passes all guarantees.

**Acceptance Scenarios**:

1. **Given** an arithmetic rule on the number of rays, **When** the matrix is generated, **Then** field 3 shows the computed number of rays, between 0 and 8.
2. **Given** an answered ray count puzzle, **When** the explanation is shown, **Then** it states the rule on the number of rays.

---

### User Story 3 - Random rays as noise (Priority: P3)

Instead of a fill order, the rays of every field and option stand at random places. Only their number carries the rule.

**Why this priority**: a harder variant of the same puzzle.

**Independent Test**: generate a ray count puzzle with this noise and check that no rule on which rays are shown fits.

**Acceptance Scenarios**:

1. **Given** a puzzle with random rays, **When** the fields are drawn, **Then** which rays appear varies and follows no rule.
2. **Given** such a puzzle, **When** the options are drawn, **Then** they get random rays in the same way, and the solution does not stand out.

---

### User Story 4 - Rays rotate around the center (Priority: P2)

Every field shows the same number of rays, and they rotate around the center dot from field to field by a rule.

**Why this priority**: the center dot gives a clear pivot, so rotating rays read well.

**Independent Test**: generate a puzzle with rotating rays, solve it by eye and check that exactly one option fits.

**Acceptance Scenarios**:

1. **Given** a progression on the start ray, **When** the fields are drawn, **Then** the rays rotate by the same number of 45° steps, and their number is the same in every field.
2. **Given** an answered puzzle with rotating rays, **When** the explanation is shown, **Then** it states how the rays rotate.

### Edge Cases

- 0 and 8 rays: start ray and direction cannot be seen; the puzzle must still have exactly one correct option.
- Opposite rays look like a straight line, split by the center dot; they count as two rays (author decision).
- A reading of the filled rays as a set operation may also fit; it must not lead to another option.
- A step or result outside 0–8 is never drawn.
- Rays with a rotation never show 0 or 8 rays, which look the same however far they rotate.
- A rotation step of half a cycle (180°) is never drawn: forward and backward look the same.
- Beside other layers the rays have less room than a field: they must stay countable at 45° apart, in fields and in options.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The number of rays of a `rays` layer MUST be able to carry a rule, with the values 0 to 8.
- **FR-002**: It MUST take every rule that a count of dots takes, with the same steps and offsets.
- **FR-003**: Without noise, a field MUST show its rays next to each other in a fill order: a start ray and a direction (clockwise or counterclockwise), both drawn at random once per puzzle and the same in every field and option, unless a rule rotates the rays (FR-012).
- **FR-004**: As noise, the rays MUST instead stand on new random places in every field and option, forming no rule on which rays are shown.
- **FR-005**: The limits of a set operation on strokes (most strokes per field, most empty fields) MUST NOT apply to a ray count.
- **FR-006**: The center dot MUST be drawn in every field and option.
- **FR-007**: Every ray count puzzle MUST pass the same guarantees as other puzzles: one correct option, no counter-rule leading elsewhere, distractors that each show a typical reasoning error.
- **FR-008**: The explanation MUST state the rule on the number of rays, without place numbers.
- **FR-009**: A ray count MUST be able to share the puzzle with other layers in the same arrangements as a count of dots (author decision). Two kinds of arrangement are left out: one in which its rays cannot be counted by eye, and one in which its figure would carry another feature of a shape (type, fill, size, corners, sectors, line style, stroke width, rotation), since a ray figure has no shape.
- **FR-010**: The other stroke layouts MUST stay uncountable, and existing set operation and overlay puzzles on rays MUST stay as they are.
- **FR-011**: What a count layer counts MUST be drawn uniformly from the available options: each shape the layer may count, and rays where they can be drawn. Dots stay the stand-in for a shape too small to draw, not an option of their own. The shapes are counted before noise is drawn: where rotation noise later leaves only the directional shapes, rays stay as likely as before the noise.
- **FR-012**: The start ray of a ray layer MUST be able to carry a rule, with the same rules as the start piece of a sector fill: constant, Latin, Distribute Three and progression on the cycle of the 8 rays. The direction of the fill order stays the same in every field and option.
- **FR-013**: In a layer with only a ray rotation, every field and option MUST show the same number of rays, from 1 to 7. In a layer with both rules, every field and option MUST also show 1 to 7 rays, since 0 and 8 hide the start ray.
- **FR-014**: The number of rays and the start ray MAY carry a rule each in the same layer, as other features of a layer do. Random places (FR-004) MUST NOT occur in a layer with a rule on the start ray.
- **FR-015**: No two options may differ only in which rays stand where random places carry no rule: options MUST differ in a value a rule is on.

### Key Entities

- **Ray layer**: a layer on `rays` with a rule on the number of rays, on the start ray, or on both; its rays stand in a fill order, or, with only a number rule, on random places.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every rule family a count of dots takes, at least one ray count puzzle can be generated that passes all guarantees.
- **SC-002**: The author counts the rays of every field and option correctly by eye on a preview page, opposite rays included, in every arrangement that is drawn.
- **SC-003**: Generating a ray count puzzle stays within the existing cutoff.
- **SC-004**: No existing puzzle check is loosened.

## Assumptions

- A ray count appears wherever the same count rule may be drawn; difficulty is that of the rule, tuned later.
- The start ray is one of the 8 and changes from field to field only where a rule rotates the rays.
- A counterclockwise ray fill order adds no difficulty.
- "Start ray" needs a glossary entry before it is used in docs.
- A hidden field is allowed under the same conditions as for a count of dots.
- Lines stay solid, medium and black, as for all stroke figures.
- Unlike other stroke figures, a ray count does not always take the whole field, and it may have noise.
- A count of dots keeps its values; adding 0 to it is not part of this feature.
- A seed may give another puzzle than before, since rays join the draw.
