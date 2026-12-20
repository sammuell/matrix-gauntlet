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

- Widen the gate of levels VII–X (`tools/gauntlet/test/gate.ts`, `pnpm gate`) from 20 to 50 seeds (`SEEDS_HARD` in `test/gateSeeds.ts`). Since `specs/004-generator-performance` every level gives a puzzle for all of its gate seeds, and levels VII–X for all of seeds 1–50, the slowest in 1.75 s (measured 2026-12-20). The work budget and the limit of one search (`MAX_SEARCH_SHARE`) now bound every run; recalibrate both with `scripts/workRate.ts` when the solver or the checks change.
- The scene does not yet enforce the minimum radius per line style and stroke width (`tools/gauntlet/docs/drawing.md`, "Minimum radius"), and shows side as sign by its net count only, so canceling is not visible.

## Generator code health

Found in a tech-debt review on 2026-12-18. Ordered by priority, (impact + risk) × (6 − effort). Paths are under `tools/gauntlet/src/generator/`.

1. **Pin for the arrangement.** Pinned layers force `separate` or `single` (`blueprint.ts`, `build`), so bundle, nesting and overlay are reached only over many seeds. Add an `--arrangement` pin and replayable tests per structure. The 9 s test "rarely fail: most rules of a family find values" is a distribution test; reconsider it.
2. **Carrier behavior in the catalog.** About 20 comparisons like `carrier === 'count'` across `blueprint.ts` and `scene.ts`, the `applyValue` switch, the lists `OUTER_FIXED`, `OVERLAID_CARRIERS`, `LAYOUT_CARRIERS` and `PLACE_CARRIERS`, and `SPIRAL` (`blueprint.ts`) and `SPIRAL_CARRIER` (`room.ts`) defined twice. Move capabilities and an `apply(figure, layer, value)` onto `Carrier`, one carrier per commit.
3. **Count blueprint rejections.** `build` returns `undefined` without a reason, so `GenerateFailure` cannot see why level X needs up to 400 attempts. Make its steps a named list that reports why it rejected, and count those reasons like the failed checks.
4. **Split `blueprint.ts`** (700 lines) after item 3: choosing layers, fitting steps, assembly. `drawRemaining` repeats the `drawLayers` loop.
5. **Resolve the rule once.** `LayerBlueprint.rule` is a string with family, level, type and difficulty copied beside it; `parseRuleId` and `findRule` run again in `draft.ts`, `withSpiralStrokes` and `fitsPieces`, and the trial draw is written twice. Store the found rule and add one helper that tells whether a rule finds values.
6. **Shared reasoning module.** `draft.ts` imports helpers of the checks (`alternativesFor`, `easierCandidates`, `plausibleWrongValues`, noise patterns). Move them to a module that checks and generator both use. Low priority.
7. **Feasibility from one sample.** `fitsPieces` and `withSpiralStrokes` judge whether a rule finds values with one trial draw (`TRIAL_SEED = 0`). A rule can pass that draw and still fail on others. Judge on several draws, through the one helper of item 5.
8. **Compatibility rules as a table.** Pairwise rules are if-chains in `fitsArrangement`, the `drawNoise` filter, `clashesWithRotation`, `spiralKeepsFullSize` and `dotsCarryOnlyCount`. Make them a list of named predicates, each with its own test.
9. **One return convention.** Blueprint steps return `undefined`, `null` or throw `DrawError` for "redraw" and "impossible pin". Use one result type (ok, redraw with reason, error). This also serves item 3.
10. **Room geometry computed once.** `baseGradeOf` and `smallestRadius` run again per direction and per layer (`fittingRegions`, `build`). Memoize per attempt and check the effect on the gate's running time; it is not solver work, so the work budget does not count it.

The last four items came from a later pass over the same review and are scored the same way. Items 4, 6, 10, 16, 17 and the typing half of item 1 of the review were done in `specs/002-generator-code-health`. The former item 7, attempts instead of the clock, was done in `specs/003-attempts-not-clock`: time sat inside single draws, so a work budget counted from the solver bounds a run, and the time limit is only a cutoff. The former item 1, matrix-dependent checks once per draft, was done in `specs/004-generator-performance`: their findings are kept per draft, and level X gives a puzzle for 17 of the gate's 20 seeds instead of 10.

## Known limits

- `render` without a file reads the shared `<tmp>/matrix-gauntlet/puzzle.json`, which `generate` writes; two Gauntlet chats on one machine at the same time overwrite each other's puzzle. To be solved with the web app and its database, where every puzzle has its own stored definition.
