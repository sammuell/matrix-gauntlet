# Data Model: Puzzle Comments

Extends `specs/006-web-daily-puzzles/data-model.md`. One new table; no existing table gains or
loses a column. Nothing is deployed yet, so the table is part of the first setup,
`drizzle/0000_initial.sql`. Every table is declared utf8mb4 with `utf8mb4_general_ci` (research 4).

## Comment (`comments`)

| Column | Type | Meaning |
|---|---|---|
| `attempt_id` | int, primary key, references `attempts.id` | the attempt the comment belongs to; at most one each (FR-009) |
| `text` | varchar(1000), not null | as written, line breaks as LF; never blank |
| `written_at` | datetime(3), not null | when it was first written |
| `changed_at` | datetime(3), not null | when it was last changed; equals `written_at` until then |

## Rules

| Rule | Where |
|---|---|
| At most 1,000 characters, counted after CRLF became LF; more is refused and stores nothing | `src/lib/comment.ts`, checked by the server logic before any write |
| White space only counts as empty; empty removes the comment | server logic |
| Text equal to the one shown stores nothing | server logic |
| Rating step: stored only by the request that closes the step | `logging.ts` |
| Rating step: the grade is optional; `ratings.value`, 1 to 5 as before, now says how much thinking the puzzle took; no grade writes no row, a value that is no grade is refused | `logging.ts` |
| Feedback page: only for an attempt whose feedback the player may see, a daily one through the day after its set's day | `feedbackAccess.ts`, one function per mode, shared with the explanation; `playOn` finds the play of the day the address names |

## States

```text
none ──write──▶ stored (changed_at = written_at) ──change──▶ stored (changed_at later)
  ▲                                │                               │
  └────────────── empty ───────────┴───────────────────────────────┘
```

Writing again after removing starts over, with a new `written_at`.

## Store interface

| Method | Does |
|---|---|
| `writeComment({ attemptId, text, at })` | inserts, or replaces text and `changed_at`; the last write wins |
| `removeComment(attemptId)` | deletes; no comment is no error |
| `commentOf(attemptId)` | the text, or undefined |

## Reading for the maintainer

```sql
SELECT c.attempt_id, c.written_at, c.text, p.level, p.id AS puzzle, a.`option`, a.correct, a.timed_out, r.value AS rating,
       c.written_at <= a.rating_step_done_at AS before_solution, c.changed_at > c.written_at AS changed,
       IF(a.run_id IS NULL, 'daily', 'run') AS played
FROM comments c
JOIN attempts a ON a.id = c.attempt_id
JOIN puzzles p ON p.id = a.puzzle_id
LEFT JOIN ratings r ON r.player_id = a.player_id AND r.puzzle_id = a.puzzle_id
ORDER BY c.written_at DESC;
```

`option` counts from 0 (A). A rating belongs to player and puzzle: after a puzzle came back, it is the latest one.
