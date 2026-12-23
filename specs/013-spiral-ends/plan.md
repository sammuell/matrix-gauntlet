# Implementation Plan: Spiral Ends

**Branch**: `013-spiral-ends` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/013-spiral-ends/spec.md`

## Summary

Spirals may change at the outer end, the inner end or both. A spiral layer names its end; two ends are two layers on one figure, so options, distractors, checks and explanations work per end with the existing paths. An end's value is a stroke index; the scene shifts all indices so that the outermost stroke used anywhere is the first stroke of the full-size spiral. Spiral ends get their own difficulty weights, two ends count heavier plus half lighter. Decisions: [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript, run directly by Node 24; bundled for Node 20 with esbuild

**Primary Dependencies**: none at run time

**Storage**: N/A in the generator; the website stores pool records (no schema change)

**Testing**: `node --test`, the generator gate, golden files, preview pages judged by eye

**Target Platform**: CLI (`gauntlet.mjs`) and the SvelteKit website that imports the package

**Project Type**: library and CLI in `tools/gauntlet`, website in `apps/web`

**Performance Goals**: affected levels stay within the work budget and the 10 s cutoff, with no seed stopped by the cutoff

**Constraints**: deterministic per seed and version; legibility limits of the spiral unchanged; at most 3 features

**Scale/Scope**: about a dozen source files in `tools/gauntlet/src`, one new module; no website code

## Constitution Check

*Gate checked before research and again after design: passes, with the one departure under Complexity Tracking.*

| Principle | How the plan meets it |
|---|---|
| I. Test-first | Each step starts with a failing test: contributions, scene and renderer, pins, end draw, count views, difficulty, explanation. |
| II. Clean code | Spiral ends get one module; weights are data; no flag arguments; today's one-end drawing is a case of the general formula, not a second path. |
| III. Glossary | "end", "inner end", "outer end" exist; "two-ended spiral" is added to the glossary first. |
| IV. Program generates, verifier guards | The generator draws everything; the verifier checks each end and the stroke count. |
| V. Fair and legible | Limits unchanged; preview by eye before the variants are drawn (FR-011). |
| VI. Levels are indication | Level gates of the ends are in `generator/levels.ts`; design notes name none. |
| Format | The definition gains `outerStroke` and `DEFINITION_FORMAT` stays 1: one departure, see Complexity Tracking. |
| Determinism and golden files | Seeds with a spiral draw differently (wanted); golden files rewritten with `scripts/writeGolden.ts` after review; `pnpm gate` run. |

## Project Structure

### Documentation (this feature)

```text
specs/013-spiral-ends/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/definition-and-pins.md
├── samples.html          # hand-built samples from clarification, not verified
├── checklists/requirements.md
└── tasks.md              # /speckit-tasks
```

### Source Code (repository root)

```text
tools/gauntlet/
├── src/
│   ├── generator/
│   │   ├── spiralEnds.ts     # new: end kinds, end rules, shared figure, no crossing
│   │   ├── blueprint.ts      # `end`, figures instead of layers
│   │   ├── scene.ts          # index shift → shown piece
│   │   ├── room.ts, fieldGeometry.ts
│   │   ├── pins.ts           # :inner / :outer
│   │   └── solution.ts       # `end` in layer facts
│   ├── rules/axes.ts         # spiral weights
│   ├── difficulty.ts         # lighter end at half
│   ├── derived.ts, checks/   # stroke-count views
│   ├── scene.ts, definition.ts        # `outerStroke`
│   ├── render/shapes.ts, render/field.ts
│   ├── checks/legibility.ts
│   └── explanation/          # end labels and sentences, figure count
├── scripts/preview*.ts       # outer-end and two-ended sections
├── test/
└── docs/rules.md, drawing.md
.claude/skills/matrix-gauntlet/gauntlet.mjs   # rebuilt
CLAUDE.md                                     # glossary row
```

**Structure Decision**: existing layout; one new module `generator/spiralEnds.ts`, so `blueprint.ts` does not grow further.

## Order of work

1. Outer end drawn: element, renderer, legibility, scene, pins, count view (US1).
2. Outer end generated and explained; weights (US1).
3. Preview pages, maintainer accepts by eye (FR-011) before the variants are drawn.
4. Two ends: shared figure, ends that do not cross, count view, difficulty, explanation (US2).
5. End draw in the blueprint (FR-013, FR-014), gate, golden files, docs, build.

Step 5 comes last so that no new variant enters a draw before it is accepted.

## Risks

- **Legibility of a moving outer end**: outer ends one turn apart differ little. The preview decides; shapes or sizes can be left out.
- **Work budget**: a two-ended spiral adds a third feature from level IV. The gate shows it; if seeds fail, restrict two ends to fewer layouts before touching the budget.
- **Room**: many rule pairs of two ends cannot avoid crossing, most on a triangle; the pair is drawn again (research.md R4).

## Complexity Tracking

| Departure | Why | Simpler alternative rejected because |
|---|---|---|
| The definition changes shape without a new format number | Maintainer's decision: the site is not live; all puzzles are erased and generated anew | Format 2 would move every fixture and golden file for no stored puzzle that needs it |

One note on terms: in the code a two-ended spiral is two entries of `layers`, though the glossary counts it as one layer with two features. The entry has always been one feature with one rule; renaming it is not part of this feature.
