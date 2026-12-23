# Implementation Plan: Visible Fillings

**Branch**: `main` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

Three defects hide a rule from the player. The renderer draws each piece of a divided shape with a third outer point,
so halves get an area. The generator no longer puts two carriers on one figure when the drawing cannot show both
(spiral with a filling, fill with filled sectors). No check rejects puzzles. See [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript (strict), Node 24

**Primary Dependencies**: none at run time

**Storage**: unchanged; the pool is exported again

**Testing**: `node --test`, golden drawings, `pnpm gate`, preview pages by eye

**Target Platform**: the skill's CLI and the web app, both through `tools/gauntlet`

**Project Type**: library and CLI

**Performance Goals**: unchanged work budget

**Constraints**: a seed stays reproducible; golden files change only for the wanted drawing change

**Scale/Scope**: two source changes, a few tests, docs

## Constitution Check

| Principle | Result |
|---|---|
| I. Test-first | pass: each fix starts with a failing test. No verifier fixture, since no verifier check changes |
| II. Clean code | pass: the clash predicates get one small module |
| III. Glossary | pass: add "filling"; "start piece" as in the code and docs |
| IV. Program generates, verifier guards | pass: `render` still reads only `scene` and `question` |
| V. Fair, legible puzzles | pass for the three defects. The verifier still compares facts, so an unknown defect of this kind would reach a player; decided by the user, so that it gets reported |
| VI. Levels are an indication | pass: no level or difficulty change |

Re-checked after design: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/011-visible-fillings/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
└── tasks.md   # by /speckit-tasks
```

No `contracts/`: no interface changes.

### Source Code

```text
tools/gauntlet/
├── src/generator/clashes.ts        # new: clashesWithRotation (moved), hidesFilling
├── src/generator/blueprint.ts      # fitsArrangement uses both
├── src/render/sectors.ts           # piece with a middle point
├── test/clashes.test.ts            # new
├── test/render/sectors.test.ts     # every piece covers its share of the shape
├── test/explanation/sampleCases.test.ts   # halved shape, spiral beside a filled figure
├── scripts/explanationCases.ts     # sample cases after the change
├── test/golden/                    # rewritten drawings
└── docs/drawing.md, docs/rules.md  # which features never share a figure
CLAUDE.md                           # glossary: filling
.claude/skills/matrix-gauntlet/gauntlet.mjs   # rebuilt by pnpm build
```

**Structure Decision**: the existing generator core; the web app needs no change.

## Order of Work

Each step is its own commit, red test first.

1. Halves: test, fix, rewrite goldens.
2. Clashes: test, module, `fitsArrangement`.
3. Sample cases and their test.
4. Docs, glossary, `pnpm build`, `pnpm gate`.

## Complexity Tracking

No violations.
