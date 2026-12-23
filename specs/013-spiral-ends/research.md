# Research: Spiral Ends

All file paths are relative to `tools/gauntlet/`.

## R1. One carrier, a spiral layer names its end

**Decision**: Keep the single carrier `spiral`. A spiral layer gets `end: 'inner' | 'outer'`. A one-end spiral is one layer; a two-ended spiral is two spiral layers, inner end first, that share one figure. Carrier draw, rules and levels stay as they are.

**Rationale**: The code pairs `blueprint.layers[i]` with `puzzle.features[i]` everywhere (scene, draft, options, difficulty, explanation). Two layers give two features, 2×4 or 2×2×2 options, distractors per end, checks per end and explanation entries per end without new paths. One carrier keeps the spiral frequency unchanged (FR-013).

**Alternatives considered**: A new carrier `spiralOuter` (raises how often a spiral is drawn, duplicates the weights). One layer with two rules (breaks the pairing of layers and features in every module).

## R2. What the value of an end means

**Decision**: Both ends are stroke indices, counted from the outer end of the full-size spiral (ordinal). The outer value is the index of the first stroke shown, the inner value that of the last; a picture has `inner - outer + 1` strokes. A fixed end is a constant: 1 for the outer end, the most strokes of the layer (`N`) for the inner end.

After the fields and options are drawn, the scene shifts all indices:

```
shift       = smallest outer value in any field or option - 1
outerStroke = outer - shift
strokes     = inner - outer + 1
```

**Rationale**: One formula for inner end, outer end and two ends; the inner end alone has shift 0 and gives today's pictures. The shift puts the outermost stroke shown anywhere at stroke 1 (FR-012), so the spiral is as large as it can be, and needs no second drawing pass.

**Consequences for a moving outer end**: its step counts indices, so +1 loses a stroke. The player counts strokes, so the explanation says "gains" or "loses" accordingly and lists counts, and the verifier also checks them (R9).

**Alternatives considered**: The outer value counted outward from a split point between the two ends (the same pictures with a second counting direction). The number of strokes as the value of a single outer end (a second meaning beside the index, and a different one from two ends). Start index and number of strokes as the two features (a wrong option would mean a wrong position or length, not a wrong end).

## R3. Room for two ends

**Decision**: Every changing end takes values from `1 .. N`, the most strokes of the layer, with one end or two; a fixed end keeps its constant (R2). With two ends, every field and option shows at least 2 strokes, so the outer value stays below the inner value (changed by the maintainer review on 2026-12-23, before it 1 stroke was allowed):

- The values of both ends are drawn again together until every field has 2 strokes, up to a named limit of tries in `spiralEnds.ts`.
- A wrong option value that would leave fewer is not offered.
- The verifier reports a puzzle file with fewer as an error.

`maxStrokes` stays as it is.

**Rationale**: FR-004 allows no limit beyond the strokes of the shape. Half the strokes per end would rule out rules that fit, among them a free start at step ±2 on a square with three different starts.

**Alternatives considered**: Static ranges `1 .. floor(N/2)` and `floor(N/2)+1 .. N` (no joint condition, but it is such a limit).

## R4. Drawing the end kind and the steps

**Decision**: After the layers are drawn, a spiral layer is redrawn by `src/generator/spiralEnds.ts`:

1. The kind is uniform over `inner`, `outer` and, from the level of the two-ended spiral, `both`.
2. Each end's rule is uniform over the spiral rules of the level (`candidatesAt`), so steps and start forms are uniform (FR-014). The end that carries the level's novelty draws from the novelty's group; with two ends, which one carries it is drawn.
3. The second layer's direction constraint of levels III and IV (`fitsDirection`) still applies.
4. A pair of rules that finds no values on the shape without crossing in the trial draw is drawn again; the kind `both` stays. Many pairs never fit: about half on a triangle, a third on a square, a sixth on a pentagon or hexagon.

**Rationale**: Uniform over rules is uniform over steps, with no extra draw. Redrawing the pair, not the kind, keeps the three kinds equally frequent (FR-013). A crossing draw of values redraws only values. Today the group of a layer decides the step, which gives ±2 only 9–22 % of spiral rules from level V; FR-014 raises that to about half for one end.

**Consequences**: With two ends, the steps are uniform only among the pairs that fit. A rejected draw for another reason (no room) still redraws the blueprint. Accepted: no distribution test (project convention).

## R5. Variants of the two-ended spiral

**Decision**: Each end takes any one-end form: both directions, or a free start value by row or by column; never a diagonal. The pair is the harder variant (from level V) when a step is ±2 or one end runs by row and the other by column; otherwise the easier one (from level IV). A both-directions end follows rows and columns, so it counts as the same direction as any other end.

**Rationale**: Matches FR-006 and keeps FR-015's range of 3 to 6: two both-directions ends at ±1 weigh 3.

**Alternatives considered**: Ends only by row or by column (both would carry a free start, so the range would be 4.5 to 6).

## R6. Two ends and the number of layers

**Decision**: The two ends take one of the level's layer slots. A level with 2 layers therefore gives 3 features (2×2×2 options). Where the level already has 3 layers (level X, three-feature bundle), one layer that is neither a spiral end nor the novelty is dropped, so features stay at most 3. Two ends are not a structure and no novelty, so spirals are drawn no more often.

**Rationale**: Clarification "two-ended counts as one layer"; options are defined for at most 3 features.

## R7. Figures and arrangement

**Decision**: Arrangement, regions and figure slots count figures, not layers: the outer-end layer that follows an inner-end layer shares its figure. One helper in `spiralEnds.ts` answers this; `figureIndex`, `regionsOf`, `spiralKeepsFullSize`, the room key and the arrangement sentence of the explanation use it. Two ends alone are arrangement `single`.

## R8. Difficulty

**Decision**:

- A carrier may replace the difficulty of an axis value. For `spiral`: free start 1 (instead of 3), step ±2 adds 1 (instead of 3). With family 1 and carrier 1 this gives 2 at ±1, 3 at ±2, plus 1 for a free start. Data in `rules/axes.ts`; levels and groups unchanged.
- `difficulty.ts` counts the lighter of two spiral-end layers at half.
- Scope weights stay: a diagonal one-end spiral (level IX) keeps its +6 on top. FR-015's "4 at most" is the weight of the end itself.

**Rationale**: FR-015 with data only. The shortcut check and "who gets 4 values" read the same rule difficulty, so they follow.

## R9. Verifier

**Decision**: Each end is checked as a feature of its own. A combined or converted view "number of strokes" is added where the count differs from the value:

- Outer end only: `N - outer + 1`, a view of one feature with no extra description length, since the player reads exactly this.
- Two ends: `inner - outer + 1`, a view of both features; `uniqueSolution` also runs on it and reports only a rule that leads to a wrong option (FR-008).

Both views carry the attribute `spiral`, so a progression on the counts weighs as much as the intended rule and is no shortcut.

**Rationale**: Arithmetic counter-rules on shifted indices mean nothing to a player; on the counts they do. To know which end a single feature is, a puzzle feature gets the optional `end`. `viewsOfFeature` returns single-feature views only, so the view of two ends has to be asked for.

## R10. Definition, pins and solution block

**Decision**: See [contracts/definition-and-pins.md](contracts/definition-and-pins.md).

- Elements get `outerStroke` (omitted when 1). `DEFINITION_FORMAT` stays 1.
- Puzzle features of an outer end get `"end": "outer"` (R9).
- `--layer "<rule id>@spiral:outer"`; `:inner` or nothing is the inner end.
- Layer facts get the optional `end`. `SOLUTION_BLOCK_VERSION` stays 1, so the website still explains stored pool puzzles.

**Rationale**: Maintainer's decision: the site is not live, and all puzzles are erased and generated anew, so no stored definition of the old shape is ever read. This departs from the constitution's rule that a changed shape raises the number (plan.md, Complexity Tracking).

**Alternatives considered**: Format 2 (moves every fixture and golden file for puzzles that will not exist).

## R11. Level of the new variants

**Decision**: An outer-end rule has the levels of the same inner-end rule (±1: II, free start: IV, ±2: V); two ends from IV, the harder variant from V. The numbers live in `src/generator/levels.ts` (constitution VI); design notes name no level.

## Review of the outer end (T020)

- Spirals among 3 figures side by side fail to read (e.g. pentagon, dash-dot). Ignored, not excluded: the maintainer plans to remove 3 layers side by side. The preview leaves that size out.

## Limits found while building (T019, T051)

- **At least one turn and a stroke (FR-004)**: a spiral with fewer strokes than its shape has corners reads as an open polygon, so `spiralMaxStrokes` returns 0 there and the shape or size is left out.
- **Line style rules on a spiral (FR-016)**: the strokes stay countable only for some styles, so the rule draws no short dash or dots, and no wavy or zigzag beside a stroke width rule. It needs at least three styles left, else the blueprint is rejected, and it never shares a spiral's figure with a rule that counts corners, fixes the shape or shrinks the spiral. Both ends of a two-ended spiral count as strokes, so the same limits hold with one end or two.

## Drawing, as built (T038, T044)

- The ends are drawn only after the blueprint with the plain spiral layer has been accepted, and drawn again up to 10 times. Retrying the ends inside the draft made two ends easier to accept than one where a level accepts few blueprints: on level X the spiral share rose from 17 % to 31 %, 72 % of it two-ended.
- Counted over 3000 blueprints per level (kinds: inner / outer / both, in % of the blueprints with a spiral):

| Level | Spiral before | Spiral after | Inner / outer / both |
|---|---|---|---|
| II | 16.1 % | 16.1 % | 47 / 53 / – |
| III | 35.4 % | 35.4 % | 50 / 50 / – |
| IV | 20.3 % | 20.0 % | 34 / 34 / 32 |
| V | 14.5 % | 13.9 % | 32 / 36 / 32 |
| VI | 18.2 % | 18.1 % | 31 / 35 / 34 |
| VII | 8.8 % | 8.7 % | 37 / 28 / 35 |
| VIII | 8.9 % | 8.9 % | 35 / 30 / 35 |
| IX | 11.4 % | 11.3 % | 33 / 35 / 32 |
| X | 17.2 % | 17.2 % | 37 / 31 / 32 |
