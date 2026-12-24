# Data Model: Post-Processing and Offset Draws, Erasure Rename

No stored structure changes; no format number changes.

## Variants of one family and carrier

| Split | Applies when | Kinds | Chance of the first |
|---|---|---|---|
| post-processing | rules differ in having `post` | post-processed, plain | 0.25 (`POST_PROCESSED_CHANCE`) |
| offset | rules differ in `offset` being 0 | offset 0, other offset | 0.5 (`ZERO_OFFSET_CHANCE`) |

With one kind only, it is drawn without a chance. Within a kind, every variant is equally likely.

## Arithmetic forms the generator draws

| Rule | Coefficients | Offset |
|---|---|---|
| field 1 + field 2 | a = 1, b = 1 | −3 to 3 |
| field 1 − field 2 | a = 1, b = −1 | −3 to 3 |
| field 2 − field 1 | a = −1, b = 1 | −3 to 3 |
| absolute difference | – | −3 to 3 |

Constant sum is unchanged and has no offset.

## Names

See [contracts/rule-names.md](./contracts/rule-names.md).
