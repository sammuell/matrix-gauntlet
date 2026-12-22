# Quickstart: Daily Puzzle Polish

Setup is slice 2's (`specs/006-web-daily-puzzles/quickstart.md`): a local MariaDB, `.env` in `apps/web`, an imported
export and a set for today.

## Automated

```powershell
pnpm --dir apps/web test
```

```powershell
pnpm --dir apps/web check
```

## By eye

```powershell
pnpm --dir apps/web dev
```

Check at 360 px and 430 px width, each with a tall window (the page fits) and a short one (it scrolls):

1. Tall: Submit sits directly below the options, no line. Short: it holds at the bottom with a line; scrolled to the
   end, the line goes and it hides nothing.
2. Select options one after another: dark frame, no radio symbol, no letter moves.
3. With a keyboard in the short window: the focused option is never behind the bar.
4. Submit: on the rating step the line "Your rating helps us better estimate the difficulty of each puzzle." is below
   the buttons.
5. Feedback: badges on the top right corners, letters centered, nothing cut off at the right edge; Next behaves as
   Submit in both windows. Unfold the explanation: Next starts to stick if the page now scrolls.
6. Automatic set (a day with no scheduled set; `CLOCK_OVERRIDE` in `.env`): no explanation, no text, no gap.
7. Result: the last line gives the device's time at Swiss midnight. Change the device's time zone (or emulate it in
   the browser's developer tools) and reload; with scripts off, the Swiss line shows.
