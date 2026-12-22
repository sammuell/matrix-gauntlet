# Contract: Web Routes and Maintainer Commands

## Routes

| Route | Action | Input | Returns |
|---|---|---|---|
| `/daily?puzzle=n` | `explain` | `puzzle` (id) | `{ explanation, puzzleId }`, or a refusal |
| `/run?puzzle=n` | `explain` (new) | `puzzle` (id) | the same |

Refused when the cookie is unknown, the puzzle's feedback is not open to this player (no answer or timeout, or the
rating step still open). A refusal stores nothing. A success logs the view once.

Every feedback offers "Show explanation". The page data never holds the text or the solution block.

## Maintainer commands

```text
maintain migrate | import <file> | stats --from <YYYY-MM-DD> --to <YYYY-MM-DD> | renew-pool
```

- `schedule` and `explanations` are removed, with the explanation file and the `daily/` folder.
- `stats` has no `set` column.
