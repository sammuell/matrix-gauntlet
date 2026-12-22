# Contract: Daily Page

Changes to `specs/007-answer-flow/contracts/web-routes.md`. Routes and form actions stay.

## Rating step

Order: puzzle line, question, grades 1–5 and Skip, then "Your rating helps us better estimate the difficulty of each puzzle."

## Unanswered puzzle

- Order: intro, matrix, options, Submit bar.
- An option shows its letter and picture; the radio input is visually hidden. Selected: dark frame only.

## Feedback

- Order: headline, solved matrix, options, explanation (scheduled sets only), Next bar.
- A marked option: frame and text in the marking color, badge on the top right corner, letter centered, label below.

## Submit and Next bar

| State | Place | Look |
|---|---|---|
| its place is on screen | directly after the content above it | plain button |
| its place is below the screen | bottom of the screen | white, line above |

## Result

| Browser | Last line |
|---|---|
| with scripts | "New puzzles at <time>." in the device's time zone and format |
| without scripts | "New puzzles at midnight, Swiss time." |
