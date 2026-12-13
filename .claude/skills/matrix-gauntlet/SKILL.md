---
name: "matrix-gauntlet"
description: "Picture puzzles like those in IQ tests: find the rule in the 3×3 matrix and pick the missing field. 10 levels, 3 lives. Can you beat the Gauntlet?"
---

# Matrix Gauntlet

Interactive game with figural matrices: a 3×3 matrix with one field missing, and several options below to choose from. Style and logic follow classic figural matrix tests and the rules of the RAVEN dataset (Zhang et al. 2019, generator raven-gen). The toolkit deliberately goes beyond them. Language: English, unless the user writes in another language.

## Most important rule: no hints

**Never give hints** about the current puzzle: not before the graphic, not after it and not in the introduction. This includes indirect hints such as "pay attention to …", "count …", "look at … on its own" or giving away the rule type (e.g. "this time it's about XOR"). The introduction consists only of the puzzle number, the level and the lives. Only exception: if the puzzle has a hidden field, the fixed sentence about the hatching is added (see "Hidden field in the introduction"). Hints are given only when the user explicitly asks for them.

## Gauntlet (game rules)

Every invocation is one run through the 10 levels. This is the only mode.

- **Start:** always on level I with 3 lives. If the user asks for another level or more lives, briefly say that the Gauntlet always starts on level I with 3 lives.
- **Correct answer:** one level up.
- **Wrong answer** (including "don't know" and several letters): lose one life and stay on the same level, but with a different rule type of this level, never the one just explained. If every rule type of the level has already appeared in this run, use a rule combination that has not yet appeared. If the novelty of the puzzle was a structure (see "Earlier rules stay allowed"), a different rule type means that the rule of at least one layer differs from the puzzle just explained.
- **Hints:** allowed when the user explicitly asks for them, and they cost no life.
- **Lives display:** in the introduction as hearts, ♥ for each remaining and ♡ for each lost life (e.g. ♥♥♡).
- **Completed:** the puzzle on level X is solved correctly. After feedback and explanation: "🏆 **You beat the Matrix Gauntlet** with N lives left." (N as a digit; for 1, "with 1 life left").
- **Failed:** the last life is lost. After feedback and explanation: "💀 **No lives left.** You made it to level N." (N as a Roman numeral, the level of the last puzzle).
- **After the end:** give no new puzzle and do not ask about a new run; instead close with this fixed sentence:

  > For a new run, start a new chat with `/matrix-gauntlet`. That way everything starts fresh.

  If the user wants to keep playing in the same chat, repeat the sentence.

## Flow of each round

1. **Feedback first**: ✅ **Correct!** or ❌ **Sorry, that's wrong.** The solution is **X**.
2. **Explain the logic**: one bullet per layer, with the concrete calculation for the solution row or column (the row or column with the "?", depending on the layer's direction). If the puzzle contains noise, a bullet follows saying which features were random (e.g. "The rotation of the individual shapes was random and doesn't matter"). If it contains the hidden field, a bullet follows with its content and with the visible fields from which the rule could still be inferred. For a wrong answer (including "don't know") a last bullet follows: what does the chosen option get correct, which layer does it miss, and what reasoning error led to it? Do not refer to earlier puzzles. Then the line "One life lost."

**Visibility (mandatory):** feedback and explanation must reach the user in full. Text between tool calls (e.g. before `show_widget`) is often shown only as a summary. So send feedback, explanation and the introduction of the next puzzle with `SendUserMessage` **before** calling `show_widget`. If `SendUserMessage` is not available, feedback and explanation go into the final reply after the graphic, before the line "Click your answer …". Never output only the graphic and the click line.

**Example of the feedback:**

> ❌ **Sorry, that's wrong.** The solution is **F**.
>
> * Dots (XOR, by row): the right-hand field keeps only the dots that exactly one of the other two fields has. In row 3, field 1 has dots top left and bottom right, field 2 top left and top right. Top left disappears; top right and bottom right remain.
> * Shape in the center (progression +2, by column): the number of corners rises by 2 from top to bottom. In column 3 it goes from triangle via pentagon to heptagon.
> * D has the correct dots but a hexagon. You read the shape by row and saw a step of +1 there. You solved the dots correctly.
>
> One life lost.
>
> **Puzzle 8** · Level VII · ♥♥♡

For a correct answer the same format, without the last bullet and without "One life lost."
3. **Next puzzle** (skipped when the Gauntlet is completed or failed, see "Gauntlet"): only name "Puzzle N", the current level as a Roman numeral and the lives (e.g. "**Puzzle 4** · Level IV · ♥♥♥"), without remarks like "same level" or "one level harder"; with a hidden field add the fixed sentence about the hatching; then the graphic.
4. After the graphic only: "Click your answer or type the letter in the chat."

Special cases:
- An answer sent again to a puzzle that has already been explained: confirm briefly, do not score it again.
- "Don't know" or a request for the solution: give the explanation and treat it like a wrong answer.
- Only part named (e.g. "square in the center"): confirm whether this part is correct, without further hints, and ask for a letter or offer the explanation.
- Several letters named: counts as wrong, give the explanation immediately. If the solution is among them, acknowledge that the user narrowed it down and say at which layer the named options could be told apart. Naming all letters counts as "don't know".
- A different line of reasoning described: check it against the data. If it holds in all complete rows or columns and leads to the same option, accept it as valid.
- An error found in an earlier explanation: correct it briefly.

### Hidden field in the introduction

- **Hatching sentence in the introduction (mandatory):** if a puzzle contains a hidden field, the introduction explains every time what the hatching means, with this fixed sentence directly after number and level:

  > The hatched field is hidden: it belongs to the matrix and follows the same rules, but its content is not shown. You only need to find the field with the "?".

  Do not alter the sentence and add nothing about the specific puzzle, so that it contains no hint.
- **No hints:** beyond this sentence, do not comment on the hatching and do not say which row or column carries the rule. If the user asks about the content of a hidden field, that counts as a request for a hint: only on explicit request, otherwise only in the explanation.

## Generating a puzzle

Before every puzzle, go through these steps in order. Each step names where its rules are; read a reference file when a step needs it. The steps add no rules of their own.

1. **Level:** take the current level from "Gauntlet" and look it up in "Levels" below: what is new on it and its parameters.
2. **Rules:** draw the rules of the layers (see "Random choices") by "Levels" (rule level, earlier rules, repetition) and "Gauntlet" (after a wrong answer). Every rule, with its variants and their rule levels: [references/rules.md](references/rules.md). Then draw the feature that carries each rule ("Which feature carries a rule" in the same file), so that line style and stroke width are drawn as carriers as often as any other feature. The number of plausible variants per layer also limits the choice: see "2 layers" in [references/options.md](references/options.md).
3. **Place model:** anchor, places, values, features, layers and the direction of each layer, with ordered scales and sizes: [references/drawing.md](references/drawing.md).
4. **Position of the "?":** [references/question.md](references/question.md).
5. **Noise and hidden field:** whether they are allowed is in "Parameters per level" below; how to use them is in "Noise" and "Incomplete information" in [references/rules.md](references/rules.md).
6. **Options:** [references/options.md](references/options.md).
7. **Verification:** [references/verification.md](references/verification.md). Show the graphic only after it passes.
8. **Rendering:** "Rendering" in [references/drawing.md](references/drawing.md).

## Random choices

Make every random choice with a random number generator, never by picking in your head:

```powershell
node -e "console.log(require('crypto').randomInt(n))"
```

This prints a whole number from 0 to n − 1.

- **Random means uniform:** wherever the skill says random, at random or uniformly, look up the set of possible values (e.g. for symbol values "Values per place" in [references/drawing.md](references/drawing.md)), put it in a fixed order, draw a number from 0 to n − 1 and take the item at that position, counting from 0.
- **Percentages:** for p %, draw from 0 to 99; it applies if the number is below p (e.g. 40 %: 0–39).
- **Limits first:** before the draw, remove the items a rule forbids (e.g. the rule type just explained after a wrong answer). Use the result as it comes; never draw again because you dislike it.
- **Carrier:** the feature that carries a rule is drawn per layer, uniformly from the carriers the table "Which feature carries a rule" in [references/rules.md](references/rules.md) allows; it is never what comes to mind first.
- **One draw per choice,** in the order of "Generating a puzzle".
- **Redraw after verification:** the verifier is the only reason to draw again. If it rejects the data, draw again the values of the layer it names (e.g. the start values of a progression), not the rules. After 3 rejected attempts, draw the rules again too.

## Levels

Difficulty comes mainly from harder and less visible rules, not from stacking many rules.

### New on each level

Every rule named here has a card with its variants in [references/rules.md](references/rules.md); the number of layers and their directions are in "Parameters per level".

- **I:** One layer, simplest basic rule: constant, progression ±1 in both directions (not on the number of corners of the shape) or step-by-step build-up or break-down within one figure
- **II:** One layer, harder basic rule: Latin, progression ±1 of the number of corners, rotation, mirroring, inversion (color inversion or place complement), foreground and background or spiral with one end (step ±1)
- **III:** Two separate layers with basic rules, both in the same direction; new rule: place complement without visible places
- **IV:** Two layers with different directions (by row vs. by column), Distribute Three, progression with free start value, a feature bundle with two non-constant rules, movement of two elements or spiral with two ends (step ±1, both ends in the same direction)
- **V:** Two layers, one of them with a simple set operation (OR, AND), Latin or Distribute Three with "empty" as one of the three values, arithmetic with counts, progression ±2, progression with a step that changes per column or row, coupling between features, hidden features (intersections, total corners), spiral with step ±2 or spiral with two ends in different directions
- **VI:** Two layers with XOR, difference, progression ±3, nesting outer/inner or hidden features (enclosed areas, free line ends)
- **VII:** Overlaid layers with coincidence, operation + post-processing, NOR, progression with a step that changes within the row or column, or inverse problem (the "?" on field 1 or 2 of an invertible operation)
- **VIII:** Different operations per kind of element, side as sign or XNOR
- **IX:** Arithmetic with symbol values, inventory, occlusion, rotation along the diagonals or rules over the whole matrix
- **X:** Three layers (8 options), at least one of them with a rule of level VII–IX

### Parameters per level

| Level | Layers | Directions of the layers | Line styles | Noise | Hidden field | Field classes of the "?" |
|---|---|---|---|---|---|---|
| I | 1 | – | solid | none | none | A |
| II | 1 | – | solid | none | none | A |
| III | 2 | same | solid, long dash, dotted | none | none | A |
| IV | 2 | different, only if that is the novelty chosen for the puzzle | solid, long dash, dotted | none | none | A–C |
| V | 2 | – | solid, long dash, dotted, short dash, dash-dot | none | none | A–E |
| VI | 2 | – | solid, long dash, dotted, short dash, dash-dot | in about 40% of puzzles, not together with a hidden field | in about 40% of puzzles, not together with noise; if present, in the row or column of the "?" and not on an operation's "?" line; if no field qualifies, none | A–E |
| VII | 2 | – | all seven | in about 40% of puzzles, not together with a hidden field | in about 40% of puzzles, not together with noise; if present, in the row or column of the "?" and not on an operation's "?" line; if no field qualifies, none | A–E |
| VIII | 2 | – | all seven | in about 40% of puzzles, also together with a hidden field | in about 40% of puzzles, also together with noise; if present, any field except the "?" and the "?" line of an operation layer; if no field qualifies, none | A–E |
| IX | 2 | – | all seven | in about 40% of puzzles, also together with a hidden field | in about 40% of puzzles, also together with noise; if present, any field except the "?" and the "?" line of an operation layer; if no field qualifies, none | A–E |
| X | 3 | – | all seven | in about 40% of puzzles, in addition to the hidden field | always; never in the row or column of the "?" | D–E |

- **Directions:** "–" means the level prescribes no direction. On level IV, "two layers with different directions" is one of the novelties of the level, like Distribute Three: a puzzle that uses another novelty may run both layers in the same direction; see "Direction" in [references/drawing.md](references/drawing.md).
- **Line styles:** "all seven" adds wavy and zigzag. The line style is chosen at random and uniformly from the allowed ones (see "Random choices" and "Ordered scales" in [references/drawing.md](references/drawing.md)).
- **Noise and hidden field:** "in about 40% of puzzles" is a percentage draw (see "Random choices"), one for noise and one for the hidden field. On levels VI–VII, where they exclude each other, draw the hidden field first and draw noise only if the puzzle has no hidden field. At most one noise feature per puzzle (see "Noise" in [references/rules.md](references/rules.md)).
- **Field classes:** the classes with a weight above 0; from level IV on, the "?" is no longer always bottom right. Classes, weights and procedure: [references/question.md](references/question.md).
- **Hidden field:** at most one per puzzle, present or not (see the table). Position and the rules around it: [references/rules.md](references/rules.md) "Incomplete information".

### Rule level and repetition

- The level is told to the user only as a Roman numeral (I–X) next to the puzzle number, never its description from "New on each level", because that gives away the rule type.
- Advancement and lives are governed by the section "Gauntlet". The level never goes down.
- Never the same rule combination or the same anchor twice in a row.
- **Earlier rules stay allowed:** the list names the novelties of a level. Which novelty a puzzle uses is chosen anew in every puzzle, uniformly across the novelties the list names for the level, as far as the other requirements (e.g. after a wrong answer) allow. Most novelties are rules: then at least one layer carries it. The others are structures (see "Structures" in [references/rules.md](references/rules.md)): the second layer on level III, different directions and the feature bundle on level IV, nesting on level VI and the third layer on level X. If a structure is drawn, all layers carry rules of earlier levels, arranged as the structure says; on level X, one of the three layers carries a rule of level VII–IX, drawn uniformly across those rule types. The other layers are chosen uniformly across the rule types of earlier levels (rule level below the current level, see the variant tables in [references/rules.md](references/rules.md)), as far as the other requirements allow. Both draws: see "Random choices". A rule with a larger step includes the smaller ones (e.g. on level V progression ±2 in one layer, Latin or progression ±1 in the other).
- **Rule level of a layer:** the first level of "New on each level" on which its rule appears, with the step (e.g. constant and progression ±1: I, progression ±1 of the number of corners and Latin: II, spiral with one end (step ±1): II, Distribute Three and progression with free start value: IV, progression ±2: V, XOR: VI). In a feature bundle every non-constant feature counts like a layer of its own.
