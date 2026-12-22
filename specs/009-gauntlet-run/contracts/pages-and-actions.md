# Contract: Pages and Form Actions

Extends `specs/006-web-daily-puzzles/contracts/pages-and-actions.md`. All forms work without scripts, with one exception: "Submit" stays
disabled until the page's scripts run (`specs/007-answer-flow/research.md` 2), so answering needs them.

## `/` — start page

Read-only for the daily set: it draws none.

| Card | State shown | Link |
|---|---|---|
| Daily puzzles | new · "n/4 done" · today's result "3/4 in 6:12" | `/daily` |
| Gauntlet run | new · level and lives of the run in progress | `/run` |

Each card has one line saying what it is. A finished or expired run shows as new. While the rating step of the run's
last answer is open, the card shows the run as it stood before that answer, also when the answer ended the run:
level, lives or "new" would tell whether it was correct.

## `/daily`

The daily page of slices 2 and follow-ups, unchanged except its address: redirects go to `/daily?puzzle=n`, "Next
puzzle" links to `/daily`, and the result links to `/`.

## `/run`

Loading never serves a puzzle (research 2). `?puzzle=n` asks for the feedback of an answered puzzle.

| State | Shows |
|---|---|
| start | what a run is, "Start run" |
| puzzle | "Puzzle n", level, lives, countdown, hatching sentence, matrix, options, "Submit", "End run" |
| rating | "Puzzle n", level, the rating step, "End run" |
| feedback | headline, solved matrix, marked options, lives, "Next puzzle" or "See result", "End run" while in progress |
| result | outcome, total time, one row per level with a mark per try (✓, ✗, ✗ "time up"), share text and button, "New run", link to `/` |
| unavailable | "The run isn't available yet." |
| blocked | the cookie notice |

Page data before an answer or timeout holds only public puzzle data, number, level, lives, remaining milliseconds and
the hatching sentence (FR-005, FR-008). The rating state holds nothing about the answer, also not the lives.

"End run" opens a confirmation ("Yes, end run") inside the page.

| Action | Fields | Effect | Then |
|---|---|---|---|
| `start` | | starts a run unless one is in progress; serves puzzle 1 | redirect `/run` |
| `answer` | puzzle, option | the first answer before the deadline counts | redirect `/run` |
| `timeout` | puzzle | writes the timeout if the limit has passed | redirect `/run` |
| `rate` | puzzle, value | closes the rating step | redirect `/run?puzzle=n` |
| `skip` | puzzle | closes the rating step | redirect `/run?puzzle=n` |
| `next` | | serves the next puzzle if the rating step is done and no puzzle is open | redirect `/run` |
| `end` | | ends the run in progress as expired; on a run already decided, closes its open rating step | redirect `/run` |

A form for another puzzle than the open one, or in the wrong state, is refused with the notice of FR-040 of slice 2;
an answer after the deadline gets the timeout's rating step.

## Texts

- Headlines: "Correct" · "Wrong. The solution is X." · "Time is up. The solution is X."
- Result: "You beat the Matrix Gauntlet with N lives left." ("1 life") · "No lives left. You made it to level N."
- Lives: ♥ and ♡ with the text alternative "2 of 3 lives left".
- Start line of the run: "Ten levels, three lives, and a time limit for each puzzle."

## Share text (FR-020)

```text
Matrix Gauntlet 2027-01-04
Level VII · 14:32
🟩🟩🟥🟩🟩🟥🟩🟩🟥
https://<site>
```

The first line's date is the day the run ended (Swiss time). A won run reads "Beaten · 2 lives left · 18:05".
