# Feature Specification: Deliberate Answer and Rating Step

**Feature Branch**: `007-answer-flow`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "I have some additions to the Matrix Gauntlet UI. Upon manual inspection, I would like
to change the options so that the letter is above the SVG and not below. Secondly, I would like to have a manual
submit. Currently, when you tap an option, even mistakenly, the tap or click directly results in a submit. I would
like to be able to select it first and then have a submit button below. That prevents accidental submit. Thirdly, I
would like to have an intermediate page where I ask the difficulty. So after submission of an answer, but before
showing the solution, I want to have the difficulty rating."

## Scope

Changes to the daily puzzle pages built in slice 2 (`specs/006-web-daily-puzzles`), found by checking the real page
by eye. Three changes:

1. Each option shows its letter above its picture, not below.
2. Tapping an option only selects it; a separate submit button, pinned to the bottom of the screen, sends the
   answer.
3. After the answer is submitted and before the explanation of the answer appears, the player gets a rating step,
   "How hard was it?", on its own.

Everything else of slice 2 stays as it is: server-side checking, the first answer is final, logging, the result,
sharing, privacy. Where this spec changes a requirement of `specs/006-web-daily-puzzles/spec.md` it names it
(FR-017, FR-024, FR-033, FR-035).

Out of scope: the gauntlet run (slice 3), a new rating scale, any change to what is logged beyond the moment the
rating is taken.

## Clarifications

### Session 2026-12-21

- Q: Must the player rate on the rating step, or can they skip it? → A: Optional: grades 1–5 plus a plain "Skip"
  next to them, equally easy to reach.
- Q: Does the rating step show whether the answer was correct? → A: No. It reveals nothing about the answer, not
  correct or wrong, not the solution, until the player rates or skips (FR-009).
- Q: Can the player change the rating after the solution is shown? → A: No. The first rating or skip is final;
  the feedback shows no rating (FR-012).
- Q: Where does Submit sit on a narrow phone? → A: Pinned to the bottom of the screen while the puzzle is
  unanswered, always visible however far the player scrolls (FR-005, FR-007).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose an option before submitting (Priority: P1)

A player looks at the options, taps one, and sees it selected. Changing their mind, they tap another; the selection
moves. Only when they tap "Submit", pinned to the bottom of the screen, is the answer sent. A tap that lands on the wrong option by
accident costs nothing.

**Why this priority**: The first answer is final (FR-016 of slice 2); an accidental tap today loses the puzzle. This
is the change that protects the player's result.

**Independent Test**: On a puzzle, tap option A, then option C, then Submit; the answer recorded is C, and no answer
was recorded before Submit.

**Acceptance Scenarios**:

1. **Given** a puzzle with no option selected, **When** the page is shown, **Then** the submit button is visible
   at the bottom of the screen and cannot be used.
2. **Given** a puzzle, **When** the player taps an option, **Then** that option is marked as selected and nothing is
   sent to the server.
3. **Given** one option selected, **When** the player taps another option, **Then** the selection moves to it; at
   most one option is selected at a time.
4. **Given** an option selected, **When** the player taps Submit, **Then** the selected option is sent as the answer
   and the submit button cannot be tapped again while it is being sent.
5. **Given** an option selected but not submitted, **When** the player reloads the page, **Then** the puzzle is shown
   unanswered with no option selected.
6. **Given** a player using a keyboard or screen reader, **When** they move through the options, **Then** each
   option can be selected, its selected state is announced, and Submit is reached after the options.
7. **Given** an option selected, **When** the player scrolls anywhere on the puzzle page, **Then** Submit stays
   visible at the bottom of the screen and, scrolled to the end, covers no part of the matrix or the options.

---

### User Story 2 - Rate the difficulty before seeing the solution (Priority: P1)

After submitting, the player sees a short page asking "How hard was it?" from 1 to 5, before learning whether the
answer was correct. Once they rate or skip, the feedback follows: headline, solved matrix, marked options,
explanation and the button to the next puzzle.

**Why this priority**: A rating given after the solution is colored by whether the player was right. Asking first
gives the difficulty analysis a cleaner signal, which is why ratings are collected at all.

**Independent Test**: Submit an answer; the next page shows only the rating question and reveals neither correct
nor wrong nor the solution; tap 4; the feedback appears and the log holds rating 4 for that puzzle.

**Acceptance Scenarios**:

1. **Given** a submitted answer, **When** the next page appears, **Then** it shows the puzzle's number and level and
   the rating question with grades 1 to 5, one short line saying the rating helps estimate how hard each puzzle is,
   and nothing that tells whether the answer was correct or what the
   solution is.
2. **Given** the rating step, **When** the player taps a grade, **Then** the rating is stored and the feedback for
   that puzzle appears.
3. **Given** the rating step, **When** the player chooses to skip, **Then** no rating is stored and the feedback
   appears.
4. **Given** the rating step, **When** the player reloads the page or comes back later the same day, **Then** the
   rating step is shown again; the answer stays recorded and cannot be changed.
5. **Given** the feedback after a rating or a skip, **When** it is shown, **Then** it no longer offers the rating;
   it holds, in order, the headline, the solved matrix, the marked options, the explanation and the button to the
   next puzzle or the result.
6. **Given** the fourth puzzle, **When** the player rates or skips, **Then** its feedback appears and leads to the
   result as before; the total time of the result still ends at the fourth answer, not at the rating.

---

### User Story 3 - Letter above each option (Priority: P2)

Each option shows its letter above its picture, so the player reads the name before the figure, the same way on the
puzzle page and in the feedback.

**Why this priority**: A layout fix from the check by eye; it helps reading but does not change what the player can
do.

**Independent Test**: View a puzzle and its feedback at 360 px and 430 px; every option's letter sits above its
picture.

**Acceptance Scenarios**:

1. **Given** an unanswered puzzle, **When** the options are shown, **Then** each option's letter is above its
   picture.
2. **Given** the feedback, **When** the marked options are shown, **Then** each letter, with its symbol, is above
   the picture, and the label ("Your choice", "Solution") still belongs visibly to its option.
3. **Given** a phone 360 px wide, **When** the options are shown, **Then** they still fit as slice 2 requires
   (FR-033) and remain at least 44 × 44 px to tap (FR-041).

---

### Edge Cases

- Two tabs on the same puzzle: one submits; the other's Submit is refused as before (FR-040 of slice 2) and that tab
  then shows the player's current state, the rating step or the feedback.
- The player submits, then leaves before rating: on return the same day they land on the rating step of that puzzle.
- The day changes while the player is on the rating step: the set they started stays theirs (slice 2 edge case);
  they can still rate or skip and see the feedback.
- Tapping a grade twice quickly, or rating or skipping in two tabs: the first rating or skip that reaches the server
  ends the rating step and is final; a later one is ignored and that tab shows the feedback.
- Cookies blocked: the page shows the notice of slice 2; options can be selected but no answer is kept.
- Submit tapped while the network is slow: the button shows it is sending and does not send twice.

## Requirements *(mandatory)*

### Functional Requirements

**Options**

- **FR-001**: Each option MUST show its letter above its picture, on the puzzle page and in the feedback; this
  replaces the order of letter and picture in slice 2's FR-033 and FR-035, whose other rules stay.

**Submitting**

- **FR-002**: Tapping an option MUST only select it; it MUST NOT send an answer.
- **FR-003**: At most one option MUST be selected at a time; tapping another option moves the selection. Tapping
  the selected option again keeps it selected.
- **FR-004**: The selected option MUST be marked by more than color alone (e.g. a frame and a symbol), distinct from
  the markings used after the answer, and its selected state MUST be exposed to assistive technology.
- **FR-005**: A submit button labeled "Submit" MUST be pinned to the bottom of the screen while the puzzle is
  unanswered, visible at every scroll position; it MUST be unusable until an option is selected and, once tapped,
  unusable while the answer is being sent. It is not shown on the rating step, the feedback or the result.
- **FR-006**: The answer MUST be the option selected when Submit is tapped. The selection MUST NOT be stored before
  Submit; a reload shows the puzzle with no option selected.
- **FR-007**: Submit MUST meet the tap size of slice 2's FR-041 and fit the width without sideways scrolling at
  360 px. The page MUST leave room below the last option so the pinned Submit never hides an option, the privacy
  link or any notice when the page is scrolled to its end.

**Rating step**

- **FR-008**: After an answer is accepted, the page MUST show a rating step before any feedback. It shows the
  puzzle's number and level and "How hard was it?" with grades 1 (easy) to 5 (hard), and a plain "Skip" button next
  to them, as easy to reach as a grade.
- **FR-015**: Below the question the rating step MUST show one fixed line saying what the rating is for, the same
  for every puzzle and player: "Your rating helps us estimate how hard each puzzle is." It MUST say nothing about
  the puzzle or the answer.
- **FR-009**: The rating step MUST NOT reveal whether the answer was correct, the solution, the solved matrix or the
  explanation; none of these may reach the player before they leave the rating step.
- **FR-010**: Tapping a grade MUST store it as the player's rating for that puzzle and show the feedback. Skipping
  MUST store no rating and show the feedback.
- **FR-011**: The server MUST hold whether a puzzle's rating step is done; a reload or return before it is done MUST
  show the rating step again, after it is done MUST show the feedback.
- **FR-012**: The rating MUST be given only on the rating step; the feedback MUST NOT offer it. This replaces the
  rating part of slice 2's FR-017 and FR-024: the rating stays optional and one per player and puzzle, but it is
  taken before the feedback instead of with it, and the first rating or skip is final; "a later tap replaces it"
  no longer applies.
- **FR-013**: The feedback after the rating step MUST show, in this order: the headline, the solved matrix, the
  marked options, the explanation (folded, as in slice 2), and the button to the next puzzle or the result.
- **FR-014**: The time of the answer MUST remain the moment Submit was accepted; the time spent on the rating step
  MUST NOT count toward the result's total time.

### Key Entities

- **Attempt** (from slice 2): gains whether its rating step is done (rated or skipped), so the page knows whether
  to show the rating step or the feedback.
- **Rating** (from slice 2): unchanged in content, 1 to 5 per player and puzzle; now given only before the feedback,
  and final once given.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0 answers are recorded from a single tap on an option; every recorded answer follows a Submit.
- **SC-002**: In a test of at least 5 people playing a full daily set on phones, no one reports an answer they did
  not mean to give.
- **SC-003**: 0 rating-step pages or responses contain whether the answer was correct, the solution, the solved
  matrix or the explanation, checked for every puzzle of one daily set.
- **SC-004**: 100 % of ratings given in a test set are stored for the right player and puzzle; 100 % of skips store
  none.
- **SC-005**: A player can submit, rate and reach the feedback in under 10 seconds beyond their thinking time, with
  each step appearing within 1 second on a typical mobile connection.
- **SC-006**: At 360 px and 430 px width, every option shows its letter above its picture and Submit stays visible at
  the bottom of the screen at every scroll position without hiding any option, checked by eye.

## Assumptions

- The rating stays optional, as in slice 2; the step makes it prominent, not mandatory. Skip is a plain secondary
  choice next to the grades.
- Ratings of puzzles answered before this change keep their meaning; no migration of old ratings is needed, though
  the maintainer may note the date of the change for the difficulty analysis, since ratings before it were given
  after seeing the solution.
- Attempts answered before this change and still on feedback count as having their rating step done.
- The rating step is a state of the same daily puzzle page, not a separate address; its wording is English like the
  rest of the site.
- "Submit" is the button's label; "selected" is the state of an option before Submit. If either becomes a glossary
  term, it gets a glossary entry in `CLAUDE.md` before it appears in code (constitution III).
- The users of this change include the maintainer, so the spec names slice 2's requirements by number, as earlier
  specs of this project do.
