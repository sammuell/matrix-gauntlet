# Quickstart: Deliberate Answer and Rating Step

How to check that the feature works. Setup is slice 2's (`specs/006-web-daily-puzzles/quickstart.md`): a local
MariaDB, `.env` in `apps/web`, an imported export and a scheduled set for today.

## Automated

```powershell
pnpm --dir apps/web test
```

```powershell
pnpm --dir apps/web check
```

Expected: all tests pass, among them the store contract (`finishRatingStep` first wins, a rating is kept once), the
rating view in `play.test.ts`, rate and skip in `logging.test.ts`, and the rating state in `pageData.test.ts`, which
holds no solution, solved matrix, correctness or explanation (SC-003). With `TEST_DATABASE_URL` set the same
contract runs against MariaDB.

## Migration

```powershell
pnpm --dir apps/web maintain migrate
```

Expected: "Applied 1 migration." the first time, "Up to date." the second; answered attempts from before now have
`rating_step_done_at` equal to `answered_at` (data model).

## By eye, in a phone-width browser (360 px and 430 px)

```powershell
pnpm --dir apps/web dev
```

Open the page in a fresh private window and check, puzzle by puzzle:

1. Each option shows its letter above its picture (US3); `Submit` is at the bottom of the screen and disabled.
2. Scroll from top to bottom: `Submit` stays visible; at the end it hides no option and not the privacy link.
3. Tap A, then C: C is selected (frame and radio symbol), A is not; `Submit` is enabled. Reload: nothing selected.
4. Tap `Submit`: the rating step appears with number, level, question, the purpose line, 1–5 and Skip, and nothing
   that tells correct or wrong (SC-003).
5. Reload on the rating step: it is shown again. Open `/?puzzle=1` by hand: still the rating step.
6. Tap 4: the feedback appears with no rating on it; letters above the pictures. Tap the browser's back button and
   reload: the feedback, not the rating step.
7. On puzzle 2, tap Skip: the feedback appears; no rating stored.
8. Open the same puzzle in two tabs on the rating step, rate 2 in one and 5 in the other: the second lands on the
   feedback, and the stored rating is 2.
9. Finish the set: the result's time matches the time of the fourth answer, not the last rating.
10. With a keyboard only: Tab reaches the options, arrow keys move the selection, Tab reaches `Submit`.

## Logs

```powershell
pnpm --dir apps/web maintain stats
```

Expected: the ratings counted for today's set equal the grades tapped; skips add none (SC-004).
