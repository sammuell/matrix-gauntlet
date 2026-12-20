# Feature Specification: Arrow Shapes

**Feature Branch**: `001-arrow-shape`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "In the roadmap we have the feature to add an arrow as a new shape able of showing direction"

## Clarifications

### Session 2026-12-19

- Q: Which outline should the arrow have? → A: Two shapes: the arrow (long shaft with a
  triangular head) and the notched dart (a head with a notch at the back, no shaft).
- Q: May the dart appear in the same puzzle as a triangle or a teardrop? → A: Yes, any mix;
  they are distinctive enough, and the minimum size keeps them apart.
- Q: What do we call the shapes a rotation may use, "directional shapes" or "oriented shapes"?
  → A: Directional shapes (code: `DIRECTIONAL_SHAPES`, replacing `ORIENTED_SHAPES`).
- Q: Does the triangle stay among the shapes a rotation may use? → A: Yes; it shows all 8
  steps of 45° but does not point one way, so a puzzle in which a triangle carries a direction
  adds 0.5 difficulty.
- Q: Do pentagon and heptagon, which also show 8 distinct rotations, stay among the shapes a
  rotation may use? → A: No; only the triangle stays: it is possible but difficult, and with
  more corners a direction is practically impossible to read.
- Q: How often should the generator pick each shape? → A: Every shape in a list with equal
  chance, as today; no weights.
- Q: What should the player read for the shape with the long shaft, "arrow" or "block
  arrow"? → A: "arrow" everywhere: explanations, code and spec.

### Session 2026-12-20

- Q: The fill limits (arrow 12 px, dart 14 px) keep arrow and dart out of small places, though
  their outline alone is recognizable there. May they be drawn smaller? → A: Yes, solid black
  only: below the fill limit the figure takes the black fill, down to a lower limit for the
  outline set by eye. Only for a figure whose fill carries no rule and no noise; overlaid
  layers (bare outlines) keep the fill limits; the black figure next to another black figure is
  fine, since the shape tells them apart.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rotation puzzles with an arrow (Priority: P1)

A player gets a puzzle whose rule turns a figure from field to field. Today only the teardrop
and the triangle show every one of the 8 steps of 45°, and the triangle does not point one way,
so rotation puzzles look alike. With the
arrow and the dart, the figure that turns can point, so the player reads its direction at
a glance and picks the next direction from the options.

**Why this priority**: the roadmap names this as the arrow's purpose: rotation (rule or noise)
gets more shapes that show every step, so rotation puzzles stop looking alike.

**Independent Test**: generate rotation puzzles on level II and up until one draws an
arrow and one draws a dart; each points in a different direction in each field as the rule
says, and exactly one option points the correct way.

**Acceptance Scenarios**:

1. **Given** a puzzle with a rotation rule, **When** the generator picks the shape that turns,
   **Then** the arrow and the dart are among the shapes it can pick, alongside the teardrop
   and the triangle.
4. **Given** a puzzle in which a triangle turns, by rule or by noise, **When** its difficulty is
   computed, **Then** it is 0.5 higher than the same puzzle with a teardrop.
2. **Given** a arrow or a dart that turns by one step of 45° per field, **When** the
   puzzle is drawn, **Then** all 8 directions look different, and the player can tell each one
   apart.
3. **Given** a rotation puzzle with a arrow or a dart, **When** the verifier checks it,
   **Then** it passes on the same terms as the same puzzle with a teardrop: one solution, no
   counter-rule, no shortcut.

---

### User Story 2 - Arrow and dart as values of the type feature (Priority: P2)

A player gets a puzzle whose rule runs on the type of a shape (e.g. each type once per row),
or whose shapes vary in type as noise. The arrow and the dart are among the types the
puzzle can show.

**Why this priority**: more types make type puzzles more varied, but they already work
without arrow and dart.

**Independent Test**: generate type puzzles until one shows a arrow and one a dart; each
is drawn like any other type, with fill, size and line style, and the puzzle verifies.

**Acceptance Scenarios**:

1. **Given** a layer whose carrier is type, **When** the generator draws its values, **Then**
   the arrow and the dart can be among them.
2. **Given** type noise, **When** the generator draws it, **Then** the arrow and the dart
   can appear as random types.
3. **Given** a arrow or a dart with a fill, size grade, line style and stroke width,
   **When** it is drawn, **Then** each of these features reads as clearly as on the other shapes.

---

### User Story 3 - Rotation noise on arrow and dart (Priority: P3)

A player gets a puzzle whose arrows and darts point in random directions that carry no rule. The player
must learn to ignore direction.

**Why this priority**: noise adds difficulty on later levels; useful, but it builds on the
first two stories.

**Independent Test**: generate puzzles with rotation noise until one draws arrows or darts; their
directions vary at random and the verifier accepts the puzzle.

**Acceptance Scenarios**:

1. **Given** rotation noise (per shape or per field), **When** the shapes are arrows or
   darts, **Then** each gets its own or its field's random direction.
2. **Given** a puzzle with a rotation or mirroring rule, **When** noise is drawn, **Then** no
   arrow or dart gets rotation noise, as for every other shape.

### Edge Cases

- **Mirroring**: arrow and dart are symmetric along their axis, so a mirrored arrow looks like a
  turned one. A mirroring rule or a rotation rule on an arrow or a dart must not admit both readings with
  different solutions; the verifier must catch this like any counter-rule.
- **Corner scale**: neither arrow nor dart is on the corner scale (circle 0 to octagon 8). A rule on the
  number of corners never draws one, and total corners (a hidden feature) never counts one.
- **Places arrow and dart do not fit**: neither arrow nor dart is ever the outer figure of a nesting (too
  narrow inside), divided into a sector fill, or a spiral.
- **Look-alikes**: the dart may share a puzzle, a type layer or type noise with the triangle
  and the teardrop. Its notch keeps it apart; the minimum size of the dart is set so the notch
  stays visible at every size grade and line style it is drawn with.
- **Small sizes and line styles**: at the smallest size grade or with a heavy line style the
  head of the arrow may blur into the shaft; such combinations must be held back like
  other illegible ones.
- **Counts as dots**: a count drawn as dots stays dots; arrow and dart appear in counts only where other
  shapes already do.
- **Nesting with a rotation**: no outer shape is directional any more, so in a nesting a
  rotation (rule or noise) turns only the inner figure; the outer figure never turns.
- **Type and rotation on one figure**: as today, a rotation rule keeps the shape of its figure
  the same; a figure that turns does not also change type.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST offer two new shapes, both closed outlines pointing in one
  direction: the arrow, a long shaft with a triangular head; and the dart, a triangular
  head with a notch at the back and no shaft.
- **FR-002**: Arrow and dart MUST each show 8 distinct directions in steps of 45°.
- **FR-003**: Arrow and dart MUST be directional shapes, usable wherever a directional shape is
  required: rotation as a rule and rotation as noise.
- **FR-003a**: The directional shapes MUST be exactly teardrop, arrow, dart and
  triangle, given as a list, not derived from the number of distinct rotations; pentagon and
  heptagon MUST NOT turn by rule or by noise, as outer figure or anywhere else.
- **FR-003b**: In a nesting, a rotation MUST turn only the inner figure; the outer figure keeps
  the same rotation in every field and option.
- **FR-004**: Arrow and dart MUST be values of the type carrier, of type noise and of the base
  figure.
- **FR-004a**: Type values MAY mix arrow and dart with every other base shape, the triangle and
  the teardrop included; no combination of types is excluded because of arrow and dart.
- **FR-005**: Neither arrow nor dart may appear on the corner scale, in a rule on the number of corners,
  or in the total-corners count.
- **FR-006**: Neither arrow nor dart may be drawn as the outer figure of a nesting, as a sector fill or
  as a spiral.
- **FR-007**: Arrow and dart MUST take every fill, size grade, line style and stroke width the
  other closed shapes take, within a minimum size at which head, shaft and notch stay
  recognizable.
- **FR-007a**: Below the size at which their fill reads, arrow and dart MAY still be drawn,
  solid black only, down to a lower minimum size at which the outline stays recognizable; only
  for a figure whose fill carries no rule and no noise, never in an overlaid layer.
- **FR-008**: Every puzzle containing an arrow or a dart MUST pass the verifier like any other puzzle.
- **FR-009**: A puzzle MUST NOT let a mirrored arrow or dart and a turned one lead to different options.
- **FR-010**: Explanations after an answer MUST name the shape ("arrow" or "dart") and describe
  its direction in words the player understands (e.g. "points up", "turns 45° clockwise").
- **FR-010a**: A puzzle in which a triangle carries a direction (a rotation rule turns it, or it
  has rotation noise) MUST add 0.5 to its difficulty, once per puzzle, as a puzzle part named in
  the difficulty breakdown; teardrop, arrow and dart add nothing.
- **FR-011**: Preview pages for checking by eye MUST show arrow and dart in all 8 directions, every
  size grade, fill and line style, in light and dark mode, next to triangle and teardrop.

### Key Entities

- **Arrow** (formerly referred to as "block arrow"): a closed shape with one direction: a long shaft and a triangular head;
  features: type, size grade, fill, line style, stroke width, rotation (8 directions). Not on
  the corner scale.
- **Dart**: a closed shape with one direction: a triangular head with a notch at the back, no
  shaft; same features as the arrow. Not on the corner scale.
- **Directional shapes**: the shapes whose 8 rotation steps of 45° all look different, the only
  shapes a rotation may use; today the teardrop and the triangle, after this feature also the
  arrow and the dart. The triangle does not point one way, so it adds difficulty.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each of the 4 directional shapes can be the shape that turns, and each is in the
  list the pick draws from with equal chance, so about half of the rotation puzzles turn an
  arrow or a dart. Checked by the content of the list, not by counting draws: the pick is trusted.
- **SC-002**: In a check by eye of the preview page, every arrow and dart, in all 8
  directions and every size grade, fill and line style, shows its direction unmistakably, and
  no dart can be mistaken for a triangle or a teardrop.
- **SC-003**: The generator still finds a verified puzzle on every level within today's time
  limit; the share of seeds that pass the generator gate does not drop.
- **SC-004**: No puzzle with an arrow or a dart passes the verifier while admitting a second correct
  option (zero known counter-examples in the fixtures).
- **SC-005**: All existing tests pass. Golden puzzles change only by a deliberate rewrite after
  review, since larger shape lists change what a seed draws and triangle rotations gain 0.5
  difficulty.

## Assumptions

- Arrow and dart are closed outlines, so they take a fill like the other shapes; an open line
  arrow (→) is out of scope.
- At rotation 0 arrow and dart point up, matching the teardrop's tip.
- "Directional shape" is in the glossary (constitution principle III), naming teardrop,
  arrow, dart and triangle; code names follow it.
- Every shape in a list has equal chance, as today (no weights); with 4 directional shapes an
  arrow or a dart turns in about half of all rotation puzzles.
- The cross named next to the arrow in the roadmap is a separate, later feature.
- Arrows pointing in the direction of a movement (one feature determining another) is coupling,
  a separate roadmap item, and out of scope.
- Exact minimum sizes per line style come from checking the preview by eye, as for the other
  shapes, and are written down with the other legibility limits.
- The level at which arrow and dart first appear follows their role: wherever rotation or type
  already appear; they add no new level and no new novelty.
