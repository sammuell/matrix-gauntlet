# Contract: Explanation Text

```ts
explanationOf(block: SolutionBlock): string
```

Exported by `matrix-gauntlet-tools`. Pure: the same block gives the same text.

## Format

Plain text, as `explanationBlocks.ts` reads it: "- " lines become a list, other lines paragraphs, words between `**`
bold. Bold are the layer names, the direction of a rule and what it does.

1. With more than one layer, a "- " line saying how they share the field, and that each rule can be solved on its
   own.
2. One "- " line per entry of `layers`: `<Name>: <rule sentence>`, then the values of the line with the "?" where
   they read well ("In this row: 3, 4, 5.").
3. A "- " line for `noise`, when set.
4. A "- " line for `hidden`, when set: from which rows or columns each rule is found without it. Left out when there
   is none.
5. `Difficulty: N`, one decimal for fractions.

## Example

```text
- Each field has an **outer** and an **inner** figure, each with its own rule. You can solve them **independently**.
- **Outer figure:** its number of corners grows by 1 along each row. In the bottom row: 3, 4, 5.
- **Inner figure:** its fill takes each of three values once in every row. In the bottom row: black, white, gray.
- The line style changes randomly and carries no rule.
Difficulty: 6.5
```

The sentences are reviewed on the sample page before the big export; the wording above is not fixed.

## Words

- A line with the "?" is called the row with the "?", or column or diagonal; there is only one of each.
- A whole-matrix rule speaks of "the matrix".
- A diagonal the rule shows in without the hidden field is named by its three fields.
- Never "place": the shape that sits there, else "shape" or "position".
- A set operation is named (AND, OR, XOR, NOR, NAND, XNOR, difference, NOT, implication) and then told with the shape.
  Copying a field, empty and full have no operation name.
- Rotation and position values are directions: up, up-right, right, down-right, down, down-left, left, up-left.
- Places, symbols and first filled sectors are not listed; the entry says that the solved matrix shows them.
- Glossary terms of `CLAUDE.md`, American English. Never a rule id, feature name or value code.
