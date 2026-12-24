# Feature Specification: Post-Processing and Offset Draws, Erasure Rename

**Feature Branch**: `014-post-processing-chance`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "25%", following the question "that is too much post processing. could we draw separately whether post processing happens at all?"; added afterwards: "how can we make the offset less likely, e.g. 50% is offset 0"; "also add to spec to refactor/rename the diff"

## Clarifications

### Session 2026-12-24

- Q: Should the generator still draw sum and difference rules where one field plays no part, or where both fields are subtracted? → A: No. It draws only field 1 + field 2, field 1 − field 2, field 2 − field 1 and the absolute difference, each with or without an offset.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fewer post-processed rules (Priority: P1)

A player on the upper levels meets post-processing as one kind of rule among several, not in most puzzles with a set operation. Today each operation has one plain variant and up to eight post-processed ones, all equally likely, so post-processed variants win most draws. Whether a layer's rule is post-processed becomes a draw of its own, with a chance of 25%.

**Why this priority**: This was the first change asked for.

**Independent Test**: Draw a layer's rule where both a plain and a post-processed variant fit, with the random outcome fixed to each side in turn, and see the matching kind of rule come out.

**Acceptance Scenarios**:

1. **Given** a draw where plain and post-processed variants of the chosen rule family and carrier both fit, **When** the post-processing draw succeeds (chance 25%), **Then** the layer gets a post-processed variant.
2. **Given** the same draw, **When** the post-processing draw fails, **Then** the layer gets a plain variant.
3. **Given** a draw where only post-processed variants fit, as for the post-processing novelty, **When** the rule is drawn, **Then** it is post-processed.
4. **Given** a draw where only plain variants fit, **When** the rule is drawn, **Then** it is plain.

---

### User Story 2 - Fewer offsets in arithmetic (Priority: P2)

A player mostly meets plain sums and differences of counts and sector fills. Today an offset of up to ±3 is added to most of them ("field 1 + field 2 + 2"), which is much harder to spot but rated the same. Whether an arithmetic rule has an offset becomes a draw of its own: offset 0 with a chance of 50%.

**Why this priority**: A second, independent change to the same draw; it delivers value without User Story 1 and the other way round.

**Independent Test**: Draw a rule of an arithmetic family with an offset, with the random outcome fixed to each side in turn, and see offset 0 or another offset come out.

**Acceptance Scenarios**:

1. **Given** a draw where variants with offset 0 and with another offset of the chosen family and carrier both fit, **When** the offset draw succeeds (chance 50%), **Then** the rule has offset 0.
2. **Given** the same draw, **When** the offset draw fails, **Then** the rule has an offset from −3 to −1 or 1 to 3, each as likely as the others that fit.
3. **Given** a constant sum, **When** the rule is drawn, **Then** it is drawn as before, as it has no offset.
4. **Given** any draw, **When** a sum or difference rule comes out, **Then** it is field 1 + field 2, field 1 − field 2, field 2 − field 1 or the absolute difference, with or without an offset, and never one where a field plays no part or both are subtracted.

---

### User Story 3 - "Erasure" instead of "difference" (Priority: P3)

The set operation now called "difference" keeps the places of one field that the other field does not have. It is no arithmetic difference: where only the erasing field has an element, nothing happens. It is renamed to **erasure**, so that "difference" means a subtraction that keeps both sides of the result: of counts, filled sectors, symbol values and side as sign. The rule itself does not change.

**Why this priority**: A change of names only; no puzzle gets easier or harder.

**Independent Test**: Read the explanation, the documentation and the rule names for such a puzzle and find "erasure" everywhere, while the arithmetic rules still say "difference".

**Acceptance Scenarios**:

1. **Given** a puzzle where field 2 erases from field 1, **When** its explanation is shown, **Then** it names the erasure and says which field erases from which.
2. **Given** a puzzle with a difference of counts, symbol values or side as sign, **When** its explanation is shown, **Then** it still says "difference".

---

### Edge Cases

- The rule types to avoid after a wrong answer leave only one of the two kinds: that kind is drawn.
- A layer is pinned to a rule on request: the pinned rule is used as given, plain or post-processed.
- Rule families without post-processing and without an offset are drawn as before.
- Which of several post-processed variants comes out (turn, mirroring, complement) stays equally likely among those that fit.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When both plain and post-processed variants of the drawn rule family and carrier fit, the generator MUST first decide between the two kinds, post-processed with a chance of 25%, and only then draw a variant of that kind.
- **FR-002**: When only one of the two kinds fits, the generator MUST draw from it.
- **FR-003**: The decision MUST apply to every rule family that offers post-processing: set operations, arithmetic with symbol values and side as sign.
- **FR-004**: The chance MUST have one named home, so that it can be tuned.
- **FR-005**: Which rule types are new on a level, how often each is drawn, the difficulty of every rule and the checks of the verifier MUST stay unchanged.
- **FR-006**: The same request with the same seed MUST still give the same puzzle on every machine.
- **FR-007**: The shipped skill and the generator documentation MUST describe and behave like the new draw.
- **FR-008**: When variants with offset 0 and with another offset of the drawn rule family and carrier both fit, the generator MUST first decide between the two kinds, offset 0 with a chance of 50%, and only then draw a variant of that kind. When only one kind fits, it MUST draw from it. This chance MUST have one named home too.
- **FR-009**: The glossary MUST define "offset", and the documentation of the rules MUST say that sums and differences may have one.
- **FR-010**: The set operation on places now called "difference" MUST be called "erasure", in both orders, wherever it is named: rule names, rule types, explanations, documentation, glossary and the shipped skill.
- **FR-011**: "Difference" MUST remain the name of the subtractions of counts, filled sectors, symbol values and side as sign.
- **FR-012**: The format numbers of puzzles and their explanation data MUST stay at 1. Old operation names and rule types need not be readable.
- **FR-013**: The rename MUST NOT change what an erasure does, its level, its difficulty or how often it is drawn.
- **FR-014**: The generator MUST draw no sum or difference rule other than field 1 + field 2, field 1 − field 2, field 2 − field 1 and the absolute difference, each with or without an offset. The verifier MUST still consider the others as counter-rules.

### Key Entities

- **Erasure**: the set operation whose result has the places of one field, minus those the other field also has.
- **Plain variant**: a rule whose operation result is used as it is.
- **Post-processed variant**: the same rule with a step applied after the operation, e.g. mirroring.
- **Offset**: a fixed number from −3 to 3 added to the result of a sum, difference or absolute difference.

## Success Criteria *(mandatory)*

### Measurable Outcomes

Shares of puzzles with a post-processed set operation, measured once over 20,000 drawn blueprints per level:

- **SC-001**: Level VII falls from 37.8% to 25% (±3 percentage points).
- **SC-002**: Level VIII falls from 47.5% to 18% (±3 percentage points).
- **SC-003**: Levels IX and X fall from 9.5% and 8.1% to 5% and 4% (±3 percentage points).
- **SC-004**: Levels V and VI stay at 0%, and the share of puzzles with any set operation stays within 1 percentage point of today's on every level.
- **SC-005**: Every level still produces verified puzzles within the generator's time limit for all seeds of the generator gate.

- **SC-006**: Among layers with a sum or difference rule, the share with offset 0 rises from 14–17% today to 50% (±3 percentage points) on levels V to IX. Measured after implementation: 49–53%, and 55% on level VII, which was accepted: there, rules with an offset more often find no values.

## Assumptions

- The post-processing novelty of level VII stays as it is: a puzzle drawn for it is always post-processed. This is why level VII stays higher than the levels above it.
- Post-processing of symbol and side-as-sign rules follows the same chance, as in the simulation the 25% was chosen from.
- The measured shares are of blueprints, before values are drawn and the verifier runs; shares in finished puzzles may differ somewhat.
- Difficulty stays the same with and without an offset.
- The offset shares count layers for which values could be drawn, before the verifier runs.
- The rename covers internal names too, not only the wording: the operations become `firstErasedBySecond` and `secondErasedByFirst`, and the rule type `xorDifference` becomes `xorErasure`. The same order names on the differences of symbol values and side as sign stay.
- A new, real difference on places is out of scope: on filled or empty places it cannot be told apart from the rules there are.
- A given seed gives a different puzzle than before. That is accepted.
- Every puzzle is regenerated after this change, and no puzzle drawn before it stays in the website's stock. Importing only adds puzzles, so the old ones have to be removed separately, with whatever refers to them (attempts, ratings, daily sets, pool renewals).
- The shares are checked by a one-off measurement, not by a test, since distribution tests are not written in this project.
