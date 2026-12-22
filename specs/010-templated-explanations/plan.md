# Implementation Plan: Templated Explanations

**Branch**: `010-templated-explanations` (not created yet; work is on `main`) | **Date**: 2026-12-22 |
**Spec**: [spec.md](./spec.md)

## Summary

The website writes every explanation from the puzzle's solution block with sentence templates, on the server, when
the player unfolds it. The templates live in the generator package; the solution block (version 1) gets the facts
they need and no English prose. Run feedback gets "Show explanation". The hand-written texts and scheduling are
removed ([research.md](research.md)). Nothing is deployed, so the database is purged and nothing old is handled.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24

**Primary Dependencies**: SvelteKit, Drizzle, `matrix-gauntlet-tools` (workspace); no new dependency

**Storage**: MariaDB; one initial setup replaces the migrations

**Testing**: `node --test` in both packages; store contract against the in-memory and Drizzle stores; `pnpm gate`

**Target Platform**: Infomaniak Node.js site; phone and desktop browsers

**Project Type**: web app plus generator library and CLI

**Performance Goals**: an explanation within 1 second of the tap (one row read, string filling)

**Constraints**: the solution block never reaches the browser; every seed keeps its puzzle

**Scale/Scope**: 18 rule families, 15 carriers, 5 arrangements

## Constitution Check

| Principle | Before design | After design |
|---|---|---|
| I. Test-first | pass: each step starts with a failing test | pass |
| II. Clean code | pass: templates are data, filling is behavior; scheduling and its dead code go | pass |
| III. Glossary | needs "template", new "explanation" and "daily set"; "scheduled set" and "automatic set" go | pass, step 1 |
| IV. Program generates | pass: no new rule or draw; `gauntlet.mjs` rebuilt by `pnpm build` | pass |
| V. Fair, legible | pass: nothing of the solution block before the feedback | pass |
| VI. Levels | pass: no level wired into a template | pass |

No violations, so no complexity tracking.

## Project Structure

### Documentation (this feature)

```text
specs/010-templated-explanations/
├── plan.md, research.md, data-model.md, quickstart.md
├── contracts/solution-block.md, explanation-text.md, web-and-commands.md
└── tasks.md            # /speckit-tasks
```

### Source Code

```text
tools/gauntlet/
├── src/generator/solution.ts        # new facts, version 1
├── src/generator/scene.ts           # also returns each layer's figure
├── src/explanation/
│   ├── explanation.ts               # block -> text
│   ├── layerName.ts                 # how a layer is called
│   ├── ruleSentences.ts             # templates per family and set operation
│   ├── words.ts                     # carriers, shapes, fills, directions
│   └── fill.ts                      # placeholders
├── src/index.ts                     # exports explanationOf
├── scripts/previewExplanations.ts   # sample page (story 4)
└── test/explanation/

apps/web/
├── src/lib/server/explanation.ts    # stored puzzle -> text; used by daily and run
├── src/lib/server/logging.ts        # view logging for both
├── src/lib/server/{pageData.ts, run/runPage.ts, daily/todaysSet.ts, store/*, maintain/*}
├── src/routes/run/+page.server.ts, +page.svelte
├── src/lib/components/{Explanation, RunFeedback}.svelte
├── scripts/maintain.ts
└── drizzle/0000_initial.sql     # regenerated; 0000–0002 removed

.claude/skills/matrix-gauntlet/      # SKILL.md reads rule, not description; gauntlet.mjs rebuilt
```

Removed: `maintain/schedule.ts`, `loadExplanations.ts`, `explanationFile.ts` and their tests.

**Structure Decision**: the two existing packages; one new folder, `tools/gauntlet/src/explanation/`.

## Order of work

Each step is its own commit and leaves all tests green.

1. Glossary entries in `CLAUDE.md`.
2. Solution block facts and `version: 1`, refused otherwise on import; `SKILL.md`; rebuild `gauntlet.mjs`.
3. Templates: layer names, one family group at a time, noise, hidden field, difficulty.
4. Daily feedback serves the templated text.
5. Run feedback: action, button, view logging.
6. Remove scheduling and the hand-written texts: commands, store, `todaysSet`, stats, a regenerated initial setup in
   place of migrations 0000–0002, docs, `.gitignore`.
7. Sample page; the maintainer reviews the sentences; fix wording.
8. `ROADMAP.md` and the web README.

The maintainer drops the tables and runs the setup before step 6 is tried out. The big export of the pool comes after step 7.

## Risks

- **A fact missing from the block after the export**: step 7 comes before the export.
- **Sentences for rare combinations read badly**: the sample page covers every family and arrangement, but not every
  combination of them.
- **Uncommitted changes** in `apps/web` (`svelte.config.js`, `tsconfig.json`, a new test) are not part of this
  feature; commit or set them aside before step 1.
