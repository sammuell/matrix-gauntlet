# Roadmap

## Families the generator does not draw yet

The generator only draws families that `tools/gauntlet` implements (rule specs in `src/rules/` and a solver). Each item below is one follow-up: solver support and tests, then a rule spec with its axes, and the family joins the draw.

| Family | Level | Needs |
|---|---|---|
| Foreground and background | II | a feature for which shape is in front; rule on swapping it |
| Movement of two elements | IV | two moving elements per layer, each with its own path |
| Spiral with two ends, same direction | IV | inner end and outer end as two features of one spiral; step ±1 |
| Spiral with two ends, step ±2 or different directions | V | the same, with one end by row and the other by column |
| Coupling between features | V | one feature determines another; candidate search over feature pairs |
| Hidden features: intersections, total corners | V | counted attributes derived from the drawn shapes |
| Hidden features: enclosed areas, free line ends | VI | the same |
| Overlaid symbols as two shapes | VII | symbols drawn as two different outline shapes (e.g. triangle = 1, circle = 2) instead of black/white fill, so a symbols layer can be overlaid; distractors for the shape mix-up |
| Different operations per kind of element | VIII | one operation per element kind within one layer |
| Occlusion | IX | an element disappears when it lands on another one |

Nesting and the feature bundle are structures: they need the model and the drawing, not a solver, and are not listed here.

## Shapes

- Add a cross. It shows only 2 distinct rotations in 45° steps, so it is no directional shape: rotation would need its own limit on the steps it may turn.

## Generator

- Raise the gate of levels VII–X (`tools/gauntlet/test/gate.ts`, `pnpm gate`) towards 50 of 50 seeds within 5 s. Causes today: the solver needs seconds on layers with many values (3×3 places, symbols) when two fields of one line are unknown; options cannot always block every easier shortcut; side and symbol values rarely show every case; one step can overrun the deadline.
- The scene does not yet enforce the minimum radius per line style and stroke width (`tools/gauntlet/docs/drawing.md`, "Minimum radius"), and shows side as sign by its net count only, so canceling is not visible.

## Generator code health

Found in a tech-debt review on 2026-12-18. Ordered by priority, (impact + risk) × (6 − effort). Paths are under `tools/gauntlet/src/generator/`.

1. **Typed check dependency.** `generate.ts` keeps `OPTION_INDEPENDENT` as a list of check names; a renamed check silently breaks the retry logic. Give `Check` a field such as `reads: 'matrix' | 'options' | 'scene'`, and run the matrix-only checks once per draft of values instead of on every option attempt.
2. **Pin for the arrangement.** Pinned layers force `separate` or `single` (`blueprint.ts`, `build`), so bundle, nesting and overlay are reached only over many seeds. Add an `--arrangement` pin and replayable tests per structure. The 9 s test "rarely fail: most rules of a family find values" is a distribution test; reconsider it.
3. **Carrier behavior in the catalog.** About 20 comparisons like `carrier === 'count'` across `blueprint.ts` and `scene.ts`, the `applyValue` switch, the lists `OUTER_FIXED`, `OVERLAID_CARRIERS`, `LAYOUT_CARRIERS` and `PLACE_CARRIERS`, and `SPIRAL` and `SPIRAL_CARRIER` defined twice. Move capabilities and an `apply(figure, layer, value)` onto `Carrier`, one carrier per commit.
4. **Room geometry in its own module.** `scene.ts` holds both the scene and the room math the blueprint needs (`legibleBaseGrade`, `smallestRadius`, `spiralStrokesAt`, `figureMates`). Move the room math to `room.ts`.
5. **Count blueprint rejections.** `build` returns `undefined` without a reason, so `GenerateFailure` cannot see why level X needs up to 400 attempts. Make its steps a named list that reports why it rejected, and count those reasons like the failed checks.
6. **Level gating as a table.** `fitsDirection` tests `level === 3`, and `levels.ts` chains `if (level >= N)`. One table per level keeps the gating replaceable. Also move the inline `chance(0.5)` in `draft.ts` (`wideLayerOf`) into a named constant, and the scene stream `seed + 1` in `generate.ts` into a named derivation.
7. **Split `blueprint.ts`** (700 lines) after 4 and 5: choosing layers, fitting steps, assembly. `drawRemaining` repeats the `drawLayers` loop.
8. **Resolve the rule once.** `LayerBlueprint.rule` is a string with family, level, type and difficulty copied beside it; `parseRuleId` and `findRule` run again in `draft.ts`, `withSpiralStrokes` and `fitsPieces`, and the trial draw is written twice. Store the found rule and add one helper that tells whether a rule finds values.
9. **Attempts, not the clock.** `timeLeft()` is checked in all three attempt loops of `generate.ts`, so a slow machine can fail a seed that passes elsewhere. Let the attempt counts set the budget and keep the time limit as an outer cutoff.
10. **Small cleanups.** An import in the middle of `blueprint.ts`, an old doc comment above `clashesWithRotation`, `nominalName` that only forwards to `formatValue`, and the repeated `...(x === undefined ? {} : { x })`.
11. **Shared reasoning module.** `draft.ts` imports helpers of the checks (`alternativesFor`, `easierCandidates`, `plausibleWrongValues`, noise patterns). Move them to a module that checks and generator both use. Low priority.
12. **Feasibility from one sample.** `fitsPieces` and `withSpiralStrokes` judge whether a rule finds values with one trial draw (`TRIAL_SEED = 0`). A rule can pass that draw and still fail on others. Judge on several draws, through the one helper of item 8.
13. **Compatibility rules as a table.** Pairwise rules are if-chains in `fitsArrangement`, the `drawNoise` filter, `clashesWithRotation`, `spiralKeepsFullSize` and `dotsCarryOnlyCount`. Make them a list of named predicates, each with its own test.
14. **One return convention.** Blueprint steps return `undefined`, `null` or throw `DrawError` for "redraw" and "impossible pin". Use one result type (ok, redraw with reason, error). This also serves item 5.
15. **Room geometry computed once.** `baseGradeOf` and `smallestRadius` run again per direction and per layer (`fittingRegions`, `build`). Memoize per attempt and check the effect against the 10 s budget.
16. **Typed failure keys.** `generate.ts` puts stage names (`values`, `options`, `search`) and check names in one failure map. Type the keys so the two cannot mix.
17. **Backlog IDs out of comments.** `SF14`, `GF1`, `D-02`, `R3`, `O1` in source comments rot. Keep the rule in the comment and the ID in the commit or the doc.

Items 12–17 came from a later pass over the same review and are scored the same way.

## Known limits

- `render` without a file reads the shared `<tmp>/matrix-gauntlet/puzzle.json`, which `generate` writes; two Gauntlet chats on one machine at the same time overwrite each other's puzzle. To be solved with the web app and its database, where every puzzle has its own stored definition.
