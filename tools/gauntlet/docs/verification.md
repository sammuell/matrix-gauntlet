# Verification

What the checks in `src/checks/` hold every puzzle to, and why. The generator runs them in-process on every draft; `gauntlet.mjs verify <puzzle.json>` runs them on a puzzle written by hand.

For every layer the verifier tries all rules of the toolkit, including non-obvious ones: all 16 Boolean functions with symmetries and complement, all steps and directions up to the diagonals, arithmetic rules on derived counts (total count and per region). It fills the hidden field and the "?" by brute force. The puzzle format is in the README.

Exit codes of `verify`: 0 valid (warnings concern alternatives no option points to, or distractors without an explainable reasoning error); 1 a check fails, and the message names the counter-rule and the option it leads to; 2 a rule family is not supported, and the reported layer has to be checked by hand against the list below.

**Limitation:** the verifier solves every feature on its own. It does not detect an alternative that explains a layer through another feature; check coupled features by hand.

The verifier implements the following points; for rule families with exit 2 they still apply as a checklist:

- Every rule holds in all complete rows or columns (assert).
- Obvious alternative rules do **not** hold: other set operations (with subset cases, watch that erasure and XOR do not give the same result), other direction, without post-processing or without inversion, erasure or difference in the reverse direction, with swapped sign, sum instead of difference, for Latin and Distribute Three a value that occurs in no other row. If an alternative gives a different solution, change the data.
- **All cases visible:** for rules that combine values per place, every case of the operation table occurs at least once in the complete rows or columns: for symbol values 1 + 1, 1 + 2 and 2 + 2, for side as sign the mutual canceling.
- Compute the solution from the rules. To do so, treat the field with the "?" like a hidden field: try all values from the value range of the place model; exactly one may satisfy all rules. The position of the "?" is admissible for every layer (see [question.md](question.md)).
- Exactly one option matches the solution, all options are different.
- **Every rule needed:** for every layer there is an option that misses only this layer.
- **No majority:** for every feature, the value of the solution does not occur more often than the most frequent wrong value.
- **No center:** the solution is not the only one with the smallest sum of feature distances to all other options. The same within every layer: the correct variant is not the only one closest to all other variants of this layer (e.g. not 5 dots with the errors 4, 6 and 7).
- **Unique decomposition:** with overlaid layers, every field and every option can be decomposed into the layers in only one way, and no two options look the same. Otherwise there are several valid solutions. The `decomposition` check looks at the drawn scene: it rejects two options with the same picture and a field or option with two equal elements on one place. The scene does not say which layer drew an element, so it relies on overlaid layers never sharing both shape and size (see "Overlaid" in [drawing.md](drawing.md)). The generator draws again on a violation; `verify` on a puzzle file without a scene skips the check.
- **Step and direction:** with progression, no other step (±1/±2/±3) and no other direction gives the same complete rows or columns. With a changing step, no constant progression gives the same visible fields; on the wrap-around, steps are compared modulo the number of places.
- **Scale limits:** all values in fields and options lie within the scale.
- **Legibility:** on the drawn scene, every element reaches the minimum radius of its shape, style, stroke width and sectors (see "Minimum radius" in [drawing.md](drawing.md)). The generator draws the scene for every set of options and draws again on a violation; `verify` on a puzzle file without a scene skips the check.
- **Noise without pattern:** the noise feature does not happen to form a rule (constant, Latin, Distribute Three, progression) in any row, column or diagonal. Otherwise the noise is drawn again.
- **Noise gives nothing away:** the solution is never the only option with the smallest or largest value of a noise measure (e.g. number of different angles in the field).
- **Collisions:** if two elements land on the same place, a rule must determine what happens (e.g. union for overlaid layers, occlusion: the upper one stays visible, XOR: cancellation). Without such a rule, collisions are forbidden, because the picture becomes ambiguous otherwise. If occlusion is part of the rule, it must visibly occur at least once in the puzzle so that it can be inferred.

- **Solvability despite hiding:** run all checks above with the visible fields only. To do so, try every possible filling of the hidden field from the value range of the place model and combine it with every combination of rule candidates per layer (toolkit rules, both directions, steps). Every combination consistent with the visible fields must give the same solution. In addition, at least one alternative rule must be consistent with a fully visible row or column and only fail on a partly visible field.
- **No shortcut:** no rule of lower difficulty, including on derived counts (total count or per region), is enough, together with the other layers, to reach the solution. Example: with OR plus mirroring, the intersection is equally large in every row; then the counting rule c = a + b − k holds as a side effect. If such a shortcut leaves several options, at least one wrong option blocks it (same count, different places). A single layer may be easier to solve, as long as another layer still needs the rule of the level (the verifier reports that as a warning).
