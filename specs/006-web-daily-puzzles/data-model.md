# Data Model: Web Skeleton and Daily Puzzles

MariaDB tables, written by Drizzle (`apps/web/src/lib/server/store/schema.ts`). Times are UTC `DATETIME(3)`; days are
`DATE` in Europe/Zurich. JSON values are `LONGTEXT` holding JSON (research 3).

## Puzzles

### `puzzles` — one imported pool record

| Column | Type | Notes |
|---|---|---|
| `id` | int, auto | primary key |
| `level` | tinyint | 1–10 |
| `seed` | int | |
| `generator_version` | char(64) | SHA-256 hex |
| `format` | int | definition format of the record |
| `definition` | json text | `{ scene, question }`, enough to render again |
| `novelty_kind` | varchar | `rule` or `structure`, null when the record has none |
| `novelty_name` | varchar | |
| `difficulty` | decimal(5,2) | |
| `field_class` | char(1) | A–E |
| `has_hidden_field` | bool | |
| `has_noise` | bool | |
| `matrix_svg` | longtext | |
| `option_svgs` | json text | `[{ letter, svg }]` in shuffled order |
| `answer` | tinyint | index into `option_svgs` |
| `blueprint` | json text | |
| `solution` | json text | solution block |
| `solved_matrix_svg` | longtext | the solved matrix (research 15); served only after the answer |
| `imported_at` | datetime | |

Unique: (`level`, `seed`, `generator_version`), the record's identity (FR-003). Index: (`level`).

Pages read a puzzle through `publicPuzzle`, which holds only id, level, whether it has a hidden field (visible in
the picture anyway) and the SVGs; `answer`, `blueprint`,
`solution` and `solved_matrix_svg` are read by the answer check, the feedback after an answer and the maintainer tool (FR-006, FR-015,
research 14).

## Daily sets

### `daily_sets`

| Column | Type | Notes |
|---|---|---|
| `id` | int, auto | primary key |
| `day` | date | unique: at most one set a day (FR-007) |
| `kind` | enum `scheduled`, `automatic` | |
| `ready_at` | datetime, null | set when all 4 explanations are stored; always null for `automatic` |
| `created_at` | datetime | |

### `daily_set_puzzles`

| Column | Type | Notes |
|---|---|---|
| `set_id` | int | references `daily_sets` |
| `position` | tinyint | 1–4, ascending level by `DAILY_LEVELS` |
| `puzzle_id` | int | references `puzzles` |
| `explanation` | text, null | reviewed explanation; null until loaded; kept but never shown when the set is automatic |

Primary key: (`set_id`, `position`). Unique: (`set_id`, `puzzle_id`). A puzzle may appear in several sets only by the
fallback of FR-008.

**State of a set**

```text
scheduled, not ready ──(4 explanations loaded)──▶ scheduled, ready ──(its day)──▶ live ──(next day)──▶ past
        │
        └──(its day arrives, still not ready)──▶ automatic (same puzzles, no explanations)

no set on a day ──(first request of the day)──▶ automatic (drawn by FR-008), live
```

A set is served only on its day (FR-010) or, to finish a play started before midnight, on the day after (research 6).

## Players

### `players`

| Column | Type | Notes |
|---|---|---|
| `id` | int, auto | the anonymous player id |
| `created_at` | datetime | first visit |

### `sessions`

| Column | Type | Notes |
|---|---|---|
| `token_hash` | char(64) | primary key, SHA-256 of the cookie token (research 5) |
| `player_id` | int | references `players` |
| `created_at` | datetime | |
| `last_seen_at` | datetime | renewed on every visit |

### `visits`

| Column | Type | Notes |
|---|---|---|
| `player_id` | int | |
| `day` | date | |

Primary key: (`player_id`, `day`). One row per player and day with a page load (FR-025).

No IP address, user agent or other identifier is stored anywhere (FR-026).

## Logging

### `attempts`

| Column | Type | Notes |
|---|---|---|
| `id` | int, auto | primary key |
| `player_id` | int | |
| `puzzle_id` | int | |
| `daily_set_id` | int, null | set for daily puzzles |
| `run_id` | int, null | reserved for the run of slice 3; null here |
| `served_at` | datetime | written once when first shown |
| `answered_at` | datetime, null | written once: the first answer is final |
| `option` | tinyint, null | index of the chosen option |
| `correct` | bool, null | |
| `timed_out` | bool | always false for daily puzzles |

Unique: (`player_id`, `daily_set_id`, `puzzle_id`). An attempt moves from served to answered and never back.

A **daily play** is not a table: it is the player's attempts of one set. Started = at least one answered; finished =
4 answered; total time = last `answered_at` − first `served_at` (research 10).

### `ratings`

| Column | Type | Notes |
|---|---|---|
| `player_id` | int | |
| `puzzle_id` | int | |
| `value` | tinyint | 1–5 (`RATING_RANGE`) |
| `rated_at` | datetime | |

Primary key: (`player_id`, `puzzle_id`); a later tap replaces the value (FR-024). Only after the player answered that
puzzle.

### `explanation_views`

| Column | Type | Notes |
|---|---|---|
| `player_id` | int | |
| `puzzle_id` | int | |
| `daily_set_id` | int | |
| `viewed_at` | datetime | first opening |

Primary key: (`player_id`, `puzzle_id`): logged once (FR-023).

## Validation rules

- Import: every line parses as a pool record with all keys of `POOL_RECORD_KEYS` (`solvedMatrixSvg` included), a known `format`
  (`DEFINITION_FORMAT` of the workspace package), `answer` within `optionSvgs`; otherwise the whole file is refused
  (FR-004).
- An answer's `option` lies within the puzzle's options; a rating's value within `RATING_RANGE`.
- An explanation file's sets and positions must match stored scheduled sets; a non-empty explanation for all 4 makes
  a set ready.
