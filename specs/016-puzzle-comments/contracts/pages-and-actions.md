# Contract: Pages and Actions

Changes to `specs/006-web-daily-puzzles/contracts/web-routes.md`, `specs/008-daily-puzzle-polish/contracts/daily-page.md` (the
line with the time of the next set) and `specs/009-gauntlet-run/contracts/pages-and-actions.md`. The rating step below
replaces that of `specs/007-answer-flow/contracts/web-routes.md` and the purpose line of `specs/008-daily-puzzle-polish`.

## Addresses of the daily puzzles

| Address | Shows |
|---|---|
| `/daily` | the player's current set, as before: the first unanswered puzzle, an open rating step, or a redirect to `/daily?day=D` for the result |
| `/daily?day=D` | the same for the set of day D |
| `/daily?day=D&puzzle=n` | the feedback of puzzle n of that set |

D counts if it is today or the previous day and the player has an attempt in that set. Otherwise the page is that of
`/daily`, and `puzzle` is ignored if a day was named (research 12). An open rating step still comes first. The forms carry the
day in their address, e.g. `?day=D&/rate`; the redirects after answer, rate and next name the day of the play.

## Fields

| Field | Meaning |
|---|---|
| `puzzle` | the puzzle's id, as in the other forms |
| `value` | the selected grade, 1–5; not sent if none is selected; rating step only |
| `comment` | the text of the box |
| `shown` | the comment the page was opened with; empty if none; feedback page only |

## Actions, on `/daily` and `/run` alike

| Action | Fields | Does | Then |
|---|---|---|---|
| `?/rate` | `puzzle`, `value` (optional), `comment` | closes the rating step; stores the rating, if a grade came, and the comment, if any | the feedback, as before |
| `?/comment` (new) | `puzzle`, `comment`, `shown` | stores, replaces or removes the comment | stays on the feedback; returns the stored text |
| `?/next` (new on `/daily`) | `puzzle`, `comment`, `shown` | the same, then goes on | redirect to `/daily?day=D` or `/run` |

`?/skip` no longer exists on either page.

Refused with 400 and a notice, nothing stored and nothing served: a comment over the limit; in `?/rate` a `value` that is
sent but is no grade, and a puzzle whose rating step is not the player's to close; and in
`?/comment` a puzzle whose feedback the player may not see (research 10). `?/next` goes on in that case without storing,
and never refuses an unchanged comment. Cookies blocked: refused with the notice about cookies, as before.

## Page data

- `rating`: gains only the day (below) and loses `purpose`, daily and run. It never holds a comment: the attempt has none
  yet.
- `feedback`: gains `comment`, the stored text or undefined. The daily page's parts become headline, solved matrix,
  options, explanation, comment, next.
- `puzzle`, `rating`, `feedback` of the daily page: gain `day`, the day of the set, for the forms.
- `result`: `nextSet`, the line and the time of the next set, is undefined for the previous day's set; the page then shows the button
  "Today's puzzles", a link to `/daily`. No link to `/daily` is preloaded (research 12).

## Layout, top to bottom

| Page | Order |
|---|---|
| Rating step | puzzle and level; the question; "very little" and "a lot" above the first and last grade; the grades, across the full width; line; comment; main button |
| Feedback page | as before up to the explanation; line; comment; main button |

| Comment | Shows |
|---|---|
| none stored, folded | "Leave a comment" |
| stored, folded (feedback page) | "Your comment" with "Edit" beside it, the text below |
| open on the rating step | the box; it cannot be folded again, and an empty box sends no comment |
| open on the feedback page | the box, "Save comment" with "Cancel" beside it |

"Leave a comment", "Edit" and "Cancel" are drawn as links, at least 44 px high. The main button is the only filled one, in the
bar that holds at the bottom of the screen, on the rating step too; it is inactive only while a form is being sent. A
selected grade has the dark frame of a selected option, the others a lighter one.

## Wording

| Where | Text |
|---|---|
| Rating step, question | How much thinking did it take? |
| Rating step, above grade 1 / grade 5 | very little / a lot |
| Rating step, main button | See solution |
| Link without a comment | Leave a comment |
| Link with a comment | Edit; its name for assistive technology: Edit comment |
| Label of the box, heading of the stored comment | Your comment |
| Placeholder | Unclear, unfair, fun? Any ideas? |
| Feedback page, buttons | Save comment / Cancel |
| After saving / after removing / nothing stored before or after | Comment saved. / Comment removed. / nothing |
| Comment refused by the server | its notice: "Your comment couldn't be saved.", or the one about cookies |
| Rating step or explanation refused by the server | its notice: "This puzzle is no longer open. Reload the page to go on.", or the one about cookies |
| Feedback page, no connection or server error | Your comment couldn't be saved. Please try again. |
| Result of the previous day's set, button | Today's puzzles |
| Rating step, explanation, or main button without a changed comment, no connection or server error | That couldn't be sent. Please try again. |
| Menu, button for assistive technology / links | Menu / Start page, Privacy |
| Run's start page, tip | **Time almost up?** Rule out the options that break a rule you've found, then guess among the rest and submit. A wrong guess costs one life, the same as running out of time. That's what your lives are for. |
| "End run", link and button / confirmation / way back | End run / End this run? You can then start a new one. / Cancel |

## Privacy page

| Section | Change |
|---|---|
| What is logged, intro | "For the anonymous player behind the cookie: no name, no email and no IP address. A comment holds whatever you write in it, so only you decide whether it says who you are." |
| What is logged, list | + "the comments you write, with their times" |
| Why | + "Comments help to find unclear or faulty puzzles and to improve the site." |
| How long | + "and, for comments, to improve the site" |
