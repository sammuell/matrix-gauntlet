# Contract: Web Routes (changes)

Changes to `specs/006-web-daily-puzzles/contracts/web-routes.md`. Cookie, `/privacy` route, `/health` and the
`?/answer` and `?/explain` fields are unchanged.

## `GET /` — the daily page

| State | Shows |
|---|---|
| puzzle | as before, but the options are radio cards of the answer form, letter above picture, none selected; a `Submit` bar fixed to the bottom of the screen, disabled until an option is selected (research 1–3) |
| rating (new) | "Puzzle n of 4 · Level L"; "How hard was it?"; "easy" above grade 1 and "hard" above grade 5; the line "Your rating helps us better estimate the difficulty of each puzzle."; grades 1–5 and "Skip". No headline, solved matrix, marked option, solution letter or explanation |
| feedback | headline, solved matrix, marked options (letter above picture), explanation folded, "Next puzzle" or "See result". No rating |
| result | unchanged |

`/` and `/?puzzle=<n>` show the rating state while the player has an answered puzzle whose rating step is open,
whatever `n` is. `/?puzzle=<n>` shows the feedback of puzzle n only once its rating step is done.

## Form actions on `/`

| Action | Fields | Effect | Refused when |
|---|---|---|---|
| `?/answer` | `puzzle`, `option` | records the first answer; `303` to `/?puzzle=<n>`, which shows the rating step | as before |
| `?/rate` | `puzzle`, `value` 1–5 | closes the rating step and stores the rating; `303` to `/?puzzle=<n>` | puzzle not answered by the player; value out of range; no session cookie |
| `?/skip` (new) | `puzzle` | closes the rating step, stores no rating; `303` to `/?puzzle=<n>` | puzzle not answered by the player; no session cookie |
| `?/explain` | `puzzle` | as before | as before, and while the puzzle's rating step is open |

`?/rate` or `?/skip` for a puzzle whose rating step is already done changes nothing and answers `303` to its
feedback (the second tab of the spec's edge case).

## `GET /privacy`

The logged item "the ratings you give" reads "the ratings you give, asked before you see the solution".
