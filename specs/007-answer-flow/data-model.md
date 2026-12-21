# Data Model: Deliberate Answer and Rating Step

Changes to `specs/006-web-daily-puzzles/data-model.md`. Everything not named here stays as it is.

## `attempts` — one new column

| Column | Type | Notes |
|---|---|---|
| `rating_step_done_at` | datetime(3), null | When the player rated or skipped; null while the rating step is open or before the answer |

Validation:

- `rating_step_done_at` is written only when `answered_at` is set, and only while it is null: the first rating or
  skip is final (research 5).
- `rating_step_done_at` ≥ `answered_at`.
- The result's total time still ends at the last `answered_at` (FR-014); `rating_step_done_at` is not read by it.

Migration `0001_rating_step.sql`: add the column; set it to `answered_at` for every answered attempt (research 7).

## `ratings` — final once written

Columns unchanged. A rating is inserted at most once per player and puzzle; a later insert leaves it unchanged
(research 6). It is written only in the request that closed the rating step with a grade.

## Attempt states

```text
served ──answer──▶ answered, rating step open ──rate or skip──▶ rating step done
(answered_at null)  (answered_at set,             (rating_step_done_at set;
                     rating_step_done_at null)     with a rating row only after rate)
```

What the daily page shows per state of the attempt at the player's position:

| Attempt state | Page state | May contain |
|---|---|---|
| served | puzzle | matrix, options (public only) |
| answered, rating step open | rating | number, level, question, purpose line, grades, Skip; nothing about the answer |
| rating step done | feedback | headline, solved matrix, marked options, explanation, next |

## Store interface

| Change | Contract |
|---|---|
| new `finishRatingStep(attemptId, at): Promise<boolean>` | Writes `rating_step_done_at` only while the attempt is answered and the column is null; true when written |
| `rate(rating)` | Stores the rating unless the player already rated the puzzle; never replaces |
| `Attempt` | gains `ratingStepDoneAt: Date \| null` |

## Derived view (`play.ts`)

`View` gains `{ kind: 'rating', position }`. `viewOf` returns, in order of precedence:

1. `rating` for the answered attempt whose rating step is open (at most one, since puzzles are answered in order),
   whatever position the page asks for;
2. `feedback` for a requested position whose rating step is done;
3. `puzzle` for the first unanswered position;
4. `result`.

`explanationOf` returns an explanation only when the puzzle's rating step is done (FR-009).
