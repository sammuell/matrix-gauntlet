# Feature Specification: Stroke Figures

**Feature Branch**: `015-stroke-figures`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "I want to be able to generate puzzles such as these" (three example puzzles made of loose straight lines: rays around a center dot, edges of a 2×2 block of squares, and lines of a flat box with diagonals), then "create a separate worktree to work on this".

## Background

Today every element in a field is a closed shape, an arrow, a dart, a dot or a spiral. No puzzle can show loose straight lines that together make a figure.

This spec uses two new terms, to be added to the glossary:

- **stroke**: a straight line at a fixed place of a field, shown or absent.
- **stroke figure**: the strokes a field (or one layer of it) shows together.

A stroke is an element on a place, so rules on places apply to strokes as they are. (The strokes of a spiral keep their meaning: one side of the spiral's polygon.)

The feature offers three layouts of strokes, inspired by the examples:

| Layout | Strokes |
|---|---|
| **Rays** | 8, from a center dot in steps of 45° |
| **Square block** | 12, the edges of a 2×2 block of squares |
| **Diagonal box** | 8: the four sides of a 2:1 rectangle, and four diagonal lines, each from a corner to the middle of a long side; together they make a V and a mirrored V |

Layout and rule are independent: every rule of this feature works on every layout. There are two kinds of rules:

- **Set operation**: one field of each line follows from the other two (first and second example).
- **Two overlaid layers of stroke figures**: each field is the sum of one figure from each layer, shared strokes drawn once (coincidence). Three combinations:
  - two Latin squares (the idea of the third example),
  - a Latin square and a layer that stays the same within each row or within each column,
  - a layer that stays the same within each row and one that stays the same within each column.

The diagonal box always lies in landscape, as in the third example. The third example itself is not copied: figures and fields are drawn at random.

## Clarifications

### Session 2026-12-24

- Q: How should the explanation show which stroke figure belongs to which Latin square? → A: With two small matrices, one per square, each with the solution in it.
- Author feedback on samples: overlaid figures of 4 strokes cannot be separated; a figure of a layer has at most 3 strokes.
- Author feedback on samples: figures of 1, 2 and 3 strokes are to appear in equal shares.
- Author decision: add the combinations Latin square with a constant layer (rows or columns, drawn at random, as is the Latin diagonal), and constant rows with constant columns. Overlaid stroke figures are very hard even with at most 3 strokes; their difficulty must say so.
- Author decision: Latin and constant layers can also take the empty value.
- Q: How often should stroke puzzles appear in normal runs? → A: Each stroke layout has the same chance as any other layout wherever a layout is drawn for these rules; no quota.
- Q: On which levels should stroke puzzles appear? → A: Set operations on the levels of their operator; two overlaid layers on a single high level, kept in the level catalog.
- Q: Which stroke figures may an overlaid layer use on the two box layouts? → A: Connected figures, and pairs of two separate strokes that mirror each other; three strokes must be connected.
- Q: May a puzzle with two overlaid layers of stroke figures also have a hidden field? → A: No, all eight given fields are always visible.
- Q: Do set operation puzzles limit how many strokes a field shows? → A: No extra limit, same freedom as on other layouts. Replaced later: at most 6 strokes (square block: 7), see FR-006.
- Author decision: the novelty of a level is drawn once per seed, so each novelty of a level gets the same share of its puzzles; this holds on every level, not only for stroke puzzles.
- Q: Is a set operation on strokes a puzzle with one figure, also on levels that otherwise draw two? → A: Yes, one figure; the layer logic is to be refactored soon anyway.
- Q: How many options does a stroke puzzle with one figure offer? → A: 8, as these puzzles are hard.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Set operations on rays (Priority: P1)

A player gets a matrix of rays around a center dot, finds that one field of each row or column follows from the other two by a set operation on the rays, and picks the option with exactly the correct rays.

**Why this priority**: It is the simplest layout, uses a rule that already exists, and proves that strokes can be drawn, told apart, verified and explained. It is a playable feature on its own.

**Independent Test**: Generate puzzles pinned to rays with a set operation, solve them by eye and confirm that exactly one option is correct.

**Acceptance Scenarios**:

1. **Given** a set operation on rays, **When** a puzzle is generated, **Then** every field and option shows the center dot and only rays of the 8 directions, the third field of each line follows from the other two, and 8 options are offered.
2. **Given** such a puzzle, **When** the player looks at the options, **Then** each distractor is a ray figure that results from a typical reasoning error, e.g. another operation.
3. **Given** an answered puzzle, **When** the player unfolds the explanation, **Then** it names the operation and the direction, and speaks of lines, never of places.

---

### User Story 2 - Set operations on the square block and the diagonal box (Priority: P2)

A player gets a matrix whose fields show some strokes of one of the two box layouts, and finds the set operation on those strokes.

**Why this priority**: Same rules as User Story 1 on two more layouts. The figures look like new shapes, so seeing that the strokes are the elements is part of the puzzle.

**Independent Test**: Generate puzzles pinned to each of the two layouts with a set operation and solve them by eye.

**Acceptance Scenarios**:

1. **Given** a set operation on one of these layouts, **When** a puzzle is generated, **Then** every stroke in every field and option is one of the layout's strokes and lies at the same position in all of them.
2. **Given** two collinear neighboring strokes (two edges of the block), **When** both are shown, **Then** they look like one continuous line, and the puzzle is still solvable, since each stroke follows the rule on its own.

---

### User Story 3 - Two overlaid layers of stroke figures (Priority: P3)

A player gets a matrix in one of the three layouts. Each field is the sum of two stroke figures, one from each layer of one of the three combinations. The player separates the two and picks the option that adds the two missing figures.

**Why this priority**: The hardest of the rules. It needs the drawing from the other stories, plus figures as the values of a layer rule and coincidence between them.

**Independent Test**: Generate puzzles of this kind on each layout, confirm that they pass verification and solve them by eye.

**Acceptance Scenarios**:

1. **Given** one of the three combinations, **When** a puzzle is generated, **Then** each layer has three different figures that follow its rule (Latin: once in every row and column; constant: one figure per row or per column), and every field shows their sum, shared strokes drawn once.
2. **Given** such a puzzle, **When** it is verified, **Then** no other reading of the given fields leads to a different option.
3. **Given** an answered puzzle, **When** the player unfolds the explanation, **Then** it shows each layer as a small matrix of its own, the solution included, and says that every field is the sum of both.

---

### Edge Cases

- The empty values of two layers meet, so a whole field is empty (rays: only the center dot): allowed, also as the solution.
- A set operation leaves a field empty: allowed, at most 2 fields of a matrix. Author decision (2026-12-24): a field or option of a single set operation shows at most 6 strokes (square block: 7), 0 and 1 included.
- Two different options or fields must never look the same, whatever their strokes (e.g. collinear strokes that merge into one longer line).
- Two figures of an overlaid puzzle can add up to the same picture as two others, or one figure can lie fully within the other: the puzzle is only valid if the matrix as a whole has one solution.
- A layer has only three figures in the matrix, and two layers with three variants each cannot fill 8 options: each layer needs at least one plausible fourth figure that is not part of its layer.
- In the diagonal box the four diagonal lines cross each other: each must be recognizable as shown or absent, also when the other three are shown.
- On rays all strokes meet at the center, so two overlaid figures may be hard to separate by eye. If a review shows that, this combination is left out.
- The hidden field: a set operation on strokes may have one, under the same conditions as that operation on places; two overlaid layers of stroke figures never have one.

## Requirements *(mandatory)*

### Functional Requirements

**Drawing**

- **FR-001**: The system MUST draw stroke figures in the three layouts of the table above: rays, square block and diagonal box.
- **FR-002**: In every layout each stroke MUST lie at the same position and have the same length in every field and option of a puzzle. The diagonal box MUST be drawn in landscape.
- **FR-003**: Ray figures MUST show a center dot in every field and option; the dot is the anchor and carries no rule.
- **FR-004**: Strokes MUST be solid black lines of one width, with no fill, line style or width rule.
- **FR-005**: Every stroke MUST be recognizable as shown or absent at the size of a field and of an option, checked by eye.

**Rules**

- **FR-006**: On all three layouts, the system MUST support the set operations that keep only occupied places meaningful: OR, AND, XOR and erasure, by row and by column. A field or option of a set operation shows at most 6 strokes (square block: 7); in a drawn field every number of strokes from 0 on is equally likely, and at most 2 fields of a matrix are empty (author decision, 2026-12-24, replacing the clarification of no extra limit).
- **FR-007**: On all three layouts, the system MUST support two overlaid layers, each over three stroke figures and drawn as their sum, in the three combinations of the Background: Latin and Latin, Latin and constant, constant rows and constant columns. Where one Latin square is combined with a constant layer, the diagonal of the Latin square (the one its equal figures lie on) and the direction of the constant layer (rows or columns) MUST each be drawn at random. Two layers of the same kind MUST run in different directions: two Latin squares on opposite diagonals, two constant layers as one by rows and one by columns. In the same direction their sum is a single rule, and the layers cannot be told apart. Such a puzzle MUST NOT have a hidden field.
- **FR-008**: The figures of a layer MUST be drawn at random from those that read as one unit, of 1 to 3 strokes, or empty. On the square block and the diagonal box these are connected figures (strokes that touch or cross) and pairs of two separate strokes that mirror each other; three strokes MUST be connected. On rays, where all strokes are connected, these are mirror-symmetric figures. In both kinds of layer, Latin and constant, empty MUST be a possible one of the three values; the sizes 0 (empty) to 3 MUST be equally likely. A single stroke and empty always read as one unit.

**Options and verification**

- **FR-009**: Every stroke puzzle MUST pass the same guarantees as other puzzles: one correct option, no counter-rule leading elsewhere, distractors that each show a typical reasoning error.
- **FR-010**: Every stroke puzzle MUST offer 8 options, with the solution exactly once, also with only one figure. With two overlaid layers the options combine correct and wrong figures of both layers.
- **FR-011**: A draw whose fields can be split into two layers of any of the three combinations in ways that lead to different solutions MUST be rejected.

**Generation and presentation**

- **FR-012**: Stroke puzzles MUST come from the generator like all others, reproducible by seed, with layout and rule selectable on the command line for tests and replays.
- **FR-013**: In normal runs, a set operation on strokes MUST appear on the levels of that operator, as the novelty of the puzzle, and puzzles with two overlaid layers of stroke figures MUST appear only on the one high level set for them in the level catalog, as the novelty of the puzzle. Where a layout is drawn for these rules, each stroke layout MUST have the same chance as any other layout.
- **FR-016**: The difficulty of overlaid stroke figures MUST grow with the number of Latin layers and with the strokes the fields show. Author decision (2026-12-24): a Latin layer weighs 10, a constant one 5, each stroke a field shows on average 3; a single set operation adds 1 per stroke.
- **FR-014**: The explanation of an answered puzzle MUST describe a set operation in words, naming the strokes "lines". For two overlaid layers it MUST show one small matrix per layer, holding only that layer's figures and its figure of the solution; figures are not named in words. These matrices reach the player no earlier than the explanation.
- **FR-015**: The chat skill and the website MUST show stroke puzzles, their solved matrix and their explanation like any other puzzle.

### Key Entities

- **Stroke layout**: a named set of strokes and where each lies in a field (rays, square block, diagonal box), with the symmetries a rule or a player can see.
- **Stroke figure**: the set of shown strokes of one layer in one field.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The first two example puzzles can be reproduced, matrix and solution, with 8 options that keep the solutions at F and B, and pass verification.
- **SC-002**: For each combination of layout and kind of rule that is kept, 20 puzzles with different seeds generate without failure.
- **SC-003**: In a review by eye of 10 puzzles per layout, the author can tell every stroke and finds exactly one correct option in each.
- **SC-004**: A stroke puzzle is generated as fast as other puzzles: within the existing work budget, with no run stopped by the cutoff.
- **SC-005**: Existing puzzles keep their level and difficulty rules; no existing puzzle check is loosened. A seed may give another puzzle than before, since its novelty is drawn once (see Clarifications).

## Assumptions

- Set operations on empty places (NOR, XNOR, NOT) are out of scope: they need the absent strokes to be shown faintly. They can follow later.
- Stroke figures use the whole field: no stroke layer beside or around another layer, no nesting, no noise. A set operation on strokes is therefore a puzzle with that one figure, also on levels that otherwise draw two.
- Other rules on strokes (progression, rotation of a figure, arithmetic, side as sign) are out of scope.
- Generated puzzles follow the same style as existing ones, so they need not match the examples pixel by pixel; every stroke puzzle offers 8 options, not 6 as in the examples.
- The examples are inspiration for the rule types; no puzzle of the source is copied into the served pool.
