# Data Model: Templated Explanations

## Solution block (changed)

Stored as text in `puzzles.solution`. Full shape: [contracts/solution-block.md](contracts/solution-block.md).

| Field | Change |
|---|---|
| `version` | new, `1` |
| `arrangement` | new |
| `regions` | new: direction of the regions of a separate arrangement, else null |
| `division` | new: division of side as sign, else null |
| `layers[].figure` | new: region, shape, size grade, dots |
| `layers[].layout` | new |
| `layers[].sectors` | new: pieces and direction of a sectors layer |
| `layers[].description` | removed |
| `hidden.visibleLines` | entries `{ scope, number }` instead of strings |
| `noise`, `options`, `difficulty`, other layer fields | unchanged |

## Explanation (not stored)

A string made from one solution block: "- " lines, key words between `**`, then "Difficulty: N". Every stored puzzle has one. See [contracts/explanation-text.md](contracts/explanation-text.md).

## Database (changes to the schema, in one new initial setup)

| Table | Change |
|---|---|
| `daily_sets` | drop `kind`, `ready_at` |
| `daily_set_puzzles` | drop `explanation` |
| `explanation_views` | `daily_set_id` becomes nullable (null: a run puzzle) |
| `puzzles` | unchanged |

## Daily set

`{ id, day, puzzles: [{ position, puzzleId }] }`. One per day, drawn on the first visit. No states.

## Explanation view

`{ playerId, puzzleId, dailySetId | null, at }`, once per player and puzzle.

It may be logged only when the player's attempt of that puzzle is answered or timed out and its rating step is done:
in the day's set for a daily puzzle, in the current run for a run puzzle.

## Store interface

Removed: `makeAutomatic`, `setExplanation`, `markReady`, `dailySetById` (only the loader used it), `DailySetKind`.
`insertDailySet` takes no kind.
