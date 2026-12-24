# Contract: Rule Names

Rule names appear in puzzle definitions, solution blocks, pool records, the skill's state file and `--layer`.

| Before | After |
|---|---|
| `setOperation(op=firstMinusSecond…)` | `setOperation(op=firstErasedBySecond…)` |
| `setOperation(op=secondMinusFirst…)` | `setOperation(op=secondErasedByFirst…)` |
| rule type and novelty `xorDifference` | `xorErasure` |

Unchanged: `absoluteDifference`, `symbolDifference(order=firstMinusSecond…)`, `sideDifference(order=secondMinusFirst…)`.

The old names are not accepted.

## Explanation sentences

| Operation | Sentence (after "In each row, field 3 is") |
|---|---|
| `firstErasedBySecond` | the **erasure** of field 1 by field 2: it has field 1's {many}, minus those that field 2 also has. |
| `secondErasedByFirst` | the **erasure** of field 2 by field 1: it has field 2's {many}, minus those that field 1 also has. |
