# Feature Specification: Shapes Turn About Their Circumcircle

**Feature Branch**: `012-circumcircle-shapes`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Turned triangles move out of place, and their direction is very hard to see. Center and turn every shape about the center of its circumcircle, make the triangle isosceles with a 50° tip, set the dart's notch a little deeper (30 %), and treat spirals the same way." (collected from the design conversation that led to this command)

## Clarifications

### Session 2026-12-23

- Q: When should the website show puzzles with the new shapes? → A: The website is not live: the maintainer wipes its stock and exports new puzzles. No work in this feature.
- Q: Does a turning triangle keep its difficulty surcharge? → A: Yes, it stays 0.5.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Turned shapes stay in place (Priority: P1)

A player compares fields in which a shape is turned. The shape turns on the spot: it neither jumps nor sticks out further in one direction than in another.

**Why this priority**: The wobble is visible in current puzzles, looks untidy and can be mistaken for a position rule.

**Independent Test**: Draw every shape in all 8 rotation steps with its circumcircle. Every shape stays inside the same circle in the middle of the field at every step.

**Acceptance Scenarios**:

1. **Given** any shape in the middle of a field, **When** it is turned by any of the 8 steps, **Then** all its corners lie on or inside the same circle around the middle of the field.
2. **Given** any polygon spiral, **When** it is turned, **Then** its outer turn stays on or inside that circle.
3. **Given** a figure with a sector fill or an inner figure, **When** it is drawn, **Then** the sector lines start, and the inner figure sits, at the point the shape turns about.

---

### User Story 2 - The direction of a triangle can be read (Priority: P1)

A player sees at a glance which way a triangle points, because it has one tip that differs from its other two corners.

**Why this priority**: A rotation rule on an equilateral triangle is solvable only with much effort, since it looks the same every third of a cycle.

**Independent Test**: Show 8 triangles, one per rotation step, in random order; each step can be told apart and its tip named.

**Acceptance Scenarios**:

1. **Given** a triangle with rotation 0, **When** it is drawn, **Then** its 50° tip points up and its two sides next to the tip are longer than its base.
2. **Given** any puzzle, turning or not, **When** it shows triangles (whole, small, in grids, as spirals), **Then** they all have this form.
3. **Given** a triangle divided into 3 or 6 pieces, **When** it is drawn, **Then** every dividing line ends in a corner or in the middle of a side.

---

### User Story 3 - The dart stands apart from the triangle (Priority: P2)

A player does not confuse a dart with the new, narrower triangle.

**Why this priority**: The two outlines are now closer to each other; the notch is what tells them apart.

**Independent Test**: Show darts and triangles mixed at their smallest sizes in gray, white and black; each is named correctly.

**Acceptance Scenarios**:

1. **Given** a dart with rotation 0, **When** it is drawn, **Then** its notch lies 30 % of the radius below the circumcircle center (before: 35 %).
2. **Given** a white or gray dart at its smallest allowed size, **When** it is drawn, **Then** both sides of the notch still show their fill and it does not read as black.

### Edge Cases

- Unturned shapes with an odd number of corners (triangle, pentagon, heptagon), dart, arrow and teardrop sit slightly higher than before. This is accepted: one rule for all shapes.
- Circle, lens, square, hexagon and octagon look exactly as before.
- A triangle divided into 3 pieces has pieces of 130°, 100° and 130°. Equal angles were rejected: the lines would miss two corners and look like a drawing error.
- A triangle divided into 6 pieces has pieces of 65°, 65°, 50°, 50°, 65° and 65°, for the same reason.
- A triangle spiral keeps the same gap between turns on all three sides, although its sides differ in length, and stays wound only at full size.
- A narrower triangle is less wide at the smallest radius; where a line style, fill or stroke count then stops being readable, the affected limit is adjusted.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every shape and polygon spiral MUST be placed so that the center of its circumcircle lies where the figure belongs (middle of the field, place or region), without any shift by shape.
- **FR-002**: Every rotation MUST turn about that point, so no outline reaches farther from it than the shape's radius (stroke width and line waves aside).
- **FR-003**: Sector fills and nested inner figures MUST use the same point.
- **FR-004**: The triangle MUST be isosceles with a 50° tip and both other corners on the circumcircle; rotation 0 points the tip up.
- **FR-005**: The triangle form MUST be the same everywhere a triangle appears, including spirals, options, the solved matrix and the preview.
- **FR-006**: On every level, a triangle divided into 3 pieces MUST be divided through its corners, and a triangle divided into 6 pieces through its corners and the middles of its sides. All other divisions stay pieces of equal angle.
- **FR-007**: A triangle spiral MUST run parallel to the sides of this triangle, with a constant gap between turns, and its strokes MUST stay countable.
- **FR-008**: The dart's notch MUST lie 30 % of the radius below the circumcircle center; its other corners do not change.
- **FR-009**: All stated size and stroke limits for triangle and dart MUST be checked by eye with the new forms and corrected where needed.
- **FR-010**: The drawing documentation, the glossary and the skill MUST describe the new forms and placement, and no longer describe centering by outline or a triangle that does not point one way.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In all 8 rotation steps, 100 % of the shapes and spirals stay within their circumcircle around the same point.
- **SC-002**: In a by-eye check, all 8 rotation steps of the triangle are told apart at full and at smallest size.
- **SC-003**: In a by-eye check, darts and triangles mixed at smallest size are never confused.
- **SC-004**: For every level, generation does not fail more often than before.

## Assumptions

- A turning triangle keeps its difficulty surcharge of 0.5: its tip is less plain than that of an arrow or dart.
- The triangle stays a directional shape, and its corner count (3) is unchanged.
- The website is not live. Its stored puzzles are wiped and exported anew by hand, so old pictures need no handling and the definition format stays as it is.
- Proportions of arrow and teardrop do not change, only their placement.
