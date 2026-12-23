# Feature Specification: Templated Explanations

**Feature Branch**: `010-templated-explanations`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Templated puzzle explanations. The explanation belongs to the puzzle (not the daily
set) and is used by daily puzzles and the run. Prose is made when it is shown, by a template from the stored solution
block; nothing is stored. Remove the hand-written daily texts entirely (explanation column, maintain explanations,
explanation file, ready condition) and use templates only. Run feedback gets "Show explanation" too. The solution
block gets every fact the templates need before the big export. Explain the rule in words and let the solved matrix
show values where words would be clumsy. English only now; no i18n, but forward compatible: the solution block holds
only language-neutral facts."

## Context

Today only the puzzles of a scheduled daily set have an explanation: a text the skill's agent drafts and the
maintainer reviews. Automatic sets and run puzzles have none. After this feature the website writes every
explanation from the puzzle's solution block with fixed sentence templates, at the moment it is shown.

With no texts to write ahead, scheduling daily sets goes too: every day's set is drawn automatically, and the
difference between scheduled and automatic sets ends.

This replaces, in earlier specs:

- `specs/006-web-daily-puzzles`: the reviewed explanations of scheduled sets (FR-009, FR-039, the explanation parts
  of FR-010, FR-012 and FR-030), and scheduled sets as a whole, with the command that schedules them.
- `specs/008-daily-puzzle-polish`: that automatic sets show no explanation.
- `specs/009-gauntlet-run`: that run feedback shows no explanation (FR text "It MUST NOT show an explanation").

The skill keeps writing its own prose from the solution block.

## Clarifications

### Session 2026-12-22

- Q: Should the server write the explanation text and send only the finished text to the player's browser? → A:
  Yes, server side: the server fills the templates when the player unfolds the explanation and sends plain text.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every daily puzzle explains itself (Priority: P1)

After the rating step a player unfolds "Show explanation" and reads, in words, the rule of each layer of the puzzle.

**Why this priority**: This delivers the explanations; the other stories build on the same texts.

**Independent Test**: Answer the puzzles of any day; each offers an explanation that states the rules of that
puzzle.

**Acceptance Scenarios**:

1. **Given** the feedback of a daily puzzle, **When** the player taps "Show explanation", **Then** they read one
   entry per layer saying what its rule does and whether it runs by row or by column.
2. **Given** a puzzle with several layers, **When** its explanation is read, **Then** each entry names its layer's
   figure so that the reader can tell the layers apart in the matrix.
3. **Given** a puzzle with noise, **When** its explanation is read, **Then** it says which feature changes randomly
   and carries no rule.
4. **Given** a puzzle with a hidden field, **When** its explanation is read, **Then** it says from which rows or
   columns the rules can be found without that field.
5. **Given** the same puzzle served to two players, **When** both unfold the explanation, **Then** both read the same
   text.

---

### User Story 2 - Explanations in the run (Priority: P2)

The feedback of a run puzzle offers "Show explanation" too, so a player learns why the solution is correct before
going on.

**Why this priority**: New for players, and possible only because no one has to write the texts.

**Independent Test**: Play a run with a correct answer, a wrong answer and a timeout; each feedback offers the
explanation.

**Acceptance Scenarios**:

1. **Given** the feedback of a run puzzle after an answer or a timeout, **When** the player taps "Show explanation",
   **Then** the explanation of that puzzle appears.
2. **Given** an open explanation in the run, **When** the player reads for a long time, **Then** no time limit runs;
   it starts only when they go on to the next puzzle.
3. **Given** a run puzzle that is not yet answered or timed out, or whose rating step is not done, **When** anything
   is requested about it, **Then** no explanation reaches the player.

---

### User Story 3 - Nothing to prepare (Priority: P2)

The maintainer no longer schedules days, drafts texts or loads them. Each day's set is drawn automatically.

**Why this priority**: Removes weekly work and a second way of doing the same thing.

**Independent Test**: Do nothing before a new day; its 4 puzzles are served with explanations.

**Acceptance Scenarios**:

1. **Given** the maintainer's commands, **When** their usage is listed, **Then** there is no command for scheduling
   sets or loading explanations, and no explanation file is written or read.
2. **Given** a new day, **When** the first player visits, **Then** one set is drawn and served to everyone that day.

---

### User Story 4 - Reviewing the sentences (Priority: P3)

Before the big export the maintainer reads sample explanations for every kind of rule and arrangement next to their
solved matrix.

**Why this priority**: Templates are reviewed once instead of every text; after the export the facts in stored
puzzles can no longer change.

**Independent Test**: Open the sample page; every rule family and arrangement the generator draws appears with a
solved matrix and its text.

**Acceptance Scenarios**:

1. **Given** the generator, **When** the samples are made, **Then** each rule family and each arrangement appears at
   least once.

### Edge Cases

- A value that words would make clumsy (places, symbols): the text states the rule and refers to the solved matrix
  instead of listing values.
- A rotation is named by the direction the shape points, never as a number.
- A rule that holds only over the whole matrix: the text speaks of the matrix, not of a row or column.
- The "?" on field 1 or 2 of an invertible operation: the sentence still reads correctly for that field.
- A hidden field with no line from which a rule can be found without it: that part of the sentence is left out.
- A player found another rule that leads to the same solution: the explanation states only the intended rule.
- A rule family without a template: the build fails; it cannot reach a player.

## Requirements *(mandatory)*

### Functional Requirements

**Text**

- **FR-001**: The explanation MUST belong to the puzzle: the same text wherever and to whomever the puzzle is shown.
- **FR-002**: The explanation MUST be made from the puzzle's solution block by fixed templates on the server, when
  the player unfolds it. The player's browser receives only the finished text, never the solution block. It MUST NOT be
  stored.
- **FR-003**: An explanation MUST hold, for a puzzle with several layers, a first entry saying how they share the
  field and that each can be solved on its own; then one entry per layer (what the rule does and its direction), an
  entry for noise and one for the hidden field when the puzzle has them, and last the line "Difficulty: N". The words
  that matter most (the layer's name, the direction, what the rule does) MUST stand out in bold.
- **FR-004**: Each entry MUST name its layer in words a player can match to what they see; with several layers no
  two entries may name their figures alike.
- **FR-005**: Values of the solution row MUST be given where they read well as words or numbers (counts, sizes,
  types, directions). Otherwise the text MUST state the rule and leave the values to the solved matrix.
- **FR-006**: A text MUST NOT contain rule ids, internal names, raw value codes or empty placeholders.
- **FR-007**: Every rule family, arrangement and carrier the generator can draw MUST have its template; a missing one
  MUST fail the build.
- **FR-008**: Texts MUST be American English with the terms of the glossary; "template" MUST get its glossary entry
  and "explanation" its new definition.

**Where it appears**

- **FR-009**: The daily feedback MUST offer the explanation, folded, for every puzzle.
- **FR-010**: The run feedback MUST offer it the same way, after an answer and after a timeout, also on the last
  puzzle of a run.
- **FR-011**: No part of an explanation may reach a player before the feedback of that puzzle.
- **FR-012**: Unfolding an explanation MUST be logged once per player and puzzle, in daily puzzles and in the run.

**Solution block**

- **FR-013**: The solution block MUST hold every fact the templates need, so that no template reads the puzzle
  definition or computes a value.
- **FR-014**: The solution block MUST hold only language-neutral facts: identifiers, numbers and positions, no
  English words or phrases meant for reading. Identifiers are translated by the templates, never printed.
- **FR-015**: Each template sentence MUST be a whole sentence with places for facts, not assembled from fragments, so
  that another language can be added later without changing stored puzzles. No language choice is built now.
- **FR-016**: The skill MUST keep working with the changed solution block.

**Removal**

- **FR-017**: The hand-written explanation texts MUST be removed entirely: their storage, the command that loads
  them, the explanation file and the docs on them.
- **FR-018**: Scheduling MUST be removed entirely: its command, the condition that a set needs 4 texts to go live,
  the distinction between scheduled and automatic sets (also in the maintainer's daily numbers) and the docs and
  glossary entries on them.
- **FR-019**: Every day's set MUST be drawn automatically by the existing rule, once for everyone.

### Key Entities

- **Explanation**: the feedback and logic of one puzzle in prose, made from its solution block; not stored.
- **Solution block**: the language-neutral facts of a puzzle's solution: per layer its rule, carrier, direction,
  figure and values; noise; hidden field; difficulty.
- **Template**: a fixed sentence for one kind of fact, filled from the solution block.
- **Explanation view**: the fact that a player unfolded a puzzle's explanation.
- **Daily set**: the 4 puzzles of one day, drawn automatically; holds no texts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % of puzzles exported after this feature have an explanation, in daily puzzles and in the run.
- **SC-002**: Over at least 100 generated puzzles per level, 0 explanations contain an internal name, a raw value
  code or an empty placeholder.
- **SC-003**: The maintainer spends 0 minutes per day or week on explanation texts.
- **SC-004**: The maintainer has read a sample for every rule family and arrangement, and found each correct and
  understandable, before the big export.
- **SC-005**: An explanation appears within 1 second of the tap.

## Assumptions

- Nothing is deployed yet: the database is purged and the pool exported again, so no stored text, explanation view or
  older puzzle is kept or converted.
- Looking at or choosing a day's puzzles ahead is not needed.
- The explanation says nothing about the option a player chose; the marked options already show it. A sentence about
  the chosen option can be added later from the same solution block.
- The difficulty line stays, as in the texts written so far, written "Difficulty: N".
- Explanation views of run puzzles are recorded; the maintainer's daily numbers keep counting daily puzzles only.
- The privacy page already says that opened explanations are recorded.
- Out of scope: other languages, translating the rest of the website, paid features, and changes to the skill's prose.
