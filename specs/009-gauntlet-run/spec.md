# Feature Specification: Gauntlet Run

**Feature Branch**: `009-gauntlet-run`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "I would like to implement slice 3, the gauntlet mode from the roadmap. ask clarifying questions"

## Scope

Slice 3 of "Website MVP" in `ROADMAP.md`: "Gauntlet run. Lives, time limit per level, the rule type avoided after a
wrong answer, active pool, rotation and repeat rules." With it the MVP is complete and can be launched.

What exists already and is reused: the pool import, the anonymous player and session, the puzzle page with options
and Submit, the rating step, the solved matrix with marked options, attempt logging and the privacy page
(`specs/006-web-daily-puzzles`, `specs/007-answer-flow`, `specs/008-daily-puzzle-polish`).

What this slice adds:

1. A start page that offers today's daily puzzles and the run.
2. The run: levels I–X, 3 lives, a time limit per puzzle, a result that can be shared.
3. The active pool the run draws from, renewed monthly, and the rules against repeated puzzles.
4. Logging of runs, and the privacy page brought up to date.

Out of scope: accounts, payments, explanations of run puzzles and the paid timer rule (paid tier); limits on the
number of runs; hints; a leaderboard or personal best; choosing a starting level or the number of lives; difficulty
fitting and tuning the time limits (offline, after the MVP); the public launch itself and the open deploy of slice 2.

## Clarifications

### Session 2026-12-22

- Q: How does a player get to the run? → A: A start page with both choices, the daily puzzles and the run, each with
  its state.
- Q: What does a player get when a run ends? → A: A result (level reached, lives left, total solve time), a share
  text like the daily one, and a new run.
- Q: The time limit expires while an option is tapped but not submitted. What happens? → A: A timeout. Only Submit
  counts.
- Q: What does a player find who left in the middle of a run? → A: A run expires, 24 hours after the last action;
  then a new one starts.
- Q: How does the player see the time limit? → A: A countdown, visible all the time; at zero the page switches to
  "Time is up" by itself.
- Q: When does the clock of a run puzzle start? → A: When the player taps "Start run" or "Next puzzle"; there is no
  separate ready page.
- Q: Who renews the active pool? → A: The site, automatically each month; a maintainer command can also do it.
- Q: May a run serve a puzzle of today's or a later daily set? → A: No. Past daily puzzles may appear.
- Q: Can a player end a run early? → A: Yes, after confirming; a new run can then start.
- Q: What does a shared run result look like? → A: Outcome, level or (when won) lives, and time, plus one green or red square per
  puzzle, like the daily text.
- Q: Does the rating step also follow a timeout? → A: Yes, the same as after an answer, with Skip.
- Q: After a wrong answer, how different must the next puzzle's rules be? → A: Only its novelty, the rule or structure
  that is new on the level, differs; its other layers may use the missed rule type.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a run from level I to its end (Priority: P1)

A player starts a run and gets a puzzle of level I with 3 lives. A correct answer takes them one level up. A wrong
answer costs a life, and the next puzzle is of the same level with a different novelty. The run ends with the
correct answer on level X or with the loss of the last life.

**Why this priority**: This is the game the website is named after; everything else in the slice serves it.

**Independent Test**: With a filled active pool, play one run with all answers correct and one with 3 wrong answers;
check levels, lives and the end of each.

**Acceptance Scenarios**:

1. **Given** no run in progress, **When** the player taps "Start run", **Then** a puzzle of level I appears with
   "Puzzle 1", the level and ♥♥♥.
2. **Given** a run puzzle, **When** the player submits an answer, **Then** the rating step follows, and after it the
   feedback: correct or wrong, the solved matrix, the marked options, the lives, and "Next puzzle". No explanation
   and no reasoning is shown.
3. **Given** a correct answer below level X, **When** the player continues, **Then** the next puzzle is one level up
   with the same lives.
4. **Given** a wrong answer with lives left, **When** the player continues, **Then** the next puzzle is of the same
   level, with a different novelty than the one just missed, and one heart is empty.
5. **Given** the correct answer on level X, **When** its feedback is shown, **Then** it leads to the result "You
   beat the Matrix Gauntlet".
6. **Given** a wrong answer with one life left, **When** its feedback is shown, **Then** it leads to the result of a
   failed run, with the level reached.
7. **Given** a run in progress, **When** the player reloads, **Then** they are at the same step with the same level,
   lives and puzzle.

---

### User Story 2 - A time limit per puzzle (Priority: P1)

Each run puzzle has a time limit that grows with the level. The player sees the remaining time. When it runs out,
the puzzle is over and a life is lost.

**Why this priority**: The roadmap's run is timed; without the limit the lives say little.

**Independent Test**: Start a puzzle and wait; reload after half the time; let it expire with an option selected.

**Acceptance Scenarios**:

1. **Given** a run puzzle on screen, **When** time passes, **Then** a countdown shows the remaining time.
2. **Given** an option selected and not submitted, **When** the countdown reaches zero, **Then** the page switches
   by itself to the rating step, the answer counts as a timeout and a life is lost; the feedback says "Time is up."
   and shows the solution.
3. **Given** a puzzle shown a minute ago, **When** the player reloads, **Then** the countdown continues from the
   server's time and does not start again.
4. **Given** a puzzle whose limit has passed while the page was closed, **When** the player returns within the run's
   24 hours, **Then** that puzzle counts as a timeout and the run stands where a timeout leaves it.
5. **Given** feedback or a rating step on screen, **When** any amount of time passes, **Then** no clock runs; the
   next one starts when "Next puzzle" is tapped.

---

### User Story 3 - Choose between daily puzzles and run (Priority: P2)

A player opening the site sees both ways to play and where they stand in each.

**Why this priority**: Without it the run has no entrance; during development it can be reached by its address.

**Independent Test**: Open the start page as a new player, in the middle of a daily set, in the middle of a run,
and after both.

**Acceptance Scenarios**:

1. **Given** a new player, **When** they open the site, **Then** they see "Daily puzzles" and "Gauntlet run", each
   with one short line saying what it is.
2. **Given** a daily set partly played or finished, **When** the start page is shown, **Then** it says so for the
   daily puzzles ("2/4 done", or the result).
3. **Given** a run in progress, **When** the start page is shown, **Then** it offers to continue it, with level and
   lives.
4. **Given** the result of a daily set or of a run, **When** it is shown, **Then** it leads to the start page.

---

### User Story 4 - A pool that stays fresh and does not repeat (Priority: P2)

The run draws from an active pool of 30 puzzles per level, renewed at the start of each month from the stock. A
player does not get the same puzzle twice in a run, and gets puzzles new to them as long as there are any.

**Why this priority**: The run can be built and tried on the whole stock; the pool is what makes it fair over time
and gives the difficulty analysis its overlap between players.

**Independent Test**: Renew the pool, play several runs with one player, then renew again in a new month.

**Acceptance Scenarios**:

1. **Given** a stock with more than 30 puzzles of a level, **When** the pool is renewed, **Then** the active pool
   holds 30 of that level.
2. **Given** a new month, **When** the first run puzzle of the month is drawn, **Then** it comes from the renewed
   pool.
3. **Given** a player who has seen some puzzles of a level, **When** one is drawn, **Then** it is one they have not
   seen, as long as the pool holds one.
4. **Given** a player who has seen every pooled puzzle of a level, **When** one is drawn, **Then** it is the one
   seen longest ago that is not yet in the current run.
5. **Given** a run in progress across a renewal, **When** it continues, **Then** the puzzle on screen stays and later
   puzzles come from the new pool.
6. **Given** an active puzzle that is in today's or a later daily set, **When** a run puzzle is drawn, **Then** it is
   not that one.

---

### User Story 5 - Result, sharing and a new run (Priority: P3)

At the end of a run the player sees how far they came, can share it, and can start again.

**Why this priority**: It brings players back and others in; the run works without it.

**Independent Test**: Finish one won and one failed run and share both.

**Acceptance Scenarios**:

1. **Given** an ended run, **When** the result is shown, **Then** it holds the outcome, the level reached, the lives
   left, the total solve time, the share button and "New run".
2. **Given** the result, **When** the player taps share, **Then** they get a short text with the outcome (lives left only
   for a won run, the level for a failed one), time, one mark per puzzle and the site's address, and nothing about any puzzle's content or solution.
3. **Given** the result, **When** the player taps "New run", **Then** a run starts on level I with 3 lives.

---

### User Story 6 - Runs are logged and stated in the privacy page (Priority: P3)

The maintainer can see how many runs are started and how they end; players can read what is stored about them.

**Why this priority**: The MVP is measured by return visitors and finished runs; required before the launch.

**Independent Test**: Play a won, a failed and an abandoned run and query the counts; read the privacy page.

**Acceptance Scenarios**:

1. **Given** runs of all kinds, **When** the maintainer queries the counts, **Then** they see per day the runs
   started, won, failed and expired.
2. **Given** the privacy page, **When** read, **Then** it names what a run stores.

---

### Edge Cases

- A submit reaches the server after the limit: a timeout, whatever the countdown showed. A short allowance for the
  network (FR-010) keeps a submit in the last second from failing.
- The countdown reaches zero without scripts or in a background tab: the server's time decides; the next request
  shows the timeout.
- A run expires while a puzzle is on screen: the puzzle is logged as timed out and the run as expired.
- Two tabs on one run: the first answer to a puzzle counts, and only one next puzzle is served; the other tab shows
  the current state.
- The active pool holds no unseen puzzle with another novelty after a wrong answer: a seen one with another novelty is
  drawn; the novelty is repeated only if no puzzle of the level outside the run has another.
- The stock holds fewer than 30 puzzles of a level: all of them are active. A level with no puzzle at all: no run can
  start, and the page says the run is not available.
- A player has already rated a puzzle that comes back: the rating step is shown as usual and a new rating replaces
  the old one.
- A daily set and a run in progress at the same time: both keep their own state; a run puzzle's clock runs while the
  player plays the daily set.
- Cookies blocked: no run can be kept; the page says why, as for the daily puzzles.

## Requirements *(mandatory)*

### Functional Requirements

**Start page**

- **FR-001**: The site's address MUST show a start page with the daily puzzles and the run, each with the player's
  state in it (new, in progress, done for today) and the privacy link. The daily puzzles keep all rules of slice 2
  and follow-ups, on their own page.

**Run**

- **FR-002**: A run MUST start on level I with 3 lives. A player MUST have at most one run in progress.
- **FR-003**: A correct answer MUST take the run one level up; a wrong answer or a timeout MUST cost one life and
  keep the level. The run is won with the correct answer on level X and failed with the loss of the last life.
- **FR-004**: After a wrong answer or a timeout, the next puzzle MUST have a different novelty (the rule or structure
  new on its level) than the missed one, where the active pool allows it. This comes before the preference for unseen
  puzzles (FR-016). The other layers of the next puzzle may use the missed rule type.
- **FR-005**: Above each run puzzle the page MUST show only the puzzle number in the run, the level as a Roman
  numeral, the lives as ♥ and ♡ with a text alternative, the countdown, and the fixed hatching sentence where the
  puzzle has a hidden field.
- **FR-006**: Answering works as for the daily puzzles: select, Submit, the server checks, the first answer is final,
  then the rating step. The rating step MUST also follow a timeout, so the hardest puzzles get ratings too.
- **FR-007**: The feedback MUST show "Correct", "Wrong. The solution is X." or "Time is up. The solution is X.", the
  solved matrix, the marked options (only the solution after a timeout), the lives, and the button to the next puzzle
  or the result. It MUST NOT show an explanation.
- **FR-008**: As for the daily puzzles, nothing before an answer or timeout MUST reveal the solution.
- **FR-018**: A player MUST be able to end a run early from the run's pages, after confirming; an ended run counts as
  expired.

**Time limit**

- **FR-009**: Each level MUST have a time limit, from one table: I 1:00, II 1:15, III 1:25, IV 1:40, V 1:55,
  VI 2:05, VII 2:20, VIII 2:35, IX 2:45, X 3:00.
- **FR-010**: The server's clock MUST decide: the time a puzzle was first served is stored and a reload keeps it. An
  answer arriving later than the limit plus an allowance of 2 seconds is a timeout.
- **FR-011**: The page MUST show the remaining time and, at zero, move on to the timeout by itself. The countdown is
  only a display.
- **FR-012**: A puzzle's clock MUST start only when the player taps "Start run" or "Next puzzle".
- **FR-013**: A run MUST expire 24 hours after the player's last action in it (start, answer, rating or skip, next
  puzzle). An expired run cannot be continued and shows no result.

**Active pool**

- **FR-014**: The run MUST draw only from the active pool: 30 puzzles per level (one constant), or all of a level
  where the stock has fewer.
- **FR-015**: The site MUST renew the active pool by itself at the start of each calendar month, Swiss time,
  preferring puzzles never active before. A maintainer command MUST also renew it on demand; the first filling needs
  no extra step.
- **FR-016**: A puzzle MUST NOT appear twice in one run. Puzzles the player has never been served come first; when
  the pool of a level holds none, the one served to them longest ago.
- **FR-017**: The draw among the puzzles that qualify MUST be at random.
- **FR-025**: A run MUST NOT draw a puzzle of today's or a later daily set, scheduled or automatic, so no run shows
  a daily solution in advance. Puzzles of past daily sets may be drawn.

**Result**

- **FR-019**: The result MUST show the outcome ("You beat the Matrix Gauntlet with N lives left." or "No lives left.
  You made it to level N."), the total solve time and "New run". The total solve time adds, per puzzle, the time from
  first shown to the answer, and the full limit for a timeout; feedback and rating steps do not count.
- **FR-020**: The result MUST be shareable as a short text: "Matrix Gauntlet" and the date, the outcome ("Beaten" with
  the lives left for a won run, the level reached for a failed one), the total time, one mark per puzzle in order (green square correct, red square wrong or timed out; at
  most 12) and the site's address. Sharing works as for the daily result.

**Logging and privacy**

- **FR-021**: Every run MUST be logged with player, start, end, outcome (won, failed, expired), level reached and
  lives left; every run attempt as the daily attempts are, with its run, and whether it timed out.
- **FR-022**: The maintainer MUST be able to count per day: runs started, won, failed and expired, and players who
  played a run.
- **FR-023**: The privacy page MUST name what is stored for a run.
- **FR-024**: The pages of this slice MUST follow the rules of slice 2 and its follow-ups for phone width, tap sizes,
  contrast, light mode, one technical cookie and no content from other hosts.

### Key Entities

- **Run**: one player's pass through the levels: level, lives, start, last action, end, outcome.
- **Attempt**: as before; a run attempt belongs to a run instead of a daily set and may have timed out without an
  option.
- **Active pool**: the puzzles the run draws from, per level, since a given renewal.
- **Time limit**: seconds per level, one table.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first test group of at least 5 people can start and finish a run on a phone with no instruction
  beyond the page.
- **SC-002**: A new puzzle and each feedback appear within 1 second on a typical mobile connection, so the clock is
  not spent on waiting.
- **SC-003**: 0 pages or responses before an answer or timeout contain the solution.
- **SC-004**: In test runs, 0 puzzles appear twice within one run, and 0 puzzles seen before appear while an unseen
  one of that level is active, unless only seen ones have another novelty than the missed puzzle.
- **SC-005**: 100 % of runs and run attempts of a test session appear in the log with the correct outcome.
- **SC-006**: Reloading or reopening never gains time or a life: in 0 test cases does the remaining time grow or a
  served puzzle get replaced.

## Assumptions

- The level and lives logic is that of the skill's Gauntlet (`.claude/skills/matrix-gauntlet/SKILL.md`), without its
  explanations and hints.
- The time limits are the starting values of the roadmap spread over the levels; they are tuned later from the logged
  solve times.
- "Seen" counts every puzzle ever served to the player, daily puzzles included.
- The stock must hold puzzles of every level I–X. The local export of 2026-12-21 holds 100 each of levels I–VII and
  none of VIII–X; these are exported and imported before a run can start.
- Runs are unlimited, so ending a run early (FR-018) gains a player nothing over waiting for it to expire.
- The stock is large enough to give 30 puzzles per level; the maintainer exports and imports more when monthly
  renewals should bring fresh ones.
- New terms (start page, time limit, timeout, pool renewal) get glossary entries in `CLAUDE.md` before they appear
  in code or user-facing text. "Rotation" keeps its puzzle meaning, so the pool is "renewed".
