# Contract: Pages and Actions

Changes to `specs/006-web-daily-puzzles/contracts/web-routes.md`, `specs/008-daily-puzzle-polish/contracts/daily-page.md` (the
line with the time of the next set) and `specs/009-gauntlet-run/contracts/pages-and-actions.md`.

## Addresses of the daily puzzles

| Address | Shows |
|---|---|
| `/daily` | the player's current set, as before: the first unanswered puzzle, an open rating step, or a redirect to `/daily?day=D` for the result |
| `/daily?day=D` | the same for the set of day D |
| `/daily?day=D&puzzle=n` | the feedback of puzzle n of that set |

D counts if it is today or the previous day and the player has an attempt in that set. Otherwise the page is that of
`/daily`, and `puzzle` is ignored if a day was named (research 12). An open rating step still comes first. The forms carry the
day in their address, e.g. `?day=D&/rate`; the redirects after answer, rate, skip and next name the day of the play.

## Fields

| Field | Meaning |
|---|---|
| `puzzle` | the puzzle's id, as in the other forms |
| `comment` | the text of the box |
| `shown` | the comment the page was opened with; empty if none; feedback page only |

## Actions, on `/daily` and `/run` alike

| Action | Fields | Does | Then |
|---|---|---|---|
| `?/rate` | + `comment` | stores rating and comment | the feedback, as before |
| `?/skip` | + `comment` | stores the comment | the feedback, as before |
| `?/comment` (new) | `puzzle`, `comment`, `shown` | stores, replaces or removes the comment | stays on the feedback; returns the stored text |
| `?/next` (new on `/daily`) | `puzzle`, `comment`, `shown` | the same, then goes on | redirect to `/daily?day=D` or `/run` |

Refused with 400 and a notice, nothing stored and nothing served: a comment over the limit, and in
`?/comment` a puzzle whose feedback the player may not see (research 10). `?/next` goes on in that case without storing,
and never refuses an unchanged comment. Cookies blocked: refused with the notice about cookies, as before.

## Page data

- `rating`: gains only the day (below). It never holds a comment: the attempt has none yet.
- `feedback`: gains `comment`, the stored text or undefined. The daily page's parts become headline, solved matrix,
  options, explanation, comment, next.
- `puzzle`, `rating`, `feedback` of the daily page: gain `day`, the day of the set, for the forms.
- `result`: `nextSet`, the line and the time of the next set, is undefined for the previous day's set; the page then shows the button
  "Today's puzzles", a link to `/daily`. No link to `/daily` is preloaded (research 12).

## Wording

| Where | Text |
|---|---|
| Button without a comment | Leave a comment |
| Button with a comment | Edit comment |
| Label of the box, heading of the stored comment | Your comment |
| Placeholder | Unclear, unfair, fun? Any ideas? |
| Rating step, below the box | Sent when you tap a grade or Skip. |
| Feedback page, button | Save comment |
| After saving / after removing | Comment saved. / Comment removed. |
| Refused by the server | its notice: "Your comment couldn't be saved.", or the one about cookies |
| Feedback page, no connection or server error | Your comment couldn't be saved. Please try again. |
| Result of the previous day's set, button | Today's puzzles |
| Rating step, or main button without a changed comment, no connection or server error | That couldn't be sent. Please try again. |

## Privacy page

| Section | Change |
|---|---|
| What is logged, intro | "For the anonymous player behind the cookie: no name, no email and no IP address. A comment holds whatever you write in it, so only you decide whether it says who you are." |
| What is logged, list | + "the comments you write, with their times" |
| Why | + "Comments help to find unclear or faulty puzzles and to improve the site." |
| How long | + "and, for comments, to improve the site" |
