# Contract: Web Routes

Server-rendered pages of `apps/web`. Every response before an answer carries only public puzzle data: the matrix SVG
and the option SVGs with their letters (FR-015). The answer and the solution block appear only in the feedback of a puzzle
the player has answered.

## Cookie

| Name | Value | Attributes |
|---|---|---|
| `mg_session` | random 32-byte token, base64url | `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=31536000`, renewed on every request |

The only cookie the site sets. No consent prompt (FR-028).

## `GET /` — the daily page

Shows exactly one of these states:

| State | Shows |
|---|---|
| puzzle | on puzzle 1 the fixed how-it-works line (FR-037); introduction "Puzzle n of 4 · Level L", plus the fixed hatching sentence when the puzzle has a hidden field; matrix SVG, options A, B, … as buttons of one form |
| feedback | "Correct" or "Wrong. The solution is X.", the solved matrix (research 15), the options with the solution and the player's choice marked (research 16), below them the explanation, folded until tapped (or "No explanation was written for this day." in an automatic set), the rating 1–5, "Next puzzle" or "See result" |
| result | "c/4 in m:ss", one mark per puzzle, the share text and button (FR-020), "New puzzles at midnight, Swiss time." |

Every page links to `/privacy`, since `specs/016-puzzle-comments` (FR-033) in the menu.

## Form actions on `/`

| Action | Fields | Effect | Refused when |
|---|---|---|---|
| `?/answer` | `puzzle` (id), `option` (index) | records the first answer; returns feedback | puzzle is not the player's current puzzle; option out of range; no session cookie |
| `?/explain` | `puzzle` | logs the explanation view once; returns the explanation text | puzzle not answered by the player; set is automatic |
| `?/rate` | `puzzle`, `value` 1–5 | stores or replaces the rating | puzzle not answered by the player; value out of range |

"Next puzzle" and "See result" are links to `/`, which shows the first unanswered puzzle or the result. After an
answer the page moves to `/?puzzle=<n>`, the feedback of puzzle n; a position the player has not answered shows the
current puzzle instead.

A refused action returns status 400 with a short message and changes nothing. A second answer to an answered puzzle
returns the feedback of the first.

## `GET /privacy`

Static page: the cookie (name, purpose, lifetime), each logged item (visit days, attempts, ratings, explanation
views), the purpose (game progress, return visits, difficulty of puzzles), the retention (no fixed period: as long as
difficulty analysis needs the data), hosting in Switzerland (Infomaniak), the contact address from configuration.

## `GET /health`

`200 { "ok": true, "database": "reachable" | "unreachable" }`. No error text, no configuration value (FR-002).
