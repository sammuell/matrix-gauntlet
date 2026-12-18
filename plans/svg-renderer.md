# Plan: SVG renderer, with the generator changes it needs

Grilled 2026-12-15/16. All questions decided; nothing implemented yet.

## Goal

Today `generate` prints a scene and the LLM draws it: it copies `shapes.js` into a widget, offsets centers, builds anchors, hatching, sector clips and the "?" by hand (`references/drawing.md`). Every puzzle is redrawn from prose, so drawing errors and token cost land on the LLM.

After this change a program draws the puzzle. `gauntlet.mjs render` reads the puzzle definition `generate` prints and returns plain SVG: one matrix and one SVG per option. The LLM only presents them in the chat: introduction, widget with the SVGs inlined as they are, buttons, `sendPrompt`.

Drawing the puzzles at full size showed that many are illegible today (shapes of 0.5–10 px, black on black, inner figures that cannot be seen). So the generator changes first (part A), then the explanation (part B), then the renderer (part C).

## Overview

| Part | What | Why |
|---|---|---|
| A | Generator: legibility limits, nesting, count on a grid, line style from the pool and as noise, region direction, separations instead of anchors, side as sign in four divisions, spiral from the outer end | the picture must be readable before a program draws it |
| B | Explanation: difficulty total, no guessed reasoning error | user direction |
| C | `render` command, SVG output, skill as presenter only | the goal |
| D | Sector fill features: division, start piece as a rule, direction, pattern | the generator lost what the LLM spec had (added 2026-12-17, not grilled yet) |

Each step is its own commit, test first ([[tdd-clean-code]]).

## Part A: generator

### A.1 Legibility limits in one module

- **`src/legibility.ts` holds every drawing limit** (P4), with the numbers; `docs/drawing.md` keeps the reasons and points to the module:
  - minimum radius: **7 px for every shape** (P6, a triangle at 7 px is about 12 px wide; lowered from 8 on 2026-12-17); dashed and dotted 16, thick dashed 26; wavy and zigzag 26; thick solid 16; heptagon, octagon, sector fill 20;
  - spiral: gaps 6 / 8 px and when 8 applies (decision Q6), maximum strokes per shape (`SPIRAL_MAX_STROKES` moves here from `scene.ts`), allowed line styles (no short dash; dotted only on triangle and square), stroke widths for wavy and zigzag (thin, medium), extent 90 px, inner figure at least 4 px inside the hole radius, triangle hole too small for an inner figure;
  - nesting: outer shapes circle, square, pentagon to octagon; outer figure single, white, size grade 4; inner share 0.6 r (A.2);
  - counted carriers stay solid; confusion limit for options that differ only in shape;
  - counted dots (C7): below 7 px a count element is drawn as a dot, so its shape needs no recognizing (A.3).
- **Every legibility rule explains itself in code** (L1): each limit in `legibility.ts` and each place that applies one (a filter, a fallback such as count dots below 7 px, a forbidden combination) carries a comment saying why it exists, i.e. what would become unreadable without it. Such rules will keep growing; the comment is what keeps them from being removed as arbitrary.
- **Users:** the blueprint (worst-case filters, restricting grades, layouts and values), `scene.ts`, the renderer's shape and spiral code (today's throws in `shapes.ts` read their numbers from here), and a **verifier check `legibility`** (error).
- **Runtime guard** (T1): `generate` runs `legibility` on every draft like every verifier check and draws again on a violation. It needs the scene, so it runs after `drawScene`; `verify` on puzzle files without a scene skips it.
- Size grades in tight places: in regions of separate layers and inner figures, the generator allows only the size grades that reach 7 px, or avoids the layout there. Count is the exception: it never loses grades or layouts but turns into dots (C7–C9); in the whole field the 3×3 count grid keeps shapes at grades 2–4 (grade 2 is 7.9 px, grade 1 is 6 px).

### A.2 Nesting

- **Outer figure: always a single shape in the middle, white, size grade 4** (N1, N2). No placement carrier (`position`, `count`), no fill rule, no black or gray base fill, no size rule or size noise on it. Radius 40.5 px.
- **Inner share 0.6 r** (was 0.45): inner box 48.6 px, gap to the outline about 4 px.
  - one inner shape: 16.6 px at grade 3, 21.9 px at grade 4: dashed and thick fit; 7–8 corners and sectors only at grade 4; wavy never;
  - 2×2 grid inside: 8.3 / 10.9 px at grade 3 / 4;
  - 3×3 grid and ring8 inside: 7.3 px at most, below 8: no `position` on the inner figure.
- **Count in the inner figure: 1–4 on a 2×2 grid** (N3), the one exception to A.3's 3×3 grid; size grade 3–4. The count range depends on where the layer sits, so `kindOf` gets the arrangement (or a separate carrier variant); progressions with ±2 and ±3 drop out there. Placement as in A.3 without dice (N4): fill order or random places.
- A spiral as inner figure is scaled to the inner box (IX/18 drew it at its own fixed size).
- Unchanged: `places`, `symbols`, `sides` (every set operation) never appear in a nesting. A grid with set operations inside an outer figure would need a 3×3 grid there, which never fits: an idea for `ROADMAP.md`, not this plan.

### A.3 Count on a 3×3 grid

- **Every `count` layer sits on the 3×3 grid of its box** (C1); "across" is dropped as a count layout (`bandOf` in `scene.ts`). Place size at least doubles: whole field 15 → 30 px, 45 px region 7.5 → 15 px.
- **Count stays allowed in separate layers** (C7), needed for coupled puzzles. Room there: two regions place 15 px (radius ≤ 6.75), three regions place 10 px (radius ≤ 4.5), below the 7 px minimum. **When a count element would be below 7 px it is a dot**: the shape of a counted element need not be recognized, only counted, so the 7 px minimum does not apply to dots.
- **A dot** (C8): filled circle in the text color, solid, fixed radius = the place's grade-4 radius (6.75 px in two regions, 4.5 px in three); minimum dot radius 3 px (`legibility.ts`). New scene element type `dot` (already a place value in `docs/drawing.md`, not yet in code). A dot layer carries only `count`: no feature bundle, no type, fill, size or line-style rule or noise, no constant line style (A.4). Coupling across layers still works, e.g. dots in one region = corners of the shape in the other.
- **Dots or shapes per layer** (C9): decided in the blueprint by worst case, like the line-style filter (A.4): if any field or option could put a count element below 7 px, the whole layer is dots in every field and option, else shapes everywhere. Never mixed. In the whole field a count layer whose size can reach grade 1 is dots; one at grades 2–4 keeps shapes. The stored definition carries the choice.
- **Range 1–9** (C3): `count` becomes `ordinal(1, 9)`. Candidate pools, verifier results and `test/golden/ruleSets.json` change; rerun corpus and gate.
- **Placement** (C2, C4, C5, C6):
  - I–III: dice patterns (1–6 as on a die, 7 = H shape, 8 = all but the middle, 9 = all nine);
  - from IV: dice or **fill order**, 50/50, drawn once per layer in the blueprint and the same in every field and option. A fill order is one of 8: start corner (top left, top right, bottom left, bottom right) × by row or by column. A fill that starts at a bottom corner adds difficulty 0.5 (`BOTTOM_UP_FILL_DIFFICULTY`, part `fill order`); dice and top-down fill add none;
  - from VI: **random places as a noise kind** `countPlaces` in `NOISE_KINDS`: new random places per field and option (one value per field), checked by the noise check so they form no places rule; difficulty 1 as every noise feature. Picked with about 50% when noise is drawn and a count layer exists.
- The fill order is in the blueprint, so the stored definition carries it, and it reaches `Puzzle` so `puzzleDifficulty` sees it.

### A.4 Line style from the pool, and as noise

- **Without a line-style rule, one style is drawn from the level's pool** (`lineStylesAt()`), the same in every field and option (P1). Today it is always solid.
- **Filtered by the blueprint's worst case** (P2): the blueprint knows layouts, carriers and whether size varies, so it knows the smallest radius any element can reach. Only styles allowed there (A.1) and with every carrier present are drawn; a counted carrier leaves only solid; nothing non-solid fits → solid.
- The style applies to every element of the figure, including every shape on the places of a layout.
- **Difficulty 0.5 for a non-solid constant style** (P5): constant `LINE_STYLE_DIFFICULTY`, part `line style`. Difficulty is typed `number`; this is the first fraction.
- **Line style as a noise kind** (P3): one random style per field and option, shared by its elements; VI+, the level's pool, the same worst-case filter. When drawn, it replaces the constant style.
- Plumbing: the constant style is drawn in `drawScene` today (`drawBaseFigure`, random `seed + 1`). It moves into the blueprint and reaches `Puzzle` (optional field, solid by default, so `verify` and `difficulty` on puzzle files still work).

### A.5 Regions of separate layers

- **Regions get a direction and a position** (R1, R2): direction `topToBottom` or `leftToRight`, 50/50 per puzzle, in the blueprint, no difficulty; position `start`, `middle`, `end` (start is the top or the left region). Replaces `Region` values `top`, `middle`, `bottom` in `scene.ts`; `outer`, `inner`, `whole` stay. Only the box turns (90 × 45 → 45 × 90, 90 × 30 → 30 × 90).
- Glossary entry for `CLAUDE.md`: *region*, the part of a field a separate layer uses, given by the direction of the regions (top to bottom or left to right) and its position (start, middle, end).
- No divider between regions (A.6).

### A.6 Separations instead of anchors

- **No anchor unless a rule needs a separation** (A1). The random anchor pool, `avoid.anchor` and the decorative anchors (circle, square, rays, random lines) go. The separation is derived from the rules:
  - side as sign: the dividing line;
  - set operations that fill empty places (NOT, NOR, XNOR, complement): the places are shown;
  - everything else: only the field frame.
- **Places shown by guide lines or faint dots, 50/50 per puzzle** (A2), in the blueprint, no difficulty. Guide lines are horizontal and vertical lines through the place centers, from the first place to the last (no rays): grid3x3 and ring8 3 + 3 lines, grid2x2 and corners4 2 + 2, edges4 the middle cross. Faint dots: one small gray dot on every place, under the elements.
- **Side as sign in four divisions** (A3), as `docs/rules.md` already says: vertical, horizontal and both diagonals, drawn uniformly per puzzle, in the blueprint. Side as sign has its own layouts of 8 places, 4 on each side in rows parallel to the line (A4, 2026-12-17): `halves8` (horizontal line), `leftRight8` (vertical), `diagonal8` and `antiDiagonal8` (one geometry, mirrored; the line runs from corner to corner of the region, so in a band it is flatter than 45°). The sides carrier holds −4…+4. `halves6` stays a place layout.
- The generator output names the separation (line and its direction, or places with guides or dots) instead of `anchor`.

### A.7 Spiral from the outer end

- **Strokes are counted from the outer end** (S1). The complete spiral is as large as the field holds; stroke 1 is the outermost, build-up adds strokes inward. A field showing strokes 1…n is at full outer size, and the hole is largest with few strokes.
- Two-ends rule: still a fixed sequence of strokes, every field shows a connected piece. If the outer end carries a progression, only a piece that contains stroke 1 has full size. Position and rotation stay the same in every field.
- Touches `spiralGeometry` and `drawSpiral` (numbering reversed, outer size fixed), `docs/drawing.md` "Spiral" (hole radius depends on the innermost stroke shown), `docs/rules.md` "Spiral with two ends", and the hole of an inner figure: the complete spiral has the smallest hole, so an inner figure fits the hole of the most strokes any field or option shows.

### A.8 Pins for every new blueprint choice

- **Every blueprint choice this plan adds gets a pin** (M2), added in the item that adds the choice: `--regions` (direction), `--separation` (lines or dots), `--division` (side as sign), `--fill-order` (dice or one of 8), `--line-style` (constant style); dots follow from the layout (C9) and need none. The preview (C-12b), tests and replays use them.

## Part B: explanation

- **Difficulty total in the explanation** (D1): one line after the layer bullets, e.g. "Difficulty 6", fractions with one decimal (6.5). Parts are not shown. Not in the introduction; the solution block stays private until the answer.
- **No guessed reasoning error** (E1): the explanation of a wrong answer says which layers the chosen option gets correct and, for each miss, the correct value. It never says what the player thought. `solution.options[].missed` keeps only `layer` and `value`; `missedBy()` and what only it uses go. SKILL.md step 2 and the feedback example are rewritten, e.g. "D has the correct dots. The shape is a hexagon instead of a heptagon." The "several letters" case keeps naming the layer where the options differ. Distractors are still built from typical reasoning errors (`docs/options.md`).

## Part C: renderer

### Interface

```powershell
node .claude/skills/matrix-gauntlet/gauntlet.mjs generate --level 3
node .claude/skills/matrix-gauntlet/gauntlet.mjs render
```

- **Separate command** (decision Q1): `generate` stays pure data; `render` reads a puzzle definition. The definition will later be stored in a database, so `render` draws any stored definition, deterministically and without randomness: every visual decision is in the definition.
- **Input:** the `generate` JSON (scene, separation, question). `render <file>` reads a file; `render` without argument reads the last `generate` output, which `generate` also writes next to its state file (`<tmp>/matrix-gauntlet/puzzle.json`, new `puzzleFile` in `Io`). The skill must not redirect output: PowerShell 5.1 `>` writes UTF-16.
- **Output: SVG in stdout and in files** (Q2):
  ```json
  { "matrix": { "file": "…/matrix.svg", "svg": "<svg …>" },
    "options": [ { "letter": "A", "file": "…/option-A.svg", "svg": "<svg …>" }, … ] }
  ```
  The LLM inlines the text without reading files; the files in `<tmp>/matrix-gauntlet/svg/` are for preview and debugging.
- **Format version** (V1): the `generate` output carries `format: 1` from the first part-C commit. `render` and `verify` accept only formats they know and exit 1 with "unknown format N" otherwise; definitions without `format` are rejected (nothing is stored yet). A breaking change raises the number; whether old formats stay readable is decided then. No migration command now.
- **No solution in the output:** `render` ignores `answer` and `solution`; the output depends only on scene, separation and question.
- Exit 0 on success, 1 on unreadable or invalid input, with a message naming the problem.

### SVG content

- **Matrix:** `width="300" height="300"`, 9 fields of 100 px, frame 2.5 px, separation under the elements, elements as the scene gives them. "?" field: frame and a centered "?" drawn as a fixed path in the text color, about 40 px high (Q7): no font dependency, same in every viewer, golden SVGs compare exactly. Hidden field: frame and hatching (`<pattern>`, 45°, 8 px).
- **Option:** `width="100" height="100"`, drawn by the same `drawField` as a matrix field, frame inside, separation included (Q4). No letter: presentation belongs to the LLM.
- **Spiral gap and outer size derived by `render`** (Q6): gap 8 px when any spiral element of the puzzle (field or option) is wavy or zigzag, else 6 px; outer size the largest that fits for that shape and gap. Computed once per puzzle and passed to every spiral. Changing this rule redraws stored puzzles differently; golden SVGs catch an accidental change.
- **Colors:** CSS variables with fallback, e.g. `var(--text-primary, #1f1e1d)`, `var(--surface-1, #fff)`, `var(--border-strong, #888)`: dark mode in the widget, still visible as a file.
- **Ids:** pattern and clip-path ids carry a prefix per SVG (`m-`, `a-`, `b-`, …), so several SVGs in one page don't collide.
- **Size:** numbers to 0.1 px; a size budget for matrix plus options (e.g. 40 KB) in a test, since the LLM pays for every byte it copies. Wavy and zigzag outlines are the risk (200 samples per segment today); fewer samples if the budget fails.
- **Static:** no `<script>`, no `<style>` beyond inline attributes, no external references.

### Presentation stays with the LLM

The LLM builds the widget (Q5): SVGs inlined unchanged, buttons of 100 px with the letter below, at most 4 per row, `sendPrompt("Puzzle N: My answer is X")`. It never edits or scales an SVG and never puts solution data into the widget.

### Code structure (`tools/gauntlet/src/render/`)

`tools/shapes` merges into `tools/gauntlet` (Q3): one package, one build; `legibility.ts` and the shapes in the same package, no import cycle.

| Module | Does |
|---|---|
| `svg.ts` | tiny element model `{ tag, attributes, children }` and serializer (escaping, number format) |
| `shapes.ts` | outline and spiral geometry from `tools/shapes/src/shapes.ts`, DOM-free: returns elements (`outlineOf`, `spiralOf`, `circumcenter`) |
| `sectors.ts` | sector fill: 8 pieces from `circumcenter`, clipped by the outline, dividing lines |
| `separations.ts` | dividing line of side as sign; guide lines or faint dots of a set operation |
| `field.ts` | `drawField(elements, separation, corner)`: separation, then elements, offset by the field corner |
| `matrix.ts` | 3×3 matrix, "?" field, hatched hidden field |
| `renderPuzzle.ts` | `renderPuzzle(definition) → { matrix, options }`, pure |
| `../renderCommand.ts` | CLI: read input, call `renderPuzzle`, write files, print JSON |

## Part D: sector fill features

Added 2026-12-17 after M-01; grilled 2026-12-17 (SF1–SF13).

**Background.** The LLM-drawn skill (`SKILL.md` of `6341f04`, later `references/drawing.md`) described the sector fill as: a closed shape divided from its center into k pieces of equal angle, k = 2–8 independent of the corners (e.g. a pentagon into 6, a teardrop into 2 halves); 0–k pieces black; besides the filled count, three more features that could each carry a rule or be noise: the division k, the start piece (position of the fill), and the pattern (one contiguous arc or spread out, e.g. alternating; two halves left/right as mirroring). The generator built only the filled count (`sectors`, `ordinal(0, 8)`, families unordered, progression, arithmetic) and the start piece as noise (`sectorPosition`, VI+); the division is fixed at 8 (`PIECES` in `render/sectors.ts`), the fill always runs clockwise. `docs/drawing.md` still describes the old spec.

| Feature | LLM spec | Generator today |
|---|---|---|
| filling and unfilling (progression ±) | yes | yes |
| clockwise and counterclockwise | not stated | no, always clockwise |
| constant count, rotating position | yes (start piece as a rule) | no, start piece only as noise |
| filling from any position | yes | only as noise, random per field, VI+ |
| division other than 8 | yes, k = 2–8 | no, fixed 8 |
| pattern (arc, alternating, mirrored halves) | yes | no |

**Proposals:**
- **D.1 Division k** as a scene value (`division`), 2–8; constant per layer, drawn once in the blueprint, `sectors` becomes `ordinal(0, k)`; pin `--sector-pieces` (SF2). k independent of the shape, any 2–8 on any shape, since the shape may change within the layer (SF3). The pieces turn with the shape: piece 0 starts at the shape's top, so a rotation turns outline, dividing lines and fill together (SF4). A sectors layer never varies its rotation, neither by rule nor by noise: the start piece carries every change of position (SF5). On I–III k = corners for a polygon of 3–8 corners whose shape is constant in the layer, else k ∈ {2, 4, 8} (halves, quarters, eighths read by symmetry); from IV any 2–8, k = corners among the draws. With k = corners the dividing lines run through the corners, one triangular piece per edge, and piece 0 starts at the first corner clockwise from the top (SF12). k neither in {2, 4, 8} nor equal to the corners adds part `sector division`, `UNEVEN_DIVISION_DIFFICULTY = 0.5`, so k weighs something once difficulty replaces level gating (SF11). The renderer draws k pieces. `MIN_SECTORS_RADIUS` covers every k, since k = 8 has the narrowest pieces.
- **D.2 Start piece as a carrier** (`sectorStart`, cyclic k): unordered families (constant, Latin, distributeThree) and progression with wrap-around (a fill of constant count that turns), like `position`; step at most ⌊k/2⌋ (at k/2 both ways round are the same picture, one rule); with a start-piece rule the filled count stays 1 … k−1 in every field, since an empty or full shape hides the start (SF7). A sectors layer carries either a count rule (start constant or noise) or a start-piece rule (count constant), never both: the user sees only an arc with two ends, so count and start together always have a twin reading; a bundle with arc-end logic in the verifier is parked (SF8). Level: carrier entry `sectorStart: { progression: { level: 2, group: 'rotation', difficulty: 1 } }`, since a turning fill is a rotation; unordered families keep their own levels (SF9). Noise `sectorPosition` stays for puzzles without that rule.
- **D.3 Fill direction** clockwise or counterclockwise, constant per layer, drawn once in the blueprint (like the fill order of a count, C4), pin `--sector-direction`; not a carrier, since direction alone shows only through a changing count (SF6). Clockwise only on I–III, counterclockwise 50/50 from IV; part `sector direction`, `COUNTERCLOCKWISE_FILL_DIFFICULTY = 0.5`, counted only on a layer with a count rule, where direction shows (SF10). New: not in the LLM spec.
- **D.4 Pattern** arc or spread (alternating; two halves mirrored) as a carrier or constant. **Parked** (SF1): ambiguous to read as a count, needs its own carrier kind, overlaps mirroring.
- **Coupling note** (not a todo; coupling is its own ROADMAP item, level V): filled sectors are a counted value (`docs/rules.md`, "What is counted") and may lead or follow a coupling once coupling is built, e.g. filled pieces = corners of the shape, or = dots in another region. The coupled value stays within 0 … k, so the blueprint draws k at least as large as the leader's largest value.
- **D.5 Docs** `docs/drawing.md` and `docs/rules.md` describe what the generator does.

**Branch** (SF13): Part D stacked on C, branch `sector-fill` from `svg-renderer`; the merge into `main` (G2) waits for Part D, and M-02 runs once D is done.

## Working method

Every item is implemented with TDD and clean code, as `CLAUDE.md` ("Working method") requires: failing `node --test` test first, smallest change to pass, refactor while green; small single-purpose modules, glossary names, no magic numbers (limits only in `legibility.ts`), data in tables and behavior in functions, comments say why, no dead code. An item is done only when its tests pass and nothing it replaced is left behind.

## Todo

**Branches** (G1): the plan and the `CLAUDE.md` change are one commit on `main` first. Then one branch per part, stacked: `generator-legibility` (A) from `main`, `explanation` (B) from A, `svg-renderer` (C) from B. **No merge into `main` until everything works again** (G2): the skill is not patched for A's scene changes in between; the branches merge, in order, after C-15, Part D (`sector-fill`, stacked on C, SF13) and M-02 pass. A is checked by eye only with the real renderer (M-01 after C-12b, decision M1); readability fixes to A found there are commits on `svg-renderer`, each with a fixed-seed fixture.

One item per commit, red test first. Tick the box when the commit is in; `needs` names items that must be done first. Ids stay stable, so commits and sessions can refer to them.

### Part A: generator

- [x] **A-01 Legibility module** — `src/legibility.ts` with every limit of A.1 (radii, spiral, nesting, counted carriers, count dots, confusion), each with a why-comment (L1); one unit test per limit (smallest case that passes, largest that fails).
- [x] **A-02 Legibility guard** — verifier check `legibility` (error) on the scene, run by `generate` after `drawScene`, draft drawn again on a violation; `verify` without a scene skips it. Needs A-01.
  - Split (2026-12-17): wired into `generate`, the guard rejected 239 of 377 of today's puzzles (63%; the 8 px solid minimum hits count across) and the gate failed from VI. So the check lands first, inert without a scene; `generate` runs it once A-03, A-04 and A-07b keep the gate green. The box is ticked with the wiring.
  - Wired (2026-12-17): `generate` draws the scene for every set of options and returns the one the check passed. Base grades now cover each figure's worst shape (sectors and 7–8 corners 20 px, thick 16, the widest style of a line style rule), so the guard rejects nothing in sample runs; gate green.
- [x] **A-03 Size grades by room** — generator allows only grades that reach 7 px in regions of separate layers and inner figures, or avoids the layout; count excepted (dots, A-07b). Needs A-01.
  - 2026-12-17: places fill the region per axis (P7), so a layout whose places line up along a band's long side gains room; the region direction is drawn from those that fit (R3). Fitting square places into a band left side as sign below 7 px in every separate puzzle.
- [x] **A-04 Nesting outer figure** — single, in the middle, white, grade 4; no `position`/`count`, fill rule or size rule/noise on it. Needs A-01.
- [x] **A-05 Nesting inner share** — 0.6 r instead of 0.45; no `position` on the inner figure; inner spiral scaled to the inner box. Needs A-04.
- [x] **A-06 Count on 3×3** — every `count` layer on the 3×3 grid of its box; across dropped (`bandOf`).
- [x] **A-07 Count range 1–9** — `ordinal(1, 9)`; refresh `test/golden/ruleSets.json`, corpus and gate. Needs A-06.
- [x] **A-07b Count dots** — blueprint makes a count layer dots when its worst case is below 7 px (C7, C8, C9); dot layer carries only count; why-comment (L1). Needs A-01, A-06.
- [x] **A-08 Dice patterns** — 1–9 (7 = H, 8 = all but the middle, 9 = all); only placement on I–III. Needs A-06.
- [x] **A-09 Fill orders** — from IV dice or fill 50/50, 8 fill orders, drawn once per layer in the blueprint, reaching `Puzzle`; pin `--fill-order`. Needs A-08.
- [x] **A-10 Bottom-up difficulty** — part `fill order`, `BOTTOM_UP_FILL_DIFFICULTY = 0.5`. Needs A-09.
- [x] **A-11 Random places noise** — noise kind `countPlaces` from VI, about 50% of noise draws with a count layer; noise check guards it. Needs A-06.
- [x] **A-12 Inner count on 2×2** — count 1–4 in the inner figure, grade 3–4, no dice; ±2/±3 progressions dropped there. Needs A-05, A-09, A-11.
- [x] **A-13 Constant line style in the blueprint** — drawn from the level's pool, moved out of `drawScene`, `Puzzle` field (solid by default); pin `--line-style`. Needs A-01.
- [x] **A-14 Worst-case style filter** — blueprint filters the pool by the smallest reachable radius and the carriers; counted carrier → solid. Needs A-13.
- [x] **A-15 Line-style difficulty** — part `line style`, `LINE_STYLE_DIFFICULTY = 0.5` for a non-solid constant style. Needs A-13.
- [x] **A-16 Line-style noise** — noise kind per field from VI, same filter; replaces the constant style when drawn. Needs A-14.
- [x] **A-17 Region direction** — `topToBottom` / `leftToRight` 50/50 in the blueprint; positions `start` / `middle` / `end` replace `top` / `middle` / `bottom`; glossary entry *region* in `CLAUDE.md`; pin `--regions`.
- [x] **A-18 Separations from rules** — anchor pool, `avoid.anchor` and decorative anchors removed; separation derived from the rules and named in the `generate` output instead of `anchor`.
- [x] **A-19 Guide lines or faint dots** — 50/50 per puzzle in the blueprint for set operations that fill empty places; lines through place centers, no rays; pin `--separation`. Needs A-18.
- [x] **A-20 Side as sign in four divisions** — vertical, horizontal, both diagonals; new layouts beside `halves6`; dividing line from A-18; pin `--division`. Needs A-18, A-01.
- [x] **A-21 Spiral from the outer end** — numbering reversed, full outer size; two-ends rule and inner hole follow. Needs A-01.
- [x] **A-22 Docs** — `docs/drawing.md`, `docs/rules.md`, `docs/options.md`, `tools/gauntlet/README.md` match A-01 … A-21.
  - Done (2026-12-17): `docs/options.md` needed no change (Part A changes no option logic); `docs/verification.md` gained the legibility check.

### Part B: explanation

- [x] **B-01 Remove `error`** — `solution.options[].missed` keeps `layer` and `value`; `missedBy()` and what only it uses deleted.
- [x] **B-02 Skill explanation** — SKILL.md step 2: difficulty total line after the layer bullets; wrong answer states correct and missed layers only; new feedback example. Needs B-01.

### Part C: renderer

- [x] **C-01 Merge `tools/shapes`** — geometry to `tools/gauntlet/src/render/shapes.ts`, DOM-free (the two DOM spots return elements); `test/check.js` ported to `node --test`; same path data before and after on all shapes × styles × widths.
- [x] **C-02 SVG serializer** — `render/svg.ts`: element model, escaping, stable attribute order, numbers to 0.1.
- [x] **C-03 Sectors** — `render/sectors.ts`, one test per sector case. Needs C-01, C-02.
- [x] **C-04 Separations drawing** — `render/separations.ts`: dividing line, guide lines, faint dots. Needs C-02, A-18 … A-20.
- [x] **C-05 Field** — `render/field.ts` `drawField(elements, separation, corner)`: element count equals the scene's, offset by corner, separation first. Needs C-01, C-03, C-04.
- [x] **C-06 Matrix** — `render/matrix.ts`: 300 × 300, 9 frames, "?" at `question`, hatching only on the hidden field. Needs C-05.
- [x] **C-07 Spiral gap and outer size** — derived once per puzzle (gap 8 with any wavy or zigzag spiral, else 6). Needs C-01, A-21.
- [x] **C-08 renderPuzzle** — pure `renderPuzzle(definition)`: options in scene order, same output for any `answer`, unique id prefixes, CSS variables with fallback, size budget. Needs C-06, C-07.
- [x] **C-09 puzzle.json** — `generate` writes its output to `puzzleFile` in `Io`.
- [x] **C-09b Format version** — `generate` prints `format: 1`; `render` and `verify` reject missing or unknown formats with exit 1 (V1).
- [x] **C-10 render command** — `renderCommand.ts`: file argument or default file, SVG text and paths in stdout, files in `<tmp>/matrix-gauntlet/svg/`, exit 1 on bad input. Needs C-08, C-09, C-09b.
- [x] **C-11 Golden SVGs** — `scripts/writeGolden.ts` with a fixed seed per level; test compares. Needs C-10.
- [x] **C-12 Preview page** — `scripts/preview.ts`: golden puzzles at full size, light and dark; replaces `tools/shapes/scripts/preview.js`. Needs C-11.
- [x] **C-12b Preview of every plan change** — the preview page (successor of `tools/shapes/preview.html`) gets one section per change of this plan: minimum radii from `legibility.ts` (7 px and per style), count dots in two and three regions, dice patterns 1–9, the 8 fill orders, random count places, nesting (outer grade 4, inner 0.6 r, inner 2×2 count, inner spiral), constant line style and line-style noise, region directions and positions, separations (dividing line in four divisions, guide lines, faint dots), spiral from the outer end incl. two ends, "?" path, hatching, light and dark. Every case is generated: fixed seed plus pins, then `render` (M2). Needs C-12.
- [x] **C-13 Smoke** — `scripts/smoke.js` runs `render` after each `generate`. Needs C-10.
- [x] **C-14 Skill rendering** — SKILL.md "Rendering" runs `render` and inlines the SVGs unchanged; `references/drawing.md` reduced to presentation; `shapes.js` deleted from the skill. Needs C-10.
- [x] **C-15 Clean up** — `tools/shapes` removed, its README notes in `docs/drawing.md`, README command list updated. Needs C-14.

### Part D: sector fill features

- [x] **D-01 Grill Part D** — decide the open questions of Part D and write them into the decision log.
- [x] **D-02 Division k** — scene value `division` 2–8, renderer draws k pieces, pieces turn with the shape, k = corners through the corners. Needs D-01.
- [x] **D-03 Start piece as a carrier** — rules on `sectorStart` (constant, Latin, progression with wrap-around). Needs D-01.
- [x] **D-04 Fill direction** — clockwise / counterclockwise per layer in the blueprint, pin. Needs D-01.
- [ ] **D-05 Pattern** — parked (SF1); not part of Part D.
- [x] **D-06 Docs** — `docs/drawing.md`, `docs/rules.md` match the generator. Needs D-02 … D-05.

### Overlaid layers (M-01 finding, VII/1)

- [x] **O-01 Outlines only** — overlaid elements carry `fill: none` and render as bare outlines; overlay carriers are places and sides, never symbols (O1). Golden VII and X drawn anew.
- [x] **O-02 One look per overlaid layer** — each overlaid layer draws its own pair of shape and size grade (`overlayLooks`), unique among the overlaid layers; no type or size noise on an overlay (O2).
- [x] **O-03 Unique decomposition** — check `decomposition`: drawn options pairwise distinct, no two equal elements on one place of a field or option; the generator draws again on a violation (O3). The old VII/1 scene is a fixture (`test/fixtures/scenes/level-07-seed-1-overlay.json`); golden VII and X drawn anew, both had overlay coincidences.
- [x] **O-04 Docs** — `docs/drawing.md` (overlaid: no fill, one look per layer, no coincidence), `docs/rules.md`, `docs/options.md` and `docs/verification.md` follow O1–O3; `ROADMAP.md`: "Overlay with coincidence" replaced by "Overlaid symbols as two shapes".
- [x] **O-05 Hidden field with an operation** — hidden-field difficulty 6 instead of 3 when any layer has an operation rule (set operation, arithmetic, symbol sum, side as sign): a row with a hidden field gives no example of an operation, since the inverse always fills it, so only one complete example is left; rules within a row still check the partly visible row (HF1).
- [x] **O-06 Constant sum needs the complete line** — rule property `needsCompleteLine` (operations and constant sum; `operation` keeps governing where the "?" may sit): hidden field weighs 6; generator and `hiddenFields` keep the line of the "?" free of the hidden field for those and Distribute Three (`needsVisibleSolutionLine`); `hiddenFields` asks a fully visible line only for `needsCompleteLine` (HF3). `docs/rules.md` "Free axis" names the constant sum; halo test X/18 moved to X/36, which shows a whole-field spiral too (X/18 finds no puzzle in time since HF3).

Generator findings from the preview build (M-01), fixes on this branch:

- [x] **G-01 Spiral strokes by radius** — `spiralMaxStrokes(type, radius, gap)` in `legibility.ts` replaces the fixed `SPIRAL_MAX_STROKES`: the most strokes that leave a hole of at least one gap (`spiralHoleRadius ≥ gap`), at most today's per-shape cap; triangle spirals only at full size (no hole); a spiral layer whose rule needs more strokes than the radius allows avoids that layout or shape. Used by generator, verifier and renderer check. Fixture: level IV seed 4 (pentagon spirals radius 15 with 8–12 strokes) (GF1).
- [x] **G-02 One spiral gap** — the generator checks every spiral with the puzzle's gap, as `render` derives it (GF4).
- [x] **G-03 Diagonal division only in the whole field** — the blueprint draws `diagonal` / `antiDiagonal` only when side as sign has the whole field (single layer or overlaid); in a band the 8 places reach at most 5.3 px (90×45) (GF5).
- [x] **G-04 Count-places noise on dots** — allowed on a dot layer: random places are an arrangement, not a feature of the dot (GF6).
- [x] **G-05 `verify` checks the format** — missing or unknown `format` rejected, exit 1 (V2).
- [x] **G-06 Replay docs** — `tools/gauntlet/README.md`: `generate --seed N` reads the saved history, so a second run can differ; a replay passes a fresh `--state` file (GF9).

### Manual checks

- [x] **M-01** — after C-12b, on the renderer's preview page with golden puzzles and the visual-check seeds: every case of the visual checks (IV/7, VI/2, IX/2, IX/3, IX/7, IX/18, X/7) readable at full size.
  - Findings, each fixed in its own commit: (1) ids repeated across puzzles on one page, so `url(#…)` took another puzzle's clip path and sector fills spilled over their shape (IX/15): ids now carry a hash of the definition. (2) A divided figure with 0 sectors lost its dividing lines, a giveaway among divided fields (IX/15, options C and G): the scene keeps `sectors: 0` on every figure of a sectors layer, and the renderer draws the lines with no piece filled; IX/15 is a golden fixture. (3) Dividing lines vanished on black pieces: a line between two filled pieces is drawn in the surface color, every other line in the text color. (4) Black count lenses merged into a black sector fill (IX/15): an element of a layer drawn on a filled figure of an earlier layer gets `halo` from the generator, and the renderer draws a 1 px halo in the surface color around it (H1; 2 px merged neighboring spiral turns at gap 6); the legibility check rejects a forgotten halo. The preview shows each theme panel in its own document, since a puzzle shown twice repeats its ids.
- [ ] **M-02** — after C-14: one Gauntlet run in the chat, levels I–X, light and dark mode.

## Testing approach

- Determinism, pure functions after the draw, pins and fixed-seed regression fixtures as today (`random.test.ts`, `generate.test.ts`, `test/gate.ts`). Every bug found by a visual check becomes a fixed-seed fixture.
- **Legibility is tested manually:** preview pages at full size, checked by eye. No automated legibility sweep, no exhaustive tables. The `legibility` check is a runtime guard (A.1), tested per limit only.
- **No distribution tests** for the 50/50 choices (dice or fill, fill order, region direction, guide lines or dots, line style). `Random.pick` is trusted; its own tests stay.

## Decisions log

| Id | Decision | Date |
|---|---|---|
| Q1 | separate `render` command; definition later in a database | 2026-12-15 |
| Q6 | spiral gap and outer size derived by `render` | 2026-12-15 |
| P1 | without a line-style rule, one style per puzzle from the pool | 2026-12-16 |
| P5 | non-solid constant line style: difficulty 0.5 | 2026-12-16 |
| P2 | pool filtered by the blueprint's worst case | 2026-12-16 |
| P3 | line-style noise per field | 2026-12-16 |
| S1 | spiral strokes from the outer end, full size | 2026-12-16 |
| C1 | count on a 3×3 grid everywhere | 2026-12-16 |
| C2 | dice I–III, fill order from IV, random places as noise from VI | 2026-12-16 |
| C4 | dice/fill and fill order drawn once per layer | 2026-12-16 |
| C5 | all 8 fill orders; bottom-up adds difficulty | 2026-12-16 |
| C6 | bottom-up fill: 0.5, from IV | 2026-12-16 |
| C3 | count range 1–9 | 2026-12-16 |
| C7 | count allowed in separate layers; below the minimum radius (now 7 px) the count element is a dot | 2026-12-16 |
| C8 | dot: filled, solid, grade-4 radius, min 3 px; dot layer carries only count | 2026-12-16 |
| C9 | dots or shapes per layer, by worst case in the blueprint | 2026-12-16 |
| G1 | one branch per part (A, B, C); plan committed on `main` first | 2026-12-16 |
| G2 | branches stacked A → B → C; no merge into `main` until M-02 passes; skill not patched in between | 2026-12-16 |
| M1 | A checked by eye after C-12 with the real renderer; fixes on the C branch | 2026-12-16 |
| M2 | preview cases generated with pins; a pin for every new blueprint choice | 2026-12-16 |
| Q7 | "?" as a fixed path, not text | 2026-12-16 |
| V1 | definition carries `format: 1`; unknown formats rejected | 2026-12-16 |
| L1 | every legibility rule carries a why-comment in code | 2026-12-16 |
| P6 | 7 px minimum radius for every shape (8 px on 2026-12-16, lowered so side as sign fits the band of a separate layer) | 2026-12-17 |
| P4 | one `legibility.ts` with every limit, used by generator and verifier | 2026-12-16 |
| T1 | `legibility` check stays as a runtime guard | 2026-12-16 |
| N1 | outer figure single, in the middle, white | 2026-12-16 |
| N2 | inner share 0.6 r, outer figure grade 4 | 2026-12-16 |
| N3 | inner count 1–4 on 2×2 | 2026-12-16 |
| N4 | inner count: fill order or random places, no dice | 2026-12-16 |
| A1 | separation only where a rule needs it | 2026-12-16 |
| A2 | guide lines (through place centers, no rays) or faint dots, 50/50 | 2026-12-16 |
| A3 | side as sign in four divisions | 2026-12-16 |
| R1 | regions top to bottom or left to right, 50/50 | 2026-12-16 |
| R2 | names `topToBottom` / `leftToRight`, `start` / `middle` / `end` | 2026-12-16 |
| R3 | region direction drawn from the directions in which every separate layer reaches the minimum radius (`fittingRegions`), before dots and line styles; none fits → draw again | 2026-12-17 |
| P7 | places fill the region per axis: place = min(width / places across, height / places down); diagonal side places lie along the region's corner-to-corner line | 2026-12-17 |
| A4 | side as sign on 8 places, 4 per side, in every division (`halves8`, `leftRight8`, `diagonal8`, `antiDiagonal8`); sides −4…+4 | 2026-12-17 |
| D1 | difficulty total in the explanation | 2026-12-16 |
| E1 | `error` removed; explanation states only correct and missed layers | 2026-12-16 |
| Q2 | SVG in stdout and files | 2026-12-16 |
| Q3 | `tools/shapes` merged into `tools/gauntlet` | 2026-12-16 |
| Q4 | options drawn like a field, separation included | 2026-12-16 |
| Q5 | widget built by the LLM | 2026-12-16 |
| H1 | halo flag set by the generator per layer rule, 1 px wide; legibility check as safety net; budget 64 KB | 2026-12-17 |
| H2 | a spiral drawn on a filled figure gets the halo like any element, 1 px (checked by eye at gap 6) | 2026-12-17 |
| GF1 | spiral strokes capped by radius: most strokes leaving a hole ≥ one gap, at most the per-shape cap; triangle spirals only at full size | 2026-12-17 |
| GF4 | the generator checks every spiral with the puzzle's one gap, as the renderer draws it (8 px when any spiral of the puzzle is wavy or zigzag, else 6 px), not with each spiral's own line style | 2026-12-17 |
| GF5 | diagonal divisions only when side as sign has the whole field; a band layout for diagonals is a later idea | 2026-12-17 |
| GF6 | count-places noise allowed on dot layers | 2026-12-17 |
| GF7 | level X generation time (about 20% of seeds over 10 s): accepted for now | 2026-12-17 |
| GF8 | a whole-field spiral may lie over a nesting (the halo keeps it readable) | 2026-12-17 |
| GF9 | replays depend on the saved history by design; documented, not changed | 2026-12-17 |
| V2 | `verify` also rejects a missing or unknown `format` (C-09b said so; only `render` did) | 2026-12-17 |
| O1 | overlaid layers draw bare outlines with no fill (`fill: none`), not white: a filled shape, or a white one drawn later, would hide what another layer draws on the same place; no fill rule, no fill noise; symbols, which tell their values by fill, are never overlaid, so overlay carriers are places and sides | 2026-12-17 |
| O2 | overlaid layers never share both shape and size: each layer's pair of shape type and size grade is unique among the overlaid layers, any grade allowed, so three overlaid layers stay possible; each element belongs to its layer by its look; coincidence as camouflage dropped; no type or size noise on overlaid layers, which would give every layer the same | 2026-12-17 |
| O3 | verifier checks unique decomposition as safety net: drawn options pairwise distinct, each field and option splits into its layers in one way only; the draft is drawn again on a violation | 2026-12-17 |
| HF1 | hidden field stays allowed with operation rules but weighs 6 instead of 3 (`HIDDEN_FIELD_OPERATION_DIFFICULTY`); difficulty may vary within a level, it is its own measure | 2026-12-17 |
| HF2 | a level's novelty may share its layer with post-processing (e.g. NOR + rotation on VII); stacked novelties only raise difficulty | 2026-12-17 |
| HF3 | a constant sum counts like an operation for the hidden field (weight 6, fully visible line, no other hidden field on the line of the "?") through its own rule property, not the `operation` flag, which keeps allowing the "?" anywhere; Distribute Three keeps the line of the "?" free but weighs 3 | 2026-12-17 |
| SF1 | Part D scope: division k (D.1), start piece as carrier (D.2), fill direction (D.3); pattern (D.4) parked | 2026-12-17 |
| SF2 | division k constant per layer, drawn in the blueprint; not a carrier, not noise (varying k turns counts into fractions); pin `--sector-pieces` | 2026-12-17 |
| SF3 | k independent of the shape: any 2–8 on any shape (type may change within the layer) | 2026-12-17 |
| SF4 | pieces turn with the shape: the fill is part of the shape (replaces "counted from the top of the field") | 2026-12-17 |
| SF5 | rotation never varied on a sectors layer (no rule, no noise); the start piece carries the position | 2026-12-17 |
| SF6 | fill direction constant per layer, drawn in the blueprint; pin `--sector-direction` | 2026-12-17 |
| SF7 | start piece: cyclic k, unordered + progression, step ≤ ⌊k/2⌋; filled count 1 … k−1 while it carries a rule | 2026-12-17 |
| SF8 | no bundle of count rule and start-piece rule in one layer; arc-end bundle parked; verifier needs no combined position | 2026-12-17 |
| SF9 | start-piece progression: level II, group `rotation`, difficulty 1 | 2026-12-17 |
| SF10 | clockwise only on I–III, counterclockwise 50/50 from IV; difficulty 0.5, only on a layer with a count rule | 2026-12-17 |
| SF11 | k ∈ {2, 4, 8} on I–III, any 2–8 from IV; uneven k difficulty 0.5 (amended by SF12) | 2026-12-17 |
| SF12 | k = corners on I–III for a polygon with constant shape in the layer; dividing lines through the corners, piece 0 at the first corner clockwise from the top; k = corners never uneven | 2026-12-17 |
| SF13 | Part D stacked on C (`sector-fill`); merge into `main` and M-02 after Part D | 2026-12-17 |
| SF14 | thin shapes (lens, teardrop) divided into at most 6 pieces: at 7–8 the pieces across a lens's narrow side are slivers; limit in `legibility.ts`, blueprint draws k ≤ 6 for them (I–III: 2 or 4) and for a shape that may change in the layer, legibility check rejects more. Amended 2026-12-18 after the preview at 20 px: first at most 4 | 2026-12-18 |
| SF15 | scene value of the division k is `sectorPieces`, not `division`, which names the dividing line of side as sign | 2026-12-18 |
| SF16 | no halves (k = 2) on a single-layer puzzle: 3 values leave 2 wrong ones, a single layer gives 3 | 2026-12-18 |
| SF17 | level X blueprint attempts 200 → 400: sectors rules without values on any k are now rejected in the blueprint | 2026-12-18 |

## Findings (evidence)

- **Where visual values are decided today:** in the generator. Line styles per level: `lineStylesAt()` in `src/generator/levels.ts` (I–II solid; III–IV + longDash, dotted; V–VI + shortDash, dashDot; VII+ + wavy, zigzag). Without a line-style rule the figure takes `lineStyles[0]` = solid (`drawBaseFigure` in `scene.ts`); no noise kind touches line style. Fill, base shape, stroke width and size grade come from `pools.ts` and `drawBaseFigure`.
- **Spiral gap decided nowhere:** gap and first stroke were left to the drawer; `drawSpiral()` defaults to gap 6 and throws on a wavy spiral at gap 6, and `references/drawing.md` never passes a gap.
- **Minimum radius never enforced:** the table lived only in `docs/drawing.md`. Of 390 generated puzzles (levels I–X, seeds 1–40), 89 (23%) had an element below its minimum radius, on every level from III: sectors < 20 px (40), 7–8 corners < 20 (38), dashed < 16 (14), thick < 16 (5), wavy < 26 (3). Mostly in separate layers with one shape per region (69), inner figures (12), ring8 (5). The table also had no minimum for solid shapes; the sample had shapes of 0.5–2 px.
- **Radii by context** (grades 1–4): whole field single 18–40.5 px; grid2x2, corners4, 2 across 9–20.3; grid3x3, edges4, ring8, 3 across 6–13.5; 4–6 across 3.9–10.1; separate layers with a layout 1.5–10.1; inner figure 0.5–40.5.
- **Visual checks** (fresh state per seed, pages built from today's `shapes.js`): IV/7 circles at 2.6 px read as a dotted line; VI/2 inner lenses at 1.6 px are blobs; IX/3 inner wavy triangle at 3.2 px black on a black outer triangle on ring8: invisible; X/7 heptagon, octagon, hexagon at 10.3 px indistinguishable; IX/2 inner corners progression at 2.4 px inside black lenses: invisible, puzzle unsolvable; IX/18 inner spiral drawn at fixed size over black circles; IX/7 inner type at 3.2 px: a speck.
- **Nesting today:** both figures take only shape-feature carriers (`fitsArrangement` in `blueprint.ts`), so no set operation ever appears in a nesting; but `count` and `position` were allowed on the outer figure, and `innerBox` puts the inner figure only into the first outer shape (`outer[0]`).
- **Room inside an outer figure with the old share 0.45 r:** one solid inner shape at most, and only in a large outer figure; 2×2 reaches 8 px only at outer and inner grade 4; 3×3 never.
- **Anchors today:** drawn at random from 8; only set operations that fill empty places force visible places; nothing forces the line for side as sign, so a sides puzzle could show no dividing line.
- **Side as sign:** `docs/rules.md` describes four divisions; the code had only `halves6` (horizontal).
- **2×2 grid today:** used only by `places` (constant, set operations, inversion, symmetry step) and `symbols` (symbol arithmetic), never in a nesting. `corners4` and `grid2x2` have the same points and differ only in place order.
