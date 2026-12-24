# Implementation Plan: Stroke Figures

**Branch**: `015-stroke-figures` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

Puzzles made of loose straight lines in three layouts: rays, square block, diagonal box. A stroke is a place of a new kind of layout, so set operations reuse the existing rules and solver. Two overlaid layers of stroke figures are new: a field shows only their union, so the verifier reads the given fields every possible way and runs its alternative rules on the union ([research](./research.md)).

## Technical Context

**Language/Version**: TypeScript (strict), Node 24

**Primary Dependencies**: none at run time; esbuild and tsc for the build

**Storage**: pool records as today; no database change

**Testing**: `node --test`, golden files, fixtures, `pnpm gate`, preview pages

**Target Platform**: `gauntlet.mjs` for the skill; the website imports the tools package

**Project Type**: CLI library with a web app

**Performance Goals**: within the existing work budget, no run stopped by the cutoff (SC-004)

**Constraints**: deterministic per seed; no existing check loosened (SC-005)

**Scale/Scope**: 3 layouts, 4 operators, 3 combinations

## Constitution Check

| Principle | Before design | After design |
|---|---|---|
| I. Test-first | pass | pass: each step below starts with its tests |
| II. Clean code | pass | pass: stroke overlay logic in modules of its own, one predicate, figures derived from geometry |
| III. Glossary | pass | pass: `stroke` and `stroke figure` are in `CLAUDE.md`; "figure catalog", "reading" and "union" stay local to their modules |
| IV. Program generates, verifier guards | pass | pass: new rules have solver support and a check; `render` still reads only scene and question; layer matrices only after the answer |
| V. Fair, legible | at risk for overlays | pass by design: readings check, union rules, limits in `legibility.ts`, review by eye |
| VI. Levels an indication | pass | pass: levels only in `levels.ts`, the structure list and the catalog; `strokeOverlay` difficulty is catalog data |

One deviation, see Complexity Tracking. Checks that do not apply to stroke overlays (research §4) are replaced by the same checks on what a player sees: alternative rules and shortcuts on the union.

## Project Structure

### Documentation

```text
specs/015-stroke-figures/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md
├── contracts/definition-and-commands.md
├── examples.md  tasks.md
├── checklists/requirements.md
└── samples.html
```

### Source Code (`tools/gauntlet/src` unless said otherwise)

```text
layouts.ts                    stroke layouts, symmetries from segments
strokeFigures.ts       (new)  figure catalog, overlay predicate, figure draw
generator/carriers.ts         places on stroke layouts, allowed rules
generator/blueprint.ts        single-figure set operations; strokeOverlay draw
generator/strokeOverlay.ts (new)  overlay draw and wrong values
generator/structures.ts       new structure and arrangement
generator/scene.ts            stroke elements, union
render/field.ts               draw a stroke
render/layerMatrices.ts (new) small matrices from the solution block
checks/strokeReadings.ts (new)
checks/uniqueSolution.ts, shortcut.ts, distractors.ts   stroke overlay handling
generator/draft.ts, checks/options.ts, distractors.ts   8 options for one stroke figure
derived.ts                    union view
legibility.ts, difficulty.ts  limits and weight
explanation/                  "lines"; overlay template without value lists
../../../.claude/skills/matrix-gauntlet/SKILL.md   show layer matrices after the answer
../../../apps/web/            layer matrices on the feedback page
```

## Novelty per seed

Added on the author's request: `generator/blueprint.ts` draws the novelty from a stream of its own, so a blueprint drawn again keeps it. Two fallbacks keep a seed from ending without a puzzle: a blueprint that cannot be built within 100 attempts draws among all novelties (some of level X never can), and after 20 blueprints that do not verify `generator/generate.ts` gives the seed's novelty up (some seeds of a changing step).

## Build order

Each step is its own commit and leaves `pnpm test` green.

1. **Layouts and drawing**: stroke layouts, stroke element, renderer, limits, preview page. Check by eye first (FR-005).
2. **Set operations on rays** (User Story 1): candidates, single-figure draw, pins, "lines" in explanations, seeds.
3. **Square block and diagonal box** (User Story 2), example fixtures (SC-001).
4. **Figure catalog and readings check** (User Story 3, verifier first). Measure the rejection rate here, before the generator is built on it.
5. **Overlay draw**: structure, values, options, union scene, difficulty.
6. **Explanation**: stored values, layer matrices, skill, website.
7. **Docs** (`rules.md`, `drawing.md`, `options.md`, `verification.md`), `pnpm build`, `pnpm gate`.

## Risks

- **Rejection rate of overlays** is unknown. If a combination rarely passes, it is dropped or its figures narrowed; that is the author's call.
- **Rays overlays** may not separate by eye (spec edge case): review after step 5.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|---|---|---|
| The definition's shape changes (stroke layouts, `ends`) without a new `format` number (Technical Constraints) | Author decision: nothing is in production, stored puzzles are truncated and regenerated | A new number would mean updating fixtures and golden puzzles for no reader of the old format |
