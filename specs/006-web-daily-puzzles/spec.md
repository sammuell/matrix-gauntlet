# Feature Specification: Web Skeleton and Daily Puzzles

**Feature Branch**: `006-web-daily-puzzles`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "i want to implement slice 2 of the website mvp"

## Scope

Slice 2 of "Website MVP" in `ROADMAP.md`: "Web skeleton and daily puzzles. Hello-world deploy on Infomaniak first,
then the import script, sessions with the anonymous player id, the 4 daily puzzles with explanations, attempt
logging, the rating, and a privacy page for the cookie and the logging (nDSG). Legibility at phone width is checked
by eye on the real page."

What exists already and is reused, not rebuilt:

- The export of slice 1 (`specs/005-puzzle-pool-export`) writes pool records: public SVGs of matrix and options,
  picking columns, and the private answer, blueprint and solution block. The import reads these records; it never
  runs the generator.
- The skill's agent can explain a puzzle from its solution block; it drafts the daily explanations.

What this slice adds:

1. A public website, deployed on the chosen hosting, that proves the hosting runs it (hello world first).
2. An import that loads pool records into the website's store.
3. An anonymous player, recognized again by a cookie.
4. The daily puzzles: the same 4 puzzles for everyone each day, answered one after another, with the solution, an
   explanation and a shareable result.
5. Logging of every attempt, of opened explanations, and an optional rating of how hard a puzzle was.
6. A privacy page.

Out of scope: the gauntlet run (lives, time limit, active pool, rotation, repeat rules, rule type avoided after a
wrong answer) — slice 3; accounts, payments and templated explanations — paid tier; difficulty fitting — offline
analysis after the MVP; the public launch, which follows slice 3; any consent banner or cookie consent; an archive
of earlier daily sets; a dark mode.

## Clarifications

### Session 2026-12-21

- Q: Does the site need consent before it sets its cookie? → A: No. Consent is out of the MVP entirely; the one
  cookie is a technical session cookie, and the privacy page informs about it.
- Q: How long are attempts, ratings and opened explanations kept? → A: No fixed period: kept as long as needed for
  difficulty analysis, and the privacy page says so.
- Q: How do puzzles reach the daily sets? → A: The import puts all puzzles into one stock. Scheduling draws each
  daily puzzle at random from the puzzles of its level never used in a daily set; if none is left, at random from the
  whole stock. Overlap with the run is accepted (KISS).
- Q: What does the site show on a day with no scheduled set? → A: An automatic set drawn from the stock, the same
  for everyone that day, without explanations.
- Q: Do importing, scheduling, loading explanations and reading the numbers happen through scripts or an admin
  page? → A: Scripts only, run by the maintainer; the website has no admin part.
- Q: Can players play the daily sets of earlier days? → A: No. Only today's set can be played; there is no archive.
- Q: Must the site be mobile first, and does it need a dark mode? → A: Mobile first, so it works on a standard
  phone; light mode only, no dark mode in the MVP.
- Q: What does the page show after an answer? → A: The solved matrix: the solution in place of the "?" and the
  hidden field's content, each still marked as the "?" field and the hidden field. The options show which one the
  player chose and whether it was correct; the explanation, if any, follows below the options, folded until the
  player taps it, so opening it can still be logged (FR-023).
- Q: Which font and icons? → A: Inter, self-hosted; Phosphor icons, self-hosted, wherever an icon is used.
- Q: Should the explanation stay folded until tapped, or always be open? → A: Folded below the options; one tap
  unfolds it, and that tap is logged.
- Q: Should a first-time player see how the daily puzzles work? → A: One fixed line above puzzle 1 for everyone,
  e.g. "Find the rule in each row and column, then pick the option that fits the "?". 4 puzzles a day."

## User Scenarios & Testing *(mandatory)*

The users are the players, anonymous, mostly on phones, and the maintainer, who fills the pool, schedules the daily
puzzles and reads the logs.

### User Story 1 - The site is live on the hosting (Priority: P1)

The maintainer deploys a minimal page to the chosen hosting and opens it from a phone over the public address. The
page shows that the server answered, and a change pushed through the same deploy steps shows up.

**Why this priority**: Every other story depends on the hosting running the web app. Proving it first keeps a wrong
hosting choice cheap (the roadmap names a fallback if it fails).

**Independent Test**: Deploy the minimal page, open its public address on a phone, change its text, deploy again,
see the new text.

**Acceptance Scenarios**:

1. **Given** the minimal web app, **When** the maintainer runs the documented deploy steps, **Then** the page is
   reachable over HTTPS at the public address.
2. **Given** a deployed page, **When** a changed version is deployed, **Then** the new version is served and the
   server keeps running after a restart of the hosting.
3. **Given** the deployed app, **When** it is asked whether it can reach its data store, **Then** it reports yes or
   no without exposing any secret.

---

### User Story 2 - Play today's daily puzzles (Priority: P1)

A player opens the site and gets today's 4 puzzles, levels I, III, V and VII in ascending order. For each one they
see the matrix and the options, tap an option, and see at once whether it was correct, the solved matrix, their
choice and the solution marked among the options, and an explanation they can unfold. A wrong answer does not stop the set. After the fourth puzzle they see their
result, the correct count and the total time ("3/4 in 6:12"), and can share it.

**Why this priority**: The daily puzzles are the MVP's product until slice 3; they are what makes players return.

**Independent Test**: With one scheduled daily set, a fresh browser plays all 4 puzzles, sees each solution and
explanation, and gets a result that matches the answers given and the server's time.

**Acceptance Scenarios**:

1. **Given** a scheduled set for today, **When** a new player opens the site, **Then** they see puzzle 1 of 4, level
   I, with its matrix and options, and nothing that reveals the solution.
2. **Given** a puzzle on screen, **When** the player taps an option, **Then** the server checks it and the page
   shows correct or wrong and the solved matrix, marks the player's choice and the solution among the options, and
   offers the explanation below the options, unfolded by one tap.
3. **Given** a wrong answer on puzzle 2, **When** the player continues, **Then** puzzle 3 follows; the set goes on.
4. **Given** the fourth answer, **When** the result appears, **Then** it shows the correct count out of 4 and the
   total time from the first puzzle shown to the last answer, as measured by the server.
5. **Given** the result, **When** the player taps share, **Then** they get a short text with the date, the count,
   the time and one mark per puzzle (correct or wrong), and no picture or hint of any solution.
6. **Given** a player in the middle of the set, **When** they reload or come back later the same day, **Then** they
   continue at the same puzzle, which shows the same time it was first shown; answered puzzles cannot be answered
   again.
7. **Given** a player who finished today's set, **When** they open the site again today, **Then** they see their
   result and that the next set starts at midnight, Swiss time (FR-021), not a new set.
8. **Given** the next day, **When** the same player returns, **Then** they get the new set and the visit counts as
   a return visit.

---

### User Story 3 - The maintainer fills the pool and schedules daily sets (Priority: P1)

The maintainer imports exported pool records into the site's store. Once a week, in one sitting, they schedule the
daily sets for the coming days: each day gets 4 puzzles of levels I, III, V and VII drawn from the stock, the
skill's agent drafts an explanation for each from its solution block, the maintainer reviews and corrects them, and
the sets with their explanations are loaded into the site.

**Why this priority**: Without imported puzzles and scheduled sets, User Story 2 has nothing to serve.

**Independent Test**: Import an export file twice, see each puzzle stored once; schedule 7 days of sets; each day
serves its own set and no set is visible before its day.

**Acceptance Scenarios**:

1. **Given** an export file, **When** the import runs, **Then** every record is stored once, keyed by level, seed
   and generator version, with its public and private parts kept apart.
2. **Given** the same file again, **When** the import runs, **Then** nothing changes and it reports the records it
   skipped as already present.
3. **Given** a record of a definition format the import does not know, **When** the import reads it, **Then** it
   refuses that record by name and imports none of the file.
4. **Given** puzzles in the stock, **When** the maintainer schedules the coming days, **Then** each day gets one
   puzzle per daily level, drawn at random from the puzzles of that level never used in a daily set.
5. **Given** a scheduled set, **When** its explanations are loaded, **Then** each puzzle of the set has exactly one
   reviewed explanation; a scheduled set without all 4 explanations cannot go live.
8. **Given** no set scheduled for today, **When** the first player of the day opens the site, **Then** the site
   draws an automatic set from the stock by the rule of FR-008, without explanations, and serves it to everyone
   that day.
6. **Given** a set scheduled for a future day, **When** anyone asks the site for it before that day, **Then** the
   site does not serve it.
7. **Given** a level with no puzzle left that was never used in a daily set, **When** the maintainer schedules,
   **Then** a puzzle of that level is drawn at random from the whole stock, and scheduling says so.

---

### User Story 4 - Every attempt and rating is logged (Priority: P2)

Each served puzzle and each answer is recorded for the anonymous player, along with whether the explanation was
opened. After each answer the player may tap an optional rating "How hard was it?" from 1 to 5.

**Why this priority**: The MVP measures whether people play and come back, and collects the data for difficulty
tuning. Playing works without it, so it follows the playable set.

**Independent Test**: Play a set, rate two puzzles, open one explanation; the log holds 4 attempts with served and
answered times, the option, correct or not, 2 ratings and 1 opened explanation, all tied to one player id.

**Acceptance Scenarios**:

1. **Given** a served puzzle, **When** it is answered, **Then** the log holds player id, puzzle, daily set, time
   served, time answered, option chosen, correct or not, and timed out (always no for daily puzzles).
2. **Given** an answered puzzle, **When** the player taps a rating, **Then** it is stored as the player's one rating
   for that puzzle; a later tap replaces it.
3. **Given** an answered puzzle, **When** the player skips the rating, **Then** nothing is stored and nothing blocks
   the next puzzle.
4. **Given** an answered puzzle, **When** the player opens its explanation, **Then** that it was opened is logged
   once per player and puzzle.
5. **Given** the log, **When** the maintainer queries it, **Then** they can count players per day, return visitors
   and finished sets.

---

### User Story 5 - Players know what is stored (Priority: P2)

A link on every page leads to a privacy page that states, in plain language, what the cookie holds, what is logged,
why, for how long, who processes it and how to reach the maintainer, as the Swiss data protection act (nDSG) asks.

**Why this priority**: Required before anyone outside the maintainer plays; not needed for the daily set to work.

**Independent Test**: Open the privacy page from the daily puzzle page and from the result; every item in the log
and the cookie is named there.

**Acceptance Scenarios**:

1. **Given** any page, **When** the player looks for privacy information, **Then** a link to the privacy page is
   visible without scrolling past the puzzle.
2. **Given** the privacy page, **When** read, **Then** it names the cookie, its purpose and lifetime, each logged
   item, the purpose of the logging, the retention, the hosting location and a contact.
3. **Given** a player who clears their cookies, **When** they return, **Then** they start fresh as a new anonymous
   player, as the page says.

---

### User Story 6 - Puzzles are legible on a phone (Priority: P3)

The maintainer opens the daily puzzles on a standard phone and checks by eye that every matrix and option is
readable and tappable without zooming.

**Why this priority**: Slice 1 moved this check to the real page; it tunes layout, not function.

**Independent Test**: View a set of puzzles from each daily level at 360 px and 430 px width; note any field or
option that is too small and fix the layout.

**Acceptance Scenarios**:

1. **Given** a phone-width screen, **When** a daily puzzle is shown, **Then** the matrix fits the width and all
   options are visible with at most one scroll, each large enough to tap.
2. **Given** a phone set to dark mode, **When** a puzzle is shown, **Then** the page stays light and strokes, fills
   and hatching keep their contrast.

---

### Edge Cases

- No set is scheduled for today: the site draws an automatic set without explanations (FR-030); the maintainer can
  see in the log that it happened.
- A player starts the set before midnight and finishes after: the set they started stays theirs and the result
  counts for its date.
- Two tabs answer the same puzzle: only the first answer counts; the second tab shows the recorded answer.
- An answer for a puzzle that was not served to this player, or for another day's set: refused, and the page shows
  the player's current state with a short notice (FR-040).
- Cookies blocked: the player can still view the puzzles but progress is not kept; the page says why (FR-040).
- A player id cookie that the server does not know (expired, forged or from a reset store): treated as a new player.
- Time between serving and answering is very long (tab left open overnight): recorded as it is; the result shows
  the total time.
- No puzzle of a level is left that was never used in a daily set: scheduling draws any puzzle of that level from
  the stock and reports it, so the maintainer can export more.
- An explanation contains an error found on or after its day: loading a corrected explanation file replaces the text
  (FR-039); the attempt log is unaffected.
- Bots or repeated requests: out of scope for the MVP beyond what the hosting offers; noted for later.

## Requirements *(mandatory)*

### Functional Requirements

**Hosting**

- **FR-001**: The web app MUST be deployable to the chosen hosting by documented steps, served over HTTPS, and keep
  running across hosting restarts.
- **FR-002**: Secrets (store credentials, cookie signing key) MUST stay out of the repository and out of every page.

**Pool import**

- **FR-003**: The import MUST read export files of slice 1 record by record and store each puzzle once, keyed by
  level, seed and generator version; running it again MUST change nothing.
- **FR-004**: The import MUST refuse a file holding a record of an unknown definition format, and import none of
  that file.
- **FR-005**: The import MUST put every puzzle into the one general stock; there is no separate daily reserve.
- **FR-006**: The answer, blueprint and solution block MUST be stored so that no page or response before an answer
  can contain them.

**Daily sets**

- **FR-007**: Each calendar day MUST have at most one daily set of 4 puzzles, levels I, III, V and VII, read from one
  table, the same for every player.
- **FR-008**: Scheduling MUST draw each puzzle at random from the puzzles of its level never used in a daily set;
  a puzzle counts as used as soon as it is in any set, scheduled for a future day included. When none is left, it
  MUST draw at random from all puzzles of that level and report it. Days that already have a set MUST be left
  unchanged and listed, so scheduling the same days twice changes nothing.
- **FR-009**: A scheduled set MUST NOT go live without one reviewed explanation for each of its 4 puzzles; only an
  automatic set (FR-030) has none.
- **FR-010**: The site MUST NOT serve a set, its puzzles or its explanations before the set's day.
- **FR-011**: Being in a daily set MUST NOT remove a puzzle from the stock; the run of slice 3 may draw it.
- **FR-012**: Daily sets and their explanations MUST NOT be committed to the repository ahead of their day.
- **FR-030**: On a day with no scheduled set, the site MUST draw one automatic set from the stock by the rule of
  FR-008, the same for every player that day, without explanations, and MUST log that it did. A scheduled set that
  is not ready when its day begins MUST become an automatic set: same puzzles, no explanations, logged the same way.
- **FR-039**: Loading explanations MUST make a scheduled set ready once all 4 are present, and MUST replace the text
  of an explanation already loaded, also on or after the set's day, to correct it. Explanations for an automatic set
  MUST be refused.

**Playing**

- **FR-013**: A first visit MUST create a server-side session behind a technical session cookie; the session holds
  an anonymous player with a random id. No name, email or other personal detail is asked for.
- **FR-014**: The server MUST hold each player's progress in the day's set; a reload MUST show the same puzzle with
  the time it was first shown.
- **FR-015**: Only the matrix and option pictures MUST reach the player before they answer.
- **FR-016**: The server MUST check each answer; the first answer to a puzzle is final.
- **FR-017**: After each answer the page MUST show, in this order: the headline ("Correct" or "Wrong. The solution
  is X."), the solved matrix (FR-034), the options with the player's choice and the solution marked (FR-035), the
  puzzle's explanation folded until the player taps it (in an automatic set: "No explanation was written for this
  day."), the rating (FR-024), and the button to the next puzzle or the result. A reload of an answered puzzle MUST
  show the same feedback, with the explanation folded again and the rating already given.
- **FR-034**: The solved matrix MUST show the solution in the "?" field and the content of the hidden field, if any.
  The "?" field MUST carry a thick frame in the same green as the solution's marking among the options; the hidden
  field MUST keep its hatching as a band along the inside of its frame, leaving its content free. It MUST be served
  only after the answer.
- **FR-035**: Among the options, the solution and the player's choice MUST be marked, each by color, a symbol and a
  label, so the marking does not rely on color alone; the other options are shown lighter, with every element still
  visible.
- **FR-037**: Above puzzle 1 the page MUST show one fixed line saying how the puzzles work, the same for every
  puzzle and player and never a hint about the puzzle. The introduction of each puzzle is only its number in the set
  and its level, plus, when the puzzle has a hidden field, the skill's fixed sentence about the hatching
  (constitution V).
- **FR-018**: A wrong answer MUST NOT end the set; there are no lives and no time limit.
- **FR-019**: After the fourth answer the page MUST show the correct count and the total time, measured by the
  server from the first puzzle shown to the last answer.
- **FR-020**: The result MUST be shareable as a short text of four lines: "Matrix Gauntlet" and the date, the count
  and time ("3/4 in 6:12"), one mark per puzzle in order (green square correct, red square wrong), and the site's
  address; it reveals no solution. Where the device offers sharing, the share button uses it; otherwise it copies
  the text; where neither works, the text is shown ready to copy.
- **FR-021**: A player who finished today's set MUST see their result instead of a new set until the next day, with
  the fixed line "New puzzles at midnight, Swiss time."
- **FR-032**: Only today's set MUST be playable; the site MUST offer no archive of earlier sets. A set started
  before midnight may still be finished (Edge Cases).

**Logging and rating**

- **FR-022**: Every served puzzle and answer MUST be logged with player id, puzzle, daily set, served time, answered
  time, option, correct, and timed out.
- **FR-023**: The tap that unfolds an explanation MUST be logged once per player and puzzle.
- **FR-024**: After every answer the player MUST be offered an optional rating from 1 to 5; one rating per player and
  puzzle is kept, the latest tap wins, and skipping it blocks nothing.
- **FR-025**: The log MUST let the maintainer count per day: players who visited; started (answered at least one
  puzzle of that day's set); finished (answered all 4); returned (visited that day and on an earlier day).

**Maintainer tools**

- **FR-031**: Import, scheduling, loading explanations and the counts of FR-025 MUST be commands the maintainer
  runs; the website MUST have no admin page, admin login or upload.
- **FR-038**: A deploy MUST apply database changes before the new version is served; if a change fails, the deploy
  MUST stop with the previous version still served, and running it again after the fix MUST be safe. A backup of the
  database MUST be taken before each deploy that changes it.
- **FR-026**: The log MUST NOT hold IP addresses or other identifiers beyond the random player id.

**Privacy**

- **FR-027**: Every page MUST link to a privacy page naming the cookie, its purpose and lifetime, each logged item,
  the purpose, the retention (no fixed period: as long as difficulty analysis needs the data), the hosting location
  and a contact.
- **FR-028**: The site MUST set only one cookie, a technical session cookie, and MUST NOT ask for consent or show a
  consent banner; the privacy page informs about it.

**Legibility**

- **FR-029**: The site MUST have a light mode only and stay light when the device is set to dark mode. Puzzle
  pictures MUST scale to the page width; legibility at phone width is checked by eye on the real page.
- **FR-036**: The site MUST use the Inter font and, wherever an icon is used, the Phosphor icon set, both served by
  the site itself; no page loads anything from another host.
- **FR-033**: The site MUST be designed mobile first: every page MUST work on a standard phone, from 360 px to 430 px
  wide in portrait, in the current Safari on iOS and Chrome on Android, without zooming or sideways scrolling. On
  wider screens the same page is shown centered with a maximum width. Options MUST be shown at least 90 px wide, with
  as many per row as fit, at most 4 (3 per row at 360 px, 4 at 430 px); the matrix spans the content width.
- **FR-040**: Notices the player can meet MUST be short, shown above the matrix, and worded as follows: cookies
  blocked: "Your progress can't be saved because cookies are blocked. Allow cookies for this site to play."; refused
  answer: "That answer didn't count. Here's where you are."; set without explanations: as in FR-017.
- **FR-041**: Every tappable element MUST be at least 44 × 44 px. Each option MUST have a text name ("Option A"); the
  matrix MUST have a text alternative that names it without describing its content ("Puzzle matrix, one field
  missing"); after an answer, correct and wrong MUST also be stated in text. Text MUST meet WCAG 2.2 AA contrast.

### Key Entities

- **Puzzle**: one imported pool record. Identity: level, seed, generator version. Public: matrix and option
  pictures. Private: answer, blueprint, solution block. Picking columns from slice 1. All puzzles are in
  one stock; whether a puzzle was used in a daily set is known from the daily sets.
- **Daily set**: the 4 puzzles of one calendar day, one per daily level; a scheduled set has one reviewed
  explanation per puzzle, an automatic set has none.
- **Explanation**: reviewed text for one puzzle of a daily set, drafted from its solution block.
- **Player**: an anonymous random id from the cookie, with the date of its first and last visit.
- **Daily play**: one player's pass through one daily set: progress, answers, start and finish time, result.
- **Attempt**: one served puzzle and its answer for one player: served, answered, option, correct, timed out.
- **Rating**: a player's 1–5 answer to "How hard was it?" for one puzzle.
- **Explanation view**: the fact that a player opened a puzzle's explanation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player can open the site on a phone and finish the 4 daily puzzles without any instruction beyond
  the page itself; a first test group of at least 5 people all finish.
- **SC-002**: Each puzzle and each answer's feedback appears within 1 second on a typical mobile connection.
- **SC-003**: 0 pages or responses before an answer contain the solution, the blueprint or the solution block,
  checked for every puzzle of a scheduled week.
- **SC-004**: 100 % of attempts, ratings and opened explanations made during a test set appear in the log, tied to
  the right player.
- **SC-005**: Importing the same export file twice leaves the store unchanged the second time.
- **SC-006**: From the log the maintainer can answer, for any day, how many players started, finished and returned
  from an earlier day.
- **SC-007**: Every daily puzzle of one scheduled week is readable without zooming at 360 px and 430 px width,
  checked by eye.

## Assumptions

- The hosting, stack and store are those decided in `ROADMAP.md` ("Stack and hosting"); the hello-world deploy
  tests that decision, and the roadmap's fallback applies if it fails.
- One calendar day for everyone, in Swiss time (Europe/Zurich); the set changes at midnight there.
- The site is in English, like the skill; other languages come later.
- The session cookie lasts one year and is renewed on each visit.
- Attempts, ratings and explanation views have no fixed retention period: they are kept as long as difficulty
  analysis needs them, and the privacy page says so.
- Scheduling draws daily puzzles automatically from the stock, and the maintainer reviews explanations by hand, a
  week ahead in one sitting. A puzzle drawn by the fallback gets its explanation the same way.
- A puzzle that a player has met in a run (slice 3) may later be a daily puzzle and the other way round; with
  hundreds of puzzles per level, the chance that this skews ratings is negligible (KISS).
- Explanations follow the skill's explanation style and glossary; templated explanations for every puzzle are not
  part of this slice.
- The introduction of a daily puzzle shows its number in the set and its level, and no lives (daily puzzles have
  none).
- New terms used here (daily set, player id, attempt, rating) get glossary entries in `CLAUDE.md`
  before they appear in code or user-facing text (constitution III).
- Abuse protection beyond the hosting's defaults is not part of the MVP.
- The users of this slice include the maintainer, so the spec names existing project tools and the roadmap's stack
  decisions, as earlier specs of this project do.
