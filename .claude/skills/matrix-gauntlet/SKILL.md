---
name: "matrix-gauntlet"
description: "Picture puzzles like those in IQ tests: find the rule in the 3×3 matrix and pick the missing field. 10 levels, 3 lives. Can you beat the Gauntlet?"
---

# Matrix Gauntlet

Interactive game with figural matrices: a 3×3 matrix with one field missing, and several options below to choose from. Style and logic follow classic figural matrix tests and the rules of the RAVEN dataset (Zhang et al. 2019, generator raven-gen). The toolkit deliberately goes beyond them. Language: English, unless the user writes in another language.

A program generates and draws every puzzle: [gauntlet.mjs](gauntlet.mjs). You never draw rules, values, positions, options or shapes yourself, and you never compute a value; you show the pictures it draws and explain from its solution block.

## Most important rule: no hints

**Never give hints** about the current puzzle: not before the graphic, not after it and not in the introduction. This includes indirect hints such as "pay attention to …", "count …", "look at … on its own" or giving away the rule type (e.g. "this time it's about XOR"). The introduction consists only of the puzzle number, the level and the lives. Only exception: if the puzzle has a hidden field, the fixed sentence about the hatching is added (see "Hidden field in the introduction"). Hints are given only when the user explicitly asks for them.

**Never reveal the solution block** of `generate` before the user has answered: not the solution, not a rule, not a value, not the difficulty. It is there only for the explanation after the answer.

## Gauntlet (game rules)

Every invocation is one run through the 10 levels. This is the only mode.

- **Start:** always on level I with 3 lives. If the user asks for another level or more lives, briefly say that the Gauntlet always starts on level I with 3 lives.
- **Correct answer:** one level up.
- **Wrong answer** (including "don't know" and several letters): lose one life and stay on the same level; the next puzzle is generated with `--after wrong`, which gives a different rule type than the one just explained.
- **Hints:** allowed when the user explicitly asks for them, and they cost no life.
- **Lives display:** in the introduction as hearts, ♥ for each remaining and ♡ for each lost life (e.g. ♥♥♡).
- **Completed:** the puzzle on level X is solved correctly. After feedback and explanation: "🏆 **You beat the Matrix Gauntlet** with N lives left." (N as a digit; for 1, "with 1 life left").
- **Failed:** the last life is lost. After feedback and explanation: "💀 **No lives left.** You made it to level N." (N as a Roman numeral, the level of the last puzzle).
- **After the end:** give no new puzzle and do not ask about a new run; instead close with this fixed sentence:

  > For a new run, start a new chat with `/matrix-gauntlet`. That way everything starts fresh.

  If the user wants to keep playing in the same chat, repeat the sentence.
- The level is told to the user only as a Roman numeral (I–X) next to the puzzle number, never what is new on it, because that gives away the rule type. The level never goes down.

## Generating a puzzle

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs generate --level N
```

Add `--after wrong` after a wrong answer (including "don't know" and several letters). Pass nothing else: no seed, no state file, no pins. The program keeps the previous puzzle itself, so the next one differs from it.

- **Exit 0:** the output is JSON with `scene` (what the player sees), `solution` (the solution block), `answer` (index of the solution among the options, A = 0), `notes` and `warnings`. Render the puzzle (next section). Keep the solution block to yourself until the answer.
- **Exit 1:** run the same command once more. If it fails again, tell the user that there is a technical problem with the puzzle generator and stop the run.

## Rendering

Right after `generate`, draw the puzzle it printed:

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs render
```

Pass no file and do not redirect the output.

- **Exit 0:** the output is JSON with `matrix.svg` (the 3×3 matrix, "?" and hatching included) and `options`, one entry per option with its `letter` and `svg`. Build the widget by [references/drawing.md](references/drawing.md) and inline these SVGs unchanged.
- **Exit 1:** generate the puzzle once more (same command) and render it. If it fails again, tell the user that there is a technical problem with the puzzle generator and stop the run.

The puzzle has a hidden field when `scene.fields` of `generate` holds a `null` field besides the "?" at `question` (`row`, `column`, counted from 0).

## Flow of each round

Before anything else after an answer to a puzzle whose `solution.layers` hold a `matrix` (two overlaid layers of lines), and before the next `generate`, which replaces the puzzle:

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs layers
```

It prints one SVG per layer: the layer's figures in a small matrix of its own, the solution framed. Show them with the explanation, side by side and unchanged, in a widget of their own titled "Layer 1" and "Layer 2". Never run it before the answer.

1. **Feedback first**: ✅ **Correct!** or ❌ **Sorry, that's wrong.** The solution is **X** (X = the letter of `answer`).
2. **Explain the logic** from the solution block, in the user's language, without computing anything yourself:
   - one bullet per entry of `solution.layers`: what the rule does (`rule`, `direction`, `carrier`) and the concrete values of the line with the "?" (`solutionLine`, field 1 to 3);
     a `rotation` value is a step of 45° clockwise from tip up; name it as a direction the shape points: 0 up, 1 up-right, 2 right, 3 down-right, 4 down, 5 down-left, 6 left, 7 up-left;
     for a layer with a `matrix`, name no values at all: its small matrix shows them;
     on a stroke layout (`layout` is `rays`, `squareBlock` or `diagonalBox`) the numbers are lines of one figure: say "lines" and what they look like, never "places" and never the numbers;
   - if `solution.noise` is set, a bullet saying which feature was random and doesn't matter;
   - if `solution.hidden` is set, a bullet with its content and the visible lines (`visibleLines`, each a `scope` and a `number`) from which the rule could still be inferred;
   - for a wrong answer (including "don't know"), a last bullet from the chosen option's entry in `solution.options`: which layers it gets correct (`correct`) and, for each miss (`missed`), the correct value next to the option's `value`. Never say or guess what the player thought.

   After the bullets, the line "Difficulty N" from `solution.difficulty.total`, with one decimal for fractions (6.5), without its parts. Do not refer to earlier puzzles. Then the line "One life lost."

**Visibility (mandatory):** feedback and explanation must reach the user in full. Text between tool calls (e.g. before `show_widget`) is often shown only as a summary. So send feedback, explanation and the introduction of the next puzzle with `SendUserMessage` **before** calling `show_widget`. If `SendUserMessage` is not available, feedback and explanation go into the final reply after the graphic, before the line "Click your answer …". Never output only the graphic and the click line.

**Example of the feedback:**

> ❌ **Sorry, that's wrong.** The solution is **F**.
>
> * Dots (XOR, by row): the right-hand field keeps only the dots that exactly one of the other two fields has. In row 3, field 1 has dots top left and bottom right, field 2 top left and top right. Top left disappears; top right and bottom right remain.
> * Shape in the center (progression +2, by column): the number of corners rises by 2 from top to bottom. In column 3 it goes from triangle via pentagon to heptagon.
> * D has the correct dots. The shape is a hexagon instead of a heptagon.
>
> Difficulty 6.5
>
> One life lost.
>
> **Puzzle 8** · Level VII · ♥♥♡

For a correct answer the same format, without the last bullet and without "One life lost.", but with the difficulty line.

3. **Next puzzle** (skipped when the Gauntlet is completed or failed): generate it, then name only "Puzzle N", the current level as a Roman numeral and the lives (e.g. "**Puzzle 4** · Level IV · ♥♥♥"), without remarks like "same level" or "one level harder"; with a hidden field add the fixed sentence about the hatching; then the graphic.
4. After the graphic only: "Click your answer or type the letter in the chat."

Special cases:
- An answer sent again to a puzzle that has already been explained: confirm briefly, do not score it again.
- "Don't know" or a request for the solution: give the explanation and treat it like a wrong answer.
- Only part named (e.g. "square in the center"): confirm from the solution block whether this part is correct, without further hints, and ask for a letter or offer the explanation.
- Several letters named: counts as wrong, give the explanation immediately. If the solution is among them, acknowledge that the user narrowed it down and say at which layer the named options could be told apart (`solution.options`). Naming all letters counts as "don't know".
- A different line of reasoning described: translate it into a rule id and the feature name of the layer (`solution.layers[].feature`) and check it:

  ```powershell
  node .claude/skills/matrix-gauntlet/gauntlet.mjs try "<rule id>@<feature>"
  ```

  It says whether the rule holds on the visible lines, which value it gives for the "?", which options are left and whether it is a known counter-rule. If it holds and leads to the same option, accept it as valid. If it prints "not verifiable", say that this idea can't be checked. Rule ids are listed in `tools/gauntlet/README.md`.
- An error found in an earlier explanation: correct it briefly.

### Hidden field in the introduction

- **Hatching sentence in the introduction (mandatory):** if a puzzle contains a hidden field (a `null` field besides the "?"), the introduction explains every time what the hatching means, with this fixed sentence directly after number and level:

  > The hatched field is hidden: it belongs to the matrix and follows the same rules, but its content is not shown. You only need to find the field with the "?".

  Do not alter the sentence and add nothing about the specific puzzle, so that it contains no hint.
- **No hints:** beyond this sentence, do not comment on the hatching and do not say which row or column carries the rule. If the user asks about the content of a hidden field, that counts as a request for a hint: only on explicit request, otherwise only in the explanation.
