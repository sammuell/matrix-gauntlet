# Research: Puzzle Comments

Findings from the code of `apps/web` and its installed packages (drizzle-orm 0.45.4, SvelteKit 2.70.4, 2026-12-26).

## 1. Where the comment is stored

- **Decision**: A table of its own, `comments`, with the attempt's id as its primary key.
- **Rationale**: At most one comment per attempt follows from the key (FR-009). Puzzle, option, correctness, player and
  timeout hang on the attempt already (FR-012). Attempts are read in bulk by every page and by `maintain stats`; the
  text would travel along for nothing. The maintainer can delete one comment as one row.
- **Alternatives**: Columns on `attempts`: read on every page view. A key of player and puzzle, like `ratings`: a
  puzzle that comes back in a later run would show the old comment and could hint at the solution.

## 2. Before or after the solution

- **Decision**: The rating step writes the comment with the same time it writes to `rating_step_done_at`. So
  `written_at <= rating_step_done_at` means "first written before the solution showed", and `changed_at > written_at`
  means "changed since" (FR-013). No column names the page.
- **Rationale**: Both times come from the one `at` of the request, so the comparison is exact.
- **Alternatives**: A column for the page: a second record of the same fact, which can disagree with the times.

## 3. Length and line breaks

- **Decision**: Turn CRLF into LF first, then count `text.length` against 1,000. Column `varchar(1000)`.
- **Rationale**: Browsers count a line break in a text box as one character but send it as CRLF. Without the
  conversion, a text the box accepts could be refused. `maxlength` and `text.length` both count UTF-16 units; the
  column counts characters, which are never more.
- **Alternatives**: `text` column: no limit in the database as a second guard.

## 4. Character set and first setup

- **Finding**: The first setup names no character set, so each database's default decides. The local one is
  `utf8mb4_general_ci`; the hosting's is unknown. An older default loses emoji or refuses them, and FR-014 wants the text
  exactly as written.
- **Decision** (maintainer, 2026-12-26): No second migration. Nothing is deployed yet, so `0000_initial` is generated
  anew with `comments` in it, and the local databases are recreated.
- **Decision**: Every `CREATE TABLE` in it ends with `DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`. Drizzle
  cannot declare that in the schema, so it is added to the generated SQL by hand, and a test reads the SQL files and fails for
  a table without it. A contract test stores an emoji.
- **Rationale**: With the collation named, MySQL and MariaDB give the same tables; both know `utf8mb4_general_ci`. The
  test catches the next generated table.
- **Alternatives**: `ALTER DATABASE` at the top of the file: one line, but it needs a right the hosting may not give.
  Only the comment column: leaves the rest to chance.

## 5. The text must stay out of the log (FR-015)

- **Decision**: The store catches a failed write of a comment and throws a new error with a fixed message and the
  database's error code only, without the original as cause.
- **Rationale**: A failed query becomes a `DrizzleQueryError`, whose message holds every parameter, here the text.
  SvelteKit's default error handler prints it to the server log. The driver's own error can hold the statement too, so
  it is not passed on either.
- **Alternatives**: A `handleError` hook that filters all errors: affects every page and hides parameters that help
  elsewhere.

## 6. One form for "Save comment" and the main button

- **Decision**: The comment on the feedback page is one form with the action `?/comment`. The main button joins it with
  the `form` attribute and sends it to `?/next` with `formaction`. The daily page gets a `next` action; the run's
  exists. Both store the comment first, then go on.
- **Rationale**: The main button sits in the sticky bar, away from the text box, and must carry the text (FR-022). Plain
  HTML does this, also without scripts. In the run, a failed save returns before the next puzzle is served, so its
  time has not started.
- **Consequence**: The daily page's main button changes from a link to a form button.
- **Alternatives**: A script that saves before following the link: two requests, and nothing saved without scripts.

## 7. Unchanged text stores nothing

- **Decision**: The form sends the text the page was opened with as `shown` beside `comment`. Equal, or no `comment`
  field at all: nothing is stored.
- **Rationale**: A text box inside a closed fold is still sent with its form, so "Next puzzle" always carries it.
  Comparing with the text shown, not the text stored, keeps an untouched older tab from overwriting a newer comment,
  and `changed_at` moves only on a real change.
- **Alternatives**: Comparing with the stored text: the older tab would win.

## 8. The fold

- **Decision**: A native `<details>` whose summary is the button, as "End run" does already. While it is open, a style
  hides the stored comment above it, so the box takes its place (FR-002).
- **Rationale**: Folded or not is exposed to assistive technology by the browser (FR-018), it works without scripts,
  and text typed stays when the player folds it again.
- **Alternatives**: Component state and `{#if}`: loses the text on folding unless it is kept elsewhere.

## 9. When sending fails

- **Decision**: A second helper beside `whileSending`. On a lost connection or a server error it leaves the page alone
  and reports a fixed message; on a refusal it reports the notice the server sent, so blocked cookies are still named as
  the cause; on a redirect it lets the page go on. The rating step uses it too.
- **Decision**: After "Save comment" the page data is not reloaded. The action returns the stored text, and the
  component shows it.
- **Rationale**: Today a lost connection replaces the page with the error page, and the text would be gone (FR-010).
  Applying the result would replace the page's `form` value, which holds the unfolded explanation, so it would fold.
- **Limits accepted**: Without scripts, saving folds the explanation, and a failure shows the browser's or the site's
  error page.

## 10. Who may comment, and when (FR-011)

- **Finding**: The daily set changes at midnight in Zurich, for everyone: 15:00 in Los Angeles, 18:00 in New York, 08:00
  in Tokyo (winter). A set begun before stays the player's until its last rating step is done. From then on
  `currentPlay` gives the new set, although the player may have the finished one's feedback on the screen.
- **Decision**: The rule "who sees a puzzle's feedback" moves out of `logging.ts` into its own module,
  `feedbackAccess.ts`, one function per mode: the player's attempt, rating step done, run not expired. The explanation
  uses it as before. Both ask it for the play of the day the address names (research 12).
- **Decision**: `?/next` goes on even where the rule refuses, without storing.
- **Rationale**: `comments.ts` needs the rule, and `logging.ts` needs `comments.ts` to store a comment with the rating;
  with the rule in `logging.ts` the two would import each other.
- **Alternatives**: Dropping the comment after the change: loses texts in the middle of an American evening.

## 11. Order of writes on the rating step

- **Decision**: Check grade and comment, close the step, then store rating and comment, only in the request that closed
  it, as ratings do now.
- **Rationale**: The first rating or skip is final, its comment with it.
- **Limits accepted**: If the database fails between closing the step and storing the comment, the comment is lost, as
  a rating is today. The player can write it again on the feedback page.

## 12. Which daily set a page belongs to (FR-023 to FR-027)

- **Finding**: Nothing records it. Each attempt holds the id of its set; on every request `currentPlay` takes the previous
  day's set if the player has an attempt in it and has not finished it, else today's. The address holds only
  `?puzzle=n`, and the forms only the puzzle's id. So the moment the last rating step closes after the change, the same
  address means puzzle n of the new set.
- **Decision**: The address names the day: `/daily?day=2026-12-26&puzzle=4` for feedback, `/daily?day=2026-12-26` for the
  result. Every redirect and every form of the daily page carries it. A new `playOn` gives the play of the previous day's
  set when the address names that day and the player has an attempt in it, and `currentPlay` otherwise.
- **Decision**: If the address names a day and the play is of another one, its puzzle number is ignored.
- **Decision**: Where the page leads after each action is decided in `dailyRoute.ts`, with tests; the route only calls it. The
  bug was a wrong address after a rating, and routes have no tests.
- **Finding**: `app.html` preloads links on hover, and loading `/daily` serves the puzzle and starts its time.
- **Decision**: Every link to `/daily` turns that off (`data-sveltekit-preload-data="false"`), so only a tap starts the time
  (FR-025). On the start page that covers both cards, which are drawn alike. The other links keep it.
- **Decision**: `/daily` without a day works as before; the start page and "Today's puzzles" use it. Only where it would
  show a result does it redirect to the result's own address, so a reload after the change keeps that result (FR-027).
- **Rationale**: Reloads, a second tab and pages without scripts all work, since each page says what it shows. Nothing new
  is stored. The day only selects among the player's own attempts, so changing it by hand reveals nothing.
- **Alternatives**: A stored "result seen" mark: a column and a write, and two tabs disagree. Keeping the finished set
  for a fixed time after the change: a player who wants the new set would have to wait. The set's id in the
  address: works too, but says nothing to a reader and needs a lookup to tell its day.
- **Limit accepted**: After the change the start page shows the new set as "New"; the previous day's result is reached
  only from its own page or address.
