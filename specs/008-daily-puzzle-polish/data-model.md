# Data Model: Daily Puzzle Polish

Nothing stored changes: no table, column or log entry.

The feedback page data (`DailyPage`, state `feedback`) changes shape:

- `parts`: the list of what the feedback shows, in order. `explanation` is in it only for a scheduled set.
- `explanation`: removed.

The result page data (state `result`) gains `nextSetAt`: the instant of the next midnight in Zurich. `nextSetLine`
stays, as the line shown without scripts.
