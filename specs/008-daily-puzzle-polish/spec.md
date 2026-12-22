# Feature Specification: Daily Puzzle Polish

**Feature Branch**: `008-daily-puzzle-polish`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "i want to improve daily puzzle:
* the rating explanation below the rating buttons: Your rating helps us improve estimating how hard each puzzle is.
* Do not show "No explanation was written for this day." just show nothing instead of the explanation
* do not show radio input when selected. the radio should never be visible. it looks weird when its just visible when selected
* the submit button (and next button) should just be sticky if the page has scroll. otherwise, they should be shown directly below the options
* suggest an alternative position of the checkmark. it moves the letter aside."

Reworded 2026-12-22: "Your rating helps us better estimate the difficulty of each puzzle."

Added 2026-12-22: "New puzzles at midnight, Swiss time." -- "replace this with an actual time of the local machine".

## Scope

Six changes to the daily puzzle pages (`specs/006-web-daily-puzzles`, `specs/007-answer-flow`): the wording and
place of the rating explanation, no text where an explanation is missing, no radio symbol on the selected option,
Submit and Next that stick to the bottom only when the page scrolls, marking symbols that leave the option letter
in place, and the time of the next puzzles in the player's own time.

Out of scope: what is logged, the rating scale, the rest of the result page, sharing, privacy, when the
daily set changes (it stays midnight in Switzerland).

## Clarifications

### Session 2026-12-22

- Q: Should the line and background around Submit and Next show only while the button is stuck to the bottom of the
  screen? → A: Yes. In its normal place it is a plain button; the line and white background appear only while it is
  stuck.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Buttons close to the options (Priority: P1)

A player on a tall screen sees Submit right below the options, not far away at the bottom of the screen. On a small
screen, where the page scrolls, Submit stays at the bottom of the screen. The button to the next puzzle behaves the
same way.

**Why this priority**: It affects how every puzzle is played.

**Independent Test**: View an unanswered puzzle and its feedback in a tall and in a short window.

**Acceptance Scenarios**:

1. **Given** a page that fits on the screen, **When** an unanswered puzzle is shown, **Then** Submit sits directly
   below the options, with no large gap and no line between them.
2. **Given** a page taller than the screen, **When** the player is above Submit's own place, **Then** Submit stays
   visible at the bottom of the screen, set off from the content by a line.
3. **Given** a page taller than the screen, **When** the player scrolls to the end, **Then** Submit hides no option,
   notice or privacy link.
4. **Given** the feedback, **When** it is shown, **Then** the button to the next puzzle or the result follows the
   same rules; it stays after the explanation, so without one it sits directly below the options.

---

### User Story 2 - Markings that do not move the letter (Priority: P2)

Each option's letter sits in the same place whether the option is unmarked, selected, correct or wrong. A selected
option shows only its dark frame. After the answer, the ✓ or ✗ stays visible without pushing the letter aside.

**Why this priority**: A visual fix; nothing about playing changes.

**Independent Test**: Select options one after another, then submit; no letter moves.

**Acceptance Scenarios**:

1. **Given** an unanswered puzzle, **When** the player selects an option, **Then** it gets a dark frame, no radio
   symbol appears, and its letter does not move.
2. **Given** a screen reader or keyboard user, **When** they move through the options, **Then** the selected state
   is still announced and keyboard focus is still visible.
3. **Given** the feedback, **When** options are marked, **Then** each marked letter is as centered as an unmarked
   one, and the ✓ or ✗ appears as a round
   badge on the top right corner of the option card.

---

### User Story 3 - Rating explanation below the buttons (Priority: P3)

On the rating step the player reads the question, taps a grade or Skip, and finds the reason for asking below the
buttons.

**Why this priority**: Wording and order only.

**Independent Test**: Submit an answer and look at the rating step.

**Acceptance Scenarios**:

1. **Given** the rating step, **When** it is shown, **Then** the line "Your rating helps us better estimate the difficulty of each puzzle." stands below the grade and Skip buttons, and nowhere above them.

---

### User Story 4 - Nothing where there is no explanation (Priority: P3)

In an automatic set the feedback shows no explanation and no text about its absence.

**Why this priority**: Removes noise; nothing else depends on it.

**Independent Test**: Answer a puzzle of an automatic set and look at the feedback.

**Acceptance Scenarios**:

1. **Given** the feedback of a puzzle from an automatic set, **When** it is shown, **Then** there is no explanation,
   no "Show explanation" button, no replacement text and no empty gap.
2. **Given** the feedback of a puzzle from a scheduled set, **When** it is shown, **Then** the explanation is folded
   behind "Show explanation" as today.

### User Story 5 - Next puzzles in the player's own time (Priority: P3)

On the result page the player reads at what time, on their own clock, the next puzzles come.

**Why this priority**: A wording help for players outside Switzerland; playing does not change.

**Independent Test**: Finish a set with the device set to different time zones.

**Acceptance Scenarios**:

1. **Given** a device in Swiss time, **When** the result is shown, **Then** the line reads "New puzzles at 00:00."
   in the device's time format.
2. **Given** a device in New York in winter, **When** the result is shown, **Then** the line gives 6:00 PM.
3. **Given** a browser without scripts, **When** the result is shown, **Then** the line reads "New puzzles at
   midnight, Swiss time."

---

### Edge Cases

- The window changes height (phone turned, browser bars appearing): Submit and Next follow the current height, and
  the selection is kept.
- The player unfolds a long explanation and the page starts to scroll: Next then behaves as on any scrolling page.
- Narrowest option cards at 360 px: the badge overlaps neither the letter nor the picture, is not cut off at the
  edge of the screen and hides nothing of a neighboring option.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The rating step MUST show "Your rating helps us better estimate the difficulty of each puzzle." below the
  grade and Skip buttons. This replaces the wording and place of FR-015 of `specs/007-answer-flow`.
- **FR-002**: Where a puzzle has no explanation, the feedback MUST show nothing in its place. This replaces the "No
  explanation was written for this day." text of FR-017 of `specs/006-web-daily-puzzles`.
- **FR-003**: No radio input or radio symbol MUST ever be visible on an option. The selected option MUST be marked
  by its frame, which differs from the unselected one in lightness, not in hue alone, and its selected state MUST
  stay exposed to assistive technology. This replaces the symbol of FR-004 of `specs/007-answer-flow`.
- **FR-004**: Submit MUST sit directly below the options when the page fits the screen, and stick to the bottom of
  the screen while the page scrolls and Submit's own place is below the visible area. This replaces the
  always-pinned Submit of FR-005 and FR-007 of `specs/007-answer-flow`; their other rules stay.
- **FR-005**: The button to the next puzzle or the result MUST stick to the bottom of the screen under the same
  condition as Submit.
- **FR-006**: A sticking button MUST hide no content when the page is scrolled to its end. Only while it sticks MUST
  it have a white background and a line above it; in its normal place it is a plain button.
- **FR-007**: The option letter MUST stay at the same place in every state of an option.
- **FR-008**: The solution and the player's answer MUST still be marked by color, symbol and label, as in FR-035 of
  `specs/006-web-daily-puzzles`; the symbol moves to a round badge in the option's marking color, with a white ✓ or
  ✗, overlapping the top right corner of the card.
- **FR-009**: The result page MUST give the time of the next daily set in the time zone and time format of the
  player's device, as "New puzzles at <time>.". Where that time cannot be known, it MUST show "New puzzles at
  midnight, Swiss time.". This replaces the fixed line of FR-021 of `specs/006-web-daily-puzzles`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In every state of an option (unmarked, selected, correct, wrong) its letter is at the same horizontal
  position, checked by eye at 360 px and 430 px.
- **SC-002**: On a screen tall enough for the whole puzzle, Submit is reachable without moving the eyes past empty
  space: the gap below the options is the normal spacing of the page.
- **SC-003**: On a screen too short for the puzzle, Submit is visible at every scroll position above its own place,
  and at the end of the page 0 elements are hidden behind it.
- **SC-004**: 0 pages show a radio symbol or the "No explanation" text.
- **SC-005**: In 3 time zones, among them one with a half-hour offset, the time shown is the device's time at Swiss
  midnight.

## Assumptions

- "Sticky if the page has scroll" means the usual sticky behavior: the button keeps its place in the page and holds
  at the bottom of the screen only while that place is further down.
- The dark frame alone is enough to show the selection, as it differs strongly in lightness from the light frame of
  the other options.
- "No explanation" happens only in automatic sets; scheduled sets go live only with 4 reviewed explanations.
- "Actual time of the local machine" means the time on the player's device at which the next set comes, not the
  current time.
- Only the time is shown, no date or time zone name.
- Layout is checked by eye, as the constitution asks for legibility.
