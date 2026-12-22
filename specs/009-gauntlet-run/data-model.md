# Data Model: Gauntlet Run

Extends `specs/006-web-daily-puzzles/data-model.md`. Times are UTC with milliseconds. One migration, `0002`.

## New tables

### runs

| Column | Type | Notes |
|---|---|---|
| id | int, key | |
| player_id | int, players | |
| active_player_id | int, null, unique | the player while in progress, else null (FR-002) |
| started_at | instant | |
| last_action_at | instant | start, answer, rating or skip, next puzzle (FR-013) |
| ended_at | instant, null | |
| outcome | enum `won`, `failed`, `expired`, null | ended early counts as `expired` (FR-018) |

### pool_renewals

| Column | Type | Notes |
|---|---|---|
| id | int, key | the latest one defines the active pool |
| month | char(7) | `YYYY-MM`, Swiss time |
| ordinal | tinyint | 0 automatic, higher by command; unique with month |
| renewed_at | instant | |

### pool_puzzles

`renewal_id` (pool_renewals), `puzzle_id` (puzzles); primary key both.

## Changed: attempts

- `run_id` becomes a reference to `runs`; new `run_position` (tinyint, null), the puzzle number in the run.
- New unique keys `(run_id, puzzle_id)` and `(run_id, run_position)`.
- An attempt has exactly one of `daily_set_id` and `run_id`.
- A timeout: `timed_out` true, `answered_at = served_at + limit`, `option` null, `correct` false.

## Changed: ratings

Same table; a later rating of the same player and puzzle replaces value and time (research 8).

## Rules in code (`src/lib/server/run/runRules.ts`)

| Constant | Value |
|---|---|
| lives | 3 |
| time limit per level I–X, seconds | 60, 75, 85, 100, 115, 125, 140, 155, 165, 180 |
| answer allowance | 2 s |
| run expiry after the last action | 24 h |
| active puzzles per level | 30 |

## Derived from a run's attempts

- **lives** = 3 − answered attempts that are not correct.
- **level** = 1 + correct attempts, at most 10.
- **missed novelty** = novelty of the last answered attempt's puzzle, if it is not correct.
- **total solve time** = sum of `answered_at − served_at` (FR-019).

## Run states

```
(none) --start--> puzzle --answer | timeout--> rating --rate | skip--> feedback --next--> puzzle
                                                                       feedback (ended) --> result --start--> puzzle
any state in progress --end run | 24 h idle--> expired
```

- `won` (correct on level X) and `failed` (last life) are written with the answer or timeout; the rating step and the
  feedback still follow.
- Ending or expiry closes an open puzzle as a timeout with `answered_at` no later than its deadline.
- An expired run shows no result: the page shows the start state.

## Seen puzzles

Per player and puzzle, the latest `served_at` over all attempts, daily and run.
