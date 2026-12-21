# Research: Deliberate Answer and Rating Step

The Technical Context has no open unknowns; these are the design choices behind the plan.

## 1. Selecting an option: native radio inputs

- **Decision**: The options of an unanswered puzzle are `<input type="radio" name="option">` inside a `<fieldset>`
  with the legend "Options", each wrapped in a `<label>` that is the option card (letter, then picture). The
  Svelte component binds the group to a `selected` state only to enable Submit.
- **Rationale**: Radios give exactly the behavior of FR-002–FR-004 for free: one choice at a time, a second tap moves
  it, a tap on the chosen one keeps it, arrow keys move it, screen readers announce "selected" and the count. Nothing
  is sent before Submit, and nothing is stored, so a reload starts with no choice (FR-006); the form posts `option`
  exactly as now, so `?/answer` does not change.
- **Alternatives considered**: Buttons with `aria-pressed` and client state (rebuilds what radios do, keyboard and
  announcement by hand); storing the selection on the server (FR-006 says not to, and it would add a round trip per
  tap).

## 2. Submit pinned to the bottom of the screen

- **Decision**: `Submit` sits in a bar with `position: fixed; bottom: 0`, full content width, padded by
  `env(safe-area-inset-bottom)`. It belongs to the answer form through the `form` attribute, so it may sit outside
  the form's box. While the puzzle state is shown, the page gets bottom padding equal to the bar's height (a named
  CSS custom property in the layout), so scrolled to the end the bar covers no option, notice or the privacy link
  (FR-007). The bar is rendered only in the puzzle state.
- **Rationale**: Clarification Q4 asks for Submit visible at every scroll position. `position: sticky` only sticks
  while its container is on screen, so above the options it would be gone; `fixed` holds everywhere.
- **Alternatives considered**: `sticky` inside the form (fails while the matrix fills the screen); scrolling Submit
  into view after the first selection (rejected in clarification).
- **Disabled state**: `disabled` until `selected` is set, and while the form is being sent (as the buttons are now).
  Without JavaScript the page is not hydrated and the button stays disabled; slice 2's pages already rely on
  hydration for `enhance`, and the server still refuses a form without `option`, so no fallback is built (KISS).

## 3. Marking the selected option

- **Decision**: The selected card gets a 3 px frame in the primary text color and Phosphor's `radio-button` (fill)
  icon before its letter; unselected cards keep the slice 2 frame. The radio input itself is visually hidden but
  stays focusable; focus shows the site's focus ring on the card.
- **Rationale**: FR-004 asks for more than color and a marking distinct from the green ✓ and red ✗ used after the
  answer; a neutral frame plus a radio symbol reads as "chosen, not judged".
- **Alternatives considered**: Blue highlight (color alone); a check mark (confused with "correct").

## 4. Letter above the picture

- **Decision**: In `Options.svelte` and `MarkedOptions.svelte` the letter span comes before the picture span in the
  markup, so reading order and visual order match; in `MarkedOptions` the symbol stays with the letter and the label
  ("Your answer", "Solution") stays below the picture.
- **Rationale**: Changing markup order instead of CSS `order` keeps the screen reader order the same as what is seen.

## 5. Where the rating step lives in the data

- **Decision**: One nullable column `rating_step_done_at` on `attempts`; the store writes it with
  `UPDATE … WHERE id = ? AND rating_step_done_at IS NULL` and reports whether it wrote. A rating is written only
  after that write succeeds, in the same request.
- **Rationale**: The step belongs to the attempt (one per player, set and puzzle) and has exactly two states. The
  conditional update makes "first rating or skip wins" (clarification Q3, edge case two tabs) atomic without a
  transaction; it is the same pattern as the first answer (`answer` writes only while `answered_at` is null).
- **Alternatives considered**: Deriving "done" from the presence of a rating (a skip leaves no rating, so a skip could
  not be told from "not yet"); a separate table of skips (two places for one fact).

## 6. Ratings become final

- **Decision**: `Store.rate` inserts and leaves an existing rating unchanged (`INSERT IGNORE` in Drizzle, a no-op in
  the memory store); the contract test "replaces a rating" becomes "keeps the first rating".
- **Rationale**: Clarification Q3 makes the first rating final. The rating step already ensures one write; the store
  rule states the same fact so no other caller can replace a rating.

## 7. Existing attempts at deploy

- **Decision**: Migration `0001` adds the column and sets `rating_step_done_at = answered_at` where `answered_at`
  is not null (spec assumption: attempts answered before the change count as done).
- **Rationale**: A player who answered before the deploy would otherwise meet a rating step for a puzzle whose
  solution they already saw. The deploy follows slice 2's order: backup, `maintain migrate`, then the new version
  (slice 2 FR-038).

## 8. Two actions, rate and skip

- **Decision**: `?/rate` (field `value` 1–5) and `?/skip` both close the step and answer with `303` to
  `/?puzzle=<n>`, the feedback. A request for a puzzle the player has not answered, or a value out of range, is
  refused with 400 and the refused notice, as other actions are. A request whose step is already done changes
  nothing and also redirects to the feedback, so the second tab of the edge case simply lands there.
- **Rationale**: Two functions instead of one with a `skipped` flag (constitution II, F3). Redirecting after the
  write means a reload of the feedback never resends the rating.

## 9. Time of the result

- **Decision**: No change: `resultOf` already measures to the last `answered_at`; the rating step only adds
  `rating_step_done_at`, which nothing in the result reads (FR-014).

## 10. Purpose line and privacy text

- **Decision**: `RATING_PURPOSE = 'Your rating helps us estimate how hard each puzzle is.'` in `pageData.ts`, beside
  the other fixed lines; the privacy page's logged item reads "the ratings you give, asked before you see the
  solution".
- **Rationale**: Fixed text lives with the other fixed text of the page (constitution II, one home); the privacy
  page names what is collected and when, so it stays truthful.
