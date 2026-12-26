# Quickstart: Puzzle Comments

How to check that the feature works. Setup as in `apps/web/README.md`: a local MariaDB, `apps/web/.env`, imported
puzzles of levels I–X. Wording and actions: [contracts/pages-and-actions.md](./contracts/pages-and-actions.md).

## Automated

```powershell
pnpm --filter matrix-gauntlet-web test
```

```powershell
pnpm --filter matrix-gauntlet-web check
```

Set `TEST_DATABASE_URL` to a database the suite may empty, so the store contract also runs on MariaDB; the emoji and the
failed write whose error must not hold the text (FR-015) only prove something there. The local MySQL 8.4 stands in for the hosting's MariaDB: the maintainer takes the
two as identical (2026-12-26). Use a database of its own, `mg_test`, never `matrix` with the imported puzzles.

## Set up the database

On an empty database; then export and import the puzzles as `apps/web/README.md` says:

```powershell
pnpm --filter matrix-gauntlet-web maintain migrate
```

Expected: 1 migration applied, then none on a second call. This lists no table except
`__drizzle_migrations`, which Drizzle creates itself:

```sql
SELECT table_name, table_collation FROM information_schema.tables
WHERE table_schema = DATABASE() AND table_collation <> 'utf8mb4_general_ci';
```

## By eye, at 360 px and 430 px

1. Daily puzzle 1, answer: the rating step asks "How much thinking did it take?", shows five grades across the full width, a
   line, "Leave a comment" and "See solution", the only filled button. Tap 3, then 4: the page stays, 4 has the dark
   frame. "See solution": feedback, no comment; the database holds 4.
2. Feedback: "Leave a comment": the link goes away, the box has the focus. Write two lines with an emoji, "Save comment":
   "Comment saved.", the text shows with its line break, "Edit" beside "Your comment". Unfold the explanation before
   saving once: it stays unfolded. Type without saving, then unfold it: the text stays.
3. Reload: the same text. Edit it, tap "Next puzzle" without saving; go back with the browser's back button: the new text.
4. Puzzle 2: write on the rating step, select no grade, "See solution": the feedback shows the text, no rating is stored.
5. Empty it, save: "Comment removed.", the link reads "Leave a comment". Open it, save the empty box: it closes and nothing
   is confirmed.
6. Rating step, feedback and "Show explanation" with the network off in the browser's tools: the message shows, the text
   and the selected grade stay.
7. The placeholder is readable in full at 360 px; the sticky button covers neither box nor "Save comment" nor "Cancel".
8. With the phone's keyboard open on the rating step: box, grades and "See solution" can be reached.
9. A run: a puzzle that timed out offers the comment; "Next puzzle" with unsaved text stores it; "See result" too.
10. Keyboard only: the arrow keys change the grade; the fold opens with Enter and Space and the box has the focus; Tab
    reaches "Save comment", "Cancel", main button; after "Cancel" and after saving the link has the focus.
11. `<b>x</b>` as a comment shows as typed.
12. Two tabs on one feedback page: change it in tab 1; "Next puzzle" in tab 2 leaves tab 1's text.
13. The privacy page names comments.
14. The daily set changes: with `CLOCK_OVERRIDE` at 23:50 Swiss time play up to the rating step of puzzle 4; restart the
    server with `CLOCK_OVERRIDE` 20 minutes later. "See solution": the feedback of puzzle 4 shows. Unfold the explanation,
    save a comment, reload: still that feedback. Type a change and tap "See result": the change is stored, and the
    result of the finished set shows with "Today's puzzles" and without a time for the next set. Tap it: puzzle 1 of the
    new set. Go back, change `day` in the address to one long past: the new set, no feedback.
15. Unfolding the comment on the rating step does not move the grades (FR-021).
16. On a phone, from the feedback to a saved one-sentence comment takes under 30 seconds (SC-001).
17. Before the change, open a finished set's result from the start page; reload it after the change: the same result, with
    "Today's puzzles".
18. On a computer, with the browser's network tools open, point at "Today's puzzles" and at the start page's daily card
    without clicking: no request goes out.
19. Save a comment of 200 characters without a space: it wraps, and the page does not scroll sideways at 360 px.
20. "Edit", change the text, "Cancel": the stored text shows; "Next puzzle" stores nothing. The same with "Leave a comment"
    and no stored text.
21. Rating step and feedback, daily and run, comment folded and open: exactly one filled button, no button or link that
    does nothing (SC-008).
22. As 14, but restart the server two days later with the rating step of puzzle 4 open, a grade selected and a text
    typed; "See solution": "This puzzle is no longer open. Reload the page to go on."; grade and text stay.
23. The menu on the start page, a puzzle, the rating step, feedback, result and privacy page, at 360 px and on a wide
    screen: it opens below its button at the right edge of the content; Escape, a tap beside it and each link close it.
    The longest heading of a run, e.g. "Puzzle 12 · Level VIII · ♥♥♥", stays on one line, the grades keep the full width.
24. "End run" on a puzzle, the rating step and the feedback of a run: it opens with the focus on "Cancel", "Cancel" closes
    it, "End run" ends the run.

## In the database

Run the query of [data-model.md](./data-model.md). Expected: one row per comment above, word for word, with level, option,
correctness and rating; `before_solution` is 1 only for those from a rating step.
