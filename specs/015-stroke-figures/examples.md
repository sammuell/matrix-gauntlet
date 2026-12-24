# The first two example puzzles

Transcribed from the author's screenshots, for the fixtures of SC-001. Values are the places of the strokes shown. Both are XOR by row, checked in every complete row and for the solution.

## Rays (solution F)

Places: clockwise from the top (0) in 45° steps.

| Row | Field 1 | Field 2 | Field 3 |
|---|---|---|---|
| 1 | 1 4 6 | 0 3 6 | 0 1 3 4 |
| 2 | 1 3 5 7 | 0 1 2 3 4 5 6 7 | 0 2 4 6 |
| 3 | 3 4 5 6 7 | 1 2 4 5 7 | ? |

The source's options: A `1 2 3 5 6 7`, B `0 2 5`, C `1 2 5 6`, D `1 3 6 7`, E `0 2 4 5 6 7`, **F `1 2 3 6`**.

## Square block (solution B)

Places: horizontal edges by row, left to right (top 0 1, middle 2 3, bottom 4 5), then vertical edges by row (upper 6 7 8, lower 9 10 11).

| Row | Field 1 | Field 2 | Field 3 |
|---|---|---|---|
| 1 | 0 1 4 5 6 7 8 9 10 11 | 2 3 | 0 1 2 3 4 5 6 7 8 9 10 11 |
| 2 | 1 2 3 4 8 9 | 0 1 2 3 4 5 6 8 9 11 | 0 5 6 11 |
| 3 | 0 2 3 5 6 7 10 11 | 0 1 4 5 6 8 9 11 | ? |

The source's options: A `1 4 8 9`, **B `1 2 3 4 7 8 9 10`**, C `0 1 4 5 6 7 8 9 10 11`, D `0 1 4 5 7 10`, E all 12, F `2 3 7 10`.
