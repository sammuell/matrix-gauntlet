# Feature Specification: Puzzle Comments

**Feature Branch**: `016-puzzle-comments`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "i would like to collect feedback. i imaging a feedback input on the rating page and the
solution page of each puzzle."

## Scope

Players can write an optional comment, in the daily puzzles and in the run: about the puzzle, or an idea for the site.
The input is offered twice per puzzle: on the rating step, before the solution shows, and on the feedback page, which
shows the solution. Both show the same comment.

The description calls this "feedback". The glossary already uses that word for what the site shows after the rating
step, so what the player writes is called a **comment** here.

Out of scope: preset reasons to tap, an admin page, a maintainer command, emails about new comments, replies to
players, showing comments to other players, and comments on the start page or the result.

Also in scope since 2026-12-26: what a player sees when the daily set changes while they play or read (User Story 5).
Comments on the feedback page depend on it. The set still changes at midnight in Switzerland, for everyone.

Also in scope since the first version was tried: the layout of both pages and the question of the rating step (User
Story 6). With the comment, the rating step has more than one thing to tap, and nothing said what comes next.

Also in scope, asked for by the maintainer while trying the site: a menu on every page, a tip to guess before the time
runs out, and "End run" in the same style as the comment's link (FR-033 to FR-035).

## Clarifications

### Session 2026-12-26

- Q: What can a player send? → A: Free text only, no preset reasons.
- Q: How do the two inputs of a puzzle relate? → A: One shared comment. What was written on the rating step reappears
  on the feedback page and can be changed there.
- Q: How does the maintainer read the comments? → A: In the database only; no command, no email.
- Q: How prominent is the input? → A: The text box is folded on both pages, behind a link lighter than the buttons, which
  goes away while the box is open (FR-002).
- Q: Does the comment show a note asking for no personal details? → A: No; only the privacy page covers it (FR-005).
- Q: What does the empty text box say, and may comments hold ideas and suggestions? → A: "Unclear, unfair, fun? Any
  ideas?"; ideas are welcome, also about the site (FR-020).
- Q: Where does the comment sit on the rating step? → A: Below the grades, above the main button (FR-021).
- Q: What happens to text typed on the feedback page when the player taps "Next puzzle" without "Save comment"? → A:
  "Next puzzle" saves the text too, then moves on (FR-022).
- Q: Does the feedback page show a stored comment without a tap? → A: Yes, as plain text under "Your comment", with
  "Edit" beside that heading (FR-002).
- Q: What happens when the daily set changes while a player is in the middle of one? → A: Proper handling is part of this
  feature: the player keeps the feedback and the result of the set they finished, and goes to the new set by their own
  tap (User Story 5).
- Q: May rating cost a tap more, so that the rating step has one clear next step? → A: Yes. A tap on a grade only selects
  it; one main button "See solution" sends grade and comment and goes on. Skip goes away: going on without a grade is
  the skip (FR-028, FR-029).
- Q: What does that button promise? → A: The solution, which the next page always shows; the explanation there still
  needs a tap.
- Q: "How hard was it?" mixes effort with whether the player believes they solved it. What does the site ask? → A: "How much
  thinking did it take?", 1 (very little) to 5 (a lot) (FR-030).
- Q: Does the site also ask whether the player guessed? → A: No.
- Q: How does a player get back to the start page from anywhere? → A: By a menu in the top right corner of every page; the
  privacy link moves into it (FR-033).
- Q: What should a player do when the time of a run puzzle is almost up? → A: Rule out options and guess; the run's start
  page says so (FR-034).
- Q: "End run" had a style used nowhere else. Where does it go? → A: It stays on the page, as a link like "Leave a comment",
  not into the menu (FR-035).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Comment with the solution in view (Priority: P1)

A player sees the solution and disagrees, or finds the explanation unclear. They tap "Leave a comment", write a
sentence, save it and go on to the next puzzle.

**Why this priority**: With the solution and the explanation in view the player has the most to say, e.g. that a
second option fits too. It is useful without the input on the rating step.

**Independent Test**: Answer a puzzle, go on without a grade, open the comment on the feedback page, write and save; the
database holds the text for that attempt.

**Acceptance Scenarios**:

1. **Given** the feedback page of a puzzle without a comment, **When** it is shown, **Then** it offers "Leave a
   comment" and no text box.
2. **Given** that link, **When** the player taps it, **Then** an empty text box, "Save comment" and "Cancel" appear in its
   place.
3. **Given** a written comment, **When** the player saves it, **Then** it is stored, the box gives way to the comment as
   plain text and the page confirms it, with the solution, and the explanation if unfolded, still in view.
4. **Given** a player who does not want to comment, **When** they go on to the next puzzle, **Then** it takes no more
   taps than before this feature.
5. **Given** a saved comment, **When** the player reloads the page or returns to it, **Then** the comment shows as plain
   text under "Your comment", with "Edit" beside that heading, which opens the box with the text.
6. **Given** a written or changed comment that is not saved, **When** the player taps "Next puzzle" or "See result",
   **Then** the comment is stored and the next puzzle or the result appears.
7. **Given** an open box with a changed text, **When** the player taps "Cancel", **Then** the box closes, the page shows
   what it showed before the box was opened, and nothing is stored.

---

### User Story 2 - Comment while rating (Priority: P2)

On the rating step a player wants to say what made the puzzle unclear. They select a grade, open the comment, write, and
tap "See solution"; the grade and the comment are sent together. On the feedback page they see their comment and correct
it, now that they know the solution.

**Why this priority**: It catches the impression before the solution colors it, but builds on the comment of story 1.

**Independent Test**: On the rating step write a comment, select 4 and tap "See solution"; the database holds rating 4 and
the comment; the feedback page shows the same text with "Edit" beside its heading; change it, save, and the database holds
the new text.

**Acceptance Scenarios**:

1. **Given** the rating step, **When** it is shown, **Then** the comment is folded behind "Leave a comment".
2. **Given** a selected grade and an open comment with text, **When** the player taps "See solution", **Then** the rating
   and the comment are stored and the feedback appears.
3. **Given** no selected grade and an open comment with text, **When** the player taps "See solution", **Then** the
   comment is stored without a rating and the feedback appears.
4. **Given** a comment sent on the rating step, **When** the player changes it on the feedback page and saves,
   **Then** the new text replaces the old one.
5. **Given** a comment sent on the rating step, **When** the player empties it on the feedback page and saves,
   **Then** no comment is kept for that attempt and the page offers "Leave a comment" again.
6. **Given** a run attempt that timed out, **When** its rating step is shown, **Then** the comment is offered the same
   way.

---

### User Story 3 - Know what happens to a comment (Priority: P2)

A player who wants to know what happens to their comment finds it on the privacy page: that it is stored, why and how
long.

**Why this priority**: Free text is the first thing the site stores that could identify someone. The privacy page
promises today that nothing does, so it must change together with the first comment stored.

**Independent Test**: Open the privacy page and find comments named under what is logged, why and how long.

**Acceptance Scenarios**:

1. **Given** the privacy page, **When** the player reads it, **Then** it lists comments, their purpose and how long
   they are kept, and no sentence on it is contradicted by storing free text.

---

### User Story 4 - Read the comments in the database (Priority: P3)

The maintainer looks through the stored comments and, for each, finds the puzzle, its level, the option the player
chose, whether it was correct and the rating.

**Why this priority**: Without this context a comment like "B fits too" is useless; the context is already stored, so
the comment only has to be tied to it.

**Independent Test**: Leave comments on a daily puzzle and on a run puzzle; with database access alone, list both
with puzzle, level, option, correctness and rating.

**Acceptance Scenarios**:

1. **Given** stored comments of the daily puzzles and the run, **When** the maintainer queries them, **Then** each
   leads to exactly one attempt and from there to its puzzle, answer and rating.
2. **Given** a comment, **When** the maintainer looks at its times, **Then** they can tell whether it was first
   written before the solution was shown and whether it was changed after.

---

### User Story 5 - Finish a daily set across its change (Priority: P1)

A player starts the daily puzzles and the set changes before they are done. That is midnight in Switzerland, but 15:00 in
Los Angeles and 18:00 in New York (winter). They finish their set, read the last solution, see their result, and then
go to the new puzzles.

**Why this priority**: Today such a player rates puzzle 4 and lands on puzzle 1 of the new set, without solution and
without result, and the time of the new puzzle is already running. A comment on that solution would have no page.

**Independent Test**: Start a set before the change, finish it after; without any comment, check feedback, result and
the way to the new set.

**Acceptance Scenarios**:

1. **Given** a set started before the change, **When** the player taps "See solution" on the rating step of its puzzle 4
   after the change, **Then** they see the feedback of that puzzle.
2. **Given** that feedback, **When** they unfold the explanation or tap "See result", **Then** they get the explanation
   and the result of the set they finished.
3. **Given** the result of the previous day's set, **When** it shows, **Then** it offers "Today's puzzles" instead of the
   time of the next set, and the new set's time has not started.
4. **Given** a feedback or result opened before the change, **When** the player reloads it after the change, **Then** the
   same feedback or result shows.
5. **Given** the player opens the daily puzzles from the start page after the change, **When** they have finished the
   previous day's set, **Then** the new set shows; when they have not, they continue the old one, as before.

---

### User Story 6 - Always see the next step (Priority: P1)

A player has answered. The page asks how much thinking it took, offers a comment, and has one button that stands out:
"See solution". They select a grade or not, write something or not, and tap it. On the feedback page, again, one button
stands out: the one that goes on.

**Why this priority**: The first version drew grades, Skip and comment as equal buttons in one stack, and after typing the way
on was further up. Every player passes the rating step after every puzzle, also those who never comment.

**Independent Test**: Without any comment, play one daily puzzle: select a grade, change it, tap "See solution"; the
database holds the last grade. Play a second one and tap "See solution" at once: no rating is stored.

**Acceptance Scenarios**:

1. **Given** the rating step, **When** it is shown, **Then** it asks "How much thinking did it take?" with the grades 1 to 5
   between "very little" and "a lot", none selected, then the comment, then "See solution", the only filled button.
2. **Given** the rating step, **When** the player taps a grade, **Then** it shows as selected, the page stays and nothing is
   stored; a tap on another grade selects that one instead.
3. **Given** a selected grade, **When** the player taps "See solution", **Then** that rating is stored and the feedback
   appears.
4. **Given** no selected grade, **When** the player taps "See solution", **Then** no rating is stored and the feedback
   appears.
5. **Given** the feedback page, **When** it is shown, with the comment folded or open, **Then** explanation and comment are
   set apart from each other, and the main button is the only filled one.

---

### Edge Cases

- Only spaces or line breaks: counts as empty; nothing is stored.
- Text at the length limit: the box takes no more; a request beyond the limit is refused and stores nothing, neither
  comment nor rating.
- Saving fails, e.g. no connection: the page says so and the text stays in the box.
- The player types on the feedback page, then unfolds the explanation: the typed text stays.
- The player types on the feedback page and reloads, closes the page or ends the run: the unsaved text is not stored.
- The player empties a stored comment and taps "Next puzzle": the comment is removed, as with "Save comment".
- Saving fails on "Next puzzle": the player stays on the page with the message and the text, and in a run the next
  puzzle's time has not started.
- The player selects a grade or types on the rating step and reloads or ends the run: neither is stored.
- A selected grade can be changed but not taken back, except by a reload.
- Two tabs on the rating step: the first "See solution" closes it, with its grade and comment; the later tab shows the
  feedback with the stored comment.
- The rating step was left open so long that its set is older than the previous day's: "See solution" says that this
  puzzle is no longer open and how to go on, not that the answer did not count; the text stays.
- Unfolding the explanation fails, e.g. no connection: the page says so and stays, with the text typed in the comment.
- "Save comment" with an empty box where no comment was stored: the box closes and the page confirms nothing.
- Two tabs on the feedback page: the comment saved last is kept; going on in a tab whose text was not changed saves nothing.
- The text holds markup, script or emoji: it is shown to its author exactly as written and has no effect on the page.
- The daily set changes while the player still has the feedback of a finished set open: a comment is still stored, by
  either button, and "See result" leads to the result of that set.
- The set changes a second time while the page is open: its set is now too old, and the daily puzzles show the current one.
- An address names a day that is neither today nor the previous day, or a day the player did not play: the
  daily puzzles show what they show without a day; never another set's feedback under the same puzzle number.
- Two tabs across the change: finishing the old set in one tab does not turn the other tab's old puzzles into new ones.
- The page was left open so long that the site shows this feedback to the player no more (a set older than the previous
  day's, an expired run): "Save comment" says that it could not be saved; the main button goes on without storing.
- The same puzzle comes back in a later run: a new attempt with an empty comment, so an old comment cannot hint at the
  solution before the player rates.
- Cookies blocked, or the attempt is not the player's own: refused like every other action; nothing is stored.

## Requirements *(mandatory)*

### Functional Requirements

**The input**

- **FR-001**: The rating step and the feedback page MUST each offer the comment for every puzzle of the daily puzzles
  and the run, timed-out run attempts included.
- **FR-002**: On both pages the text box MUST be folded on load, behind a link that looks lighter than the buttons. Without
  a stored comment the link reads "Leave a comment" and opens an empty box. With one, which only the feedback page can
  have, the page MUST show the whole comment as plain text under "Your comment", line breaks kept, with a link "Edit"
  beside that heading that puts the box with the text in its place. While the box is open, the link MUST NOT show.
- **FR-003**: Commenting MUST be optional and MUST cost a player who does not comment no tap.
- **FR-004**: The comment MUST be plain text of at most 1,000 characters. The box MUST NOT take more, and the server
  MUST refuse more.
- **FR-005**: The unfolded comment MUST NOT show a note about personal details; the privacy page covers it (FR-016).
- **FR-020**: The text box MUST have the label "Your comment" and, while empty, show the placeholder "Unclear, unfair,
  fun? Any ideas?", the same on both pages. At 360 px width the placeholder MUST be readable in full.
- **FR-021**: On the rating step the comment MUST sit below the grades and above "See solution"; on the feedback page below
  the explanation and above the main button. On both it MUST be set apart from what is above it by a line. Unfolding it
  MUST NOT move the grades.
- **FR-006**: Nothing on the rating step, comment and main button included, MUST reveal or hint at whether the answer was
  correct or what the solution is; its wording MUST be the same for every puzzle and player.

**The rating step**

- **FR-028**: A tap on a grade MUST only select it, shown by a dark frame like a selected option, not by a filling, and
  exposed to assistive technology; at most one grade is selected, none on load, and nothing is stored before "See
  solution".
- **FR-029**: The rating step MUST have one main button, "See solution", active with or without a grade, which stores the
  selected grade, if any, and the comment, if any, and leads to the feedback. It is final. There MUST be no separate Skip.
- **FR-030**: The rating step MUST ask "How much thinking did it take?", with grades 1 to 5, "very little" at 1 and "a lot"
  at 5. It MUST NOT ask whether the player guessed, and shows no line on what the rating is for.
- **FR-031**: On the rating step and the feedback page the main button MUST be the only filled button, at the bottom of the
  page's content and as wide as it. The grades MUST share that width.

**Sending**

- **FR-007**: On the rating step the comment MUST be sent with "See solution", with no send button of its own.
- **FR-008**: On the feedback page a "Save comment" button MUST store the comment, keep the player on the page,
  show the comment as plain text again (FR-002) and confirm it. If no comment was stored before or after, it confirms
  nothing.
- **FR-032**: While the box is open on the feedback page, "Cancel" beside "Save comment" MUST close it, drop the unsaved text
  and store nothing.
- **FR-022**: On the feedback page the main button ("Next puzzle" or "See result") MUST also store the comment if its
  text was changed and not yet saved, and then move on. If the text was not changed, it stores nothing.
  Where FR-011 no longer accepts the comment, the button MUST still move on.
- **FR-009**: Each attempt MUST have at most one comment. Saving on the feedback page, by either button,
  replaces it; saving an empty text removes it. Text of only white space counts as empty.
- **FR-010**: When saving fails, or unfolding the explanation, the page MUST say so truthfully and keep the typed text; on the
  rating step also the selected grade.
- **FR-011**: A comment MUST be accepted only from the player of the attempt, and only while the site shows that
  player the attempt's rating step or feedback page (for daily puzzles, FR-023).

**When the daily set changes**

- **FR-023**: A player who started a daily set MUST be able to see the feedback, explanations and result of that set
  through the day after its day, whether they finished it before or after the change.
- **FR-024**: Closing the last rating step of a set MUST lead to that puzzle's feedback, and "See result" to that set's
  result, also when the set has changed since.
- **FR-025**: The site MUST move a player from a finished set to the new one only by the player's own tap, or when the
  finished set is older than the previous day's. Until then the new set MUST NOT be served, so its time does not start; pointing at a link is
  not a tap.
- **FR-026**: The result of the previous day's set MUST show "Today's puzzles" as its main button in place of the line
  with the time of the next set.
- **FR-027**: Feedback and result pages of the daily puzzles MUST show the same after a reload, as long as FR-023 holds.

**Storing and privacy**

- **FR-012**: A stored comment MUST be tied to its attempt, and so to its player, puzzle, answer and rating.
- **FR-013**: A stored comment MUST keep when it was first written and when it was last changed. Earlier wordings are
  not kept.
- **FR-014**: A comment MUST be shown on the site only to its author, exactly as written and never interpreted as
  markup.
- **FR-015**: The text of a comment MUST NOT appear in the server's log.
- **FR-016**: The privacy page MUST name comments among what is logged, with their purpose (finding unclear or faulty
  puzzles and improving the site) and how long they are kept, and MUST say that a comment holds whatever the player
  writes in it. This changes its statement that nothing identifying is logged.

**Use on a phone and with assistive technology**

- **FR-017**: At 360 px width the stored comment and the text box MUST fit without sideways scrolling, also with a
  long text without spaces, and its buttons and links
  MUST meet the tap size of the site's other buttons (at least 44 × 44 px).
- **FR-018**: The text box MUST have a label, and the link's folded state and the confirmation MUST be exposed to
  assistive technology. Opening the box MUST move the focus into it; closing it moves the focus back to the link.
- **FR-019**: The main button of either page, which holds at the bottom of the screen, MUST NOT cover the text
  box, "Save comment" or "Cancel" when the page is scrolled to them.

**Around the puzzles**

- **FR-033**: Every page MUST have a menu button in its top right corner that opens links to the start page and the privacy
  page. It replaces the link at the bottom of every page and is how a page links to the privacy page
  (`specs/006-web-daily-puzzles/spec.md` FR-027). The button MUST NOT push the puzzle down or narrow the grades (FR-031).
  The menu MUST open without scripts, by keyboard too, and close on Escape, on a tap beside it and when a link is
  followed.
- **FR-034**: The run's start page MUST tell the player to rule out options, guess among the rest and submit when the time
  is almost up, since a wrong guess costs one life, the same as running out of time. The tip MUST NOT name a rule.
- **FR-035**: On the pages of a run in progress "End run" MUST be a link like "Leave a comment", below the main button. It
  opens the confirmation in its place, with the button "End run" and "Cancel". Opening MUST move the focus to "Cancel",
  so that pressing Enter twice does not end the run; closing moves it back to the link. What ending does stays as in
  `specs/009-gauntlet-run/spec.md` FR-018.

### Key Entities

- **Comment**: a player's optional free text about a puzzle or the site, tied to one attempt; at most one per
  attempt. Holds the text, when it was first written and when it was last changed.
- **Attempt** (existing): one puzzle served to a player, in a daily set or a run; gains an optional comment.
- **Rating** (existing): still one grade from 1 to 5, now for how much thinking the puzzle took; independent of the
  comment: either can exist without the other.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player can open, write and save a one-sentence comment in under 30 seconds on a phone.
- **SC-002**: Per puzzle, a player who does not comment needs 1 tap from the rating step to the feedback without a rating,
  as before, and 2 with one, 1 more than before.
- **SC-003**: In a test set of comments from both pages, daily and run, 100 % are stored word for word with the right
  attempt.
- **SC-004**: For 100 % of stored comments the maintainer can find puzzle, level, option, correctness and rating.
- **SC-005**: 0 rating-step pages contain anything about correctness or the solution, comment included, checked for
  every puzzle of one daily set.
- **SC-006**: At 360 px and 430 px width the comment is usable on both pages without anything covered, checked by eye.
- **SC-007**: With the change simulated at each step of a daily set (each puzzle, each rating step, each feedback, the
  result), 100 % of the cases lead through the remaining pages of the set the player started to its result, the
  feedback of puzzle 4 included unless the player had already left it.
- **SC-008**: On the rating step and the feedback page, daily and run, with the comment folded and open, exactly 1 filled
  button shows, and no control that does nothing in that state, checked by eye.

## Assumptions

- The maintainer accepts that one shared comment loses the wording from before the solution once it is changed; the
  two times (FR-013) still tell whether that happened.
- The maintainer accepts one more tap per rating, and perhaps fewer ratings, for a clear next step.
- Asking for effort lessens the bias of "How hard was it?" but does not remove it. A quick guess can look like an easy
  puzzle; the times and the correctness already stored help to tell the two apart.
- Nothing is deployed, so no ratings of the old question mix with the new ones.
- The limit of 1,000 characters is a generous guess for a few sentences typed on a phone.
- One comment per attempt and the length limit bound the volume; no further protection against abuse is planned.
- Comments are kept like the rest of the logged data, without a fixed period. The maintainer can delete a single one
  in the database, e.g. when it holds personal details.
- The comment can be changed for as long as FR-011 accepts it.
- An idea about the site is stored with the attempt it was written on, like any comment; the maintainer sorts comments
  while reading.
- Comments may be written in any language; the site's wording stays English.
- The maintainer reads the comments with their existing database access, so comments get no column in `maintain stats`.
