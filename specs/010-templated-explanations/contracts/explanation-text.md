# Contract: Explanation Text

```ts
explanationOf(block: SolutionBlock): string
```

Exported by `matrix-gauntlet-tools`. Pure: the same block gives the same text.

## Format

Plain text, as `explanationBlocks.ts` reads it: "- " lines become a list, other lines paragraphs.

1. One "- " line per entry of `layers`: `<Name>: <rule sentence>`, then the values of the line with the "?" where
   they read well ("In this row: 3, 4, 5.").
2. A "- " line for `noise`, when set.
3. A "- " line for `hidden`, when set: from which rows or columns each rule is found without it. Left out when there
   is none.
4. `Difficulty N`, one decimal for fractions.

## Example

```text
- Outer figure: its number of corners grows by 1 along each row. In the bottom row: 3, 4, 5.
- Inner figure: its fill takes each of three values once in every row. In the bottom row: black, white, gray.
- The line style changes randomly and carries no rule.
Difficulty 6.5
```

The sentences are reviewed on the sample page before the big export; the wording above is not fixed.

## Words

- A line with the "?" is "this row" or "this column", with its place: "top", "middle", "bottom", "left", "right".
- A whole-matrix rule speaks of "the matrix".
- Rotation and position values are directions: up, up-right, right, down-right, down, down-left, left, up-left.
- Places and symbols are not listed: "the solved matrix shows them".
- Glossary terms of `CLAUDE.md`, American English. Never a rule id, feature name or value code.
