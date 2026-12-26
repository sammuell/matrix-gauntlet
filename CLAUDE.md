# Matrix Gauntlet

## Agent Communication

Respond terse like smart caveman. All technical substance stay. Only fluff die.

### Rules

Drop: articles (a/an/the), filler (just/really/basically/actually/simply), pleasantries (sure/certainly/of course/happy to), hedging. Fragments OK. Short synonyms (big not extensive, fix not "implement a solution for"). Technical terms exact. Code blocks unchanged. Errors quoted exact.

Pattern: `[thing] [action] [reason]. [next step].`

Not: "Sure! I'd be happy to help you with that. The issue you're experiencing is likely caused by..." Yes: "Bug in auth middleware. Token expiry check use `<` not `<=`. Fix:"

### Auto-Clarity

Drop caveman for: security warnings, irreversible action confirmations, multi-step sequences where fragment order risks misread, user confused. Resume caveman after clear part done.

Example — destructive op:

> **Warning:** This will permanently delete all rows in the `users` table and cannot be undone.
>
> ```sql
> DROP TABLE users;
> ```
>
> Caveman resume. Verify backup exist first.

## Working method

Always implement test-first and keep the code clean.

**TDD.** Every change starts with a failing `node --test` test (red), then the smallest change that makes it pass (green), then refactor while the tests stay green. Pure renames rely on the existing tests and the corpus as the safety net. Run `pnpm test` in `tools/gauntlet` before every commit.

**Clean code.**
- Small, single-purpose modules and functions.
- Names from the glossary below, in American English.
- No magic numbers: named constants, limits in their one home (e.g. `legibility.ts`).
- Data in catalogs and tables, behavior in functions.
- Comments say why, not what.
- No dead code: remove what nothing uses anymore.

## Glossary

Use these terms consistently in the skill, code, comments and tests.

**Spelling.** Use American English everywhere: color, center, gray, recognize, neighboring, parentheses.

**Game**

| Term | Meaning |
|---|---|
| puzzle | one matrix with its options |
| run | one pass through levels I–X |
| level | the difficulty I–X of a puzzle |
| life | 3 per run, shown as ♥ and ♡ |
| introduction | number, level and lives before the graphic |
| explanation | feedback and logic after an answer; on the website made from the solution block by templates |

**Matrix and fields**

| Term | Meaning |
|---|---|
| matrix | the 3×3 arrangement of fields that makes up a puzzle |
| field | one of the 9 positions in the matrix, and the square drawn there; field 1–3 along a row or column |
| field class | A (easiest) to E (hardest), by where the "?" sits |
| solution row | the row or column with the "?" |
| hidden field | the hatched field whose content isn't shown (at most one per puzzle) |
| hatching | how the hidden field is drawn |
| filling | the fill of a shape, its sector fill and the start piece of it; a spiral has none |
| anchor | the unchanging element in every field |
| stroke | a straight line at a fixed place of a field, shown or absent; also one side of a spiral's polygon |
| stroke figure | the strokes a field, or one layer of it, shows together |
| place | a fixed position inside a field, relative to the anchor |
| grid | a 2×2 or 3×3 arrangement of places inside one field, never the matrix |
| across / band | places inside a field are counted "across" ("places across"); dot rows are "bands of dots"; "row" is only for the matrix |
| layout | the set of places a layer uses: `corners4`, `edges4`, `grid2x2`, `grid3x3`, `ring8`, `halves6`; side as sign `halves8`, `leftRight8`, `diagonal8`, `antiDiagonal8` (4 places on each side); stroke layouts `rays`, `squareBlock`, `diagonalBox`, whose places are strokes |
| division | the direction of the dividing line of side as sign: horizontal, vertical, diagonal or anti-diagonal |
| room | the space a layer's figure has in a field at its smallest, which sets its base grade, smallest radius and spiral strokes |
| nesting | a large outer figure with a small inner figure inside |
| outer figure / inner figure | the larger figure and the smaller one inside it, e.g. in a nesting or in the hole of a spiral; a spiral can be the outer figure |
| hole | the empty middle of a spiral |

**Layers and features**

| Term | Meaning |
|---|---|
| layer | an independent part of a field with exactly one rule |
| separate / overlaid | layers in different regions / on the same places |
| region | the part of a field a separate layer uses, given by the direction of the regions (top to bottom or left to right) and its position (start, middle, end) |
| coincidence | equal elements of overlaid layers landing on the same place and looking like one |
| overlap | shapes lying partly on top of each other |
| feature | a property such as type, size, fill or line style |
| carrier | the feature a rule runs on, e.g. count, type, fill, line style, stroke width or start ray |
| feature bundle | one layer carrying several features, each with its own rule |
| ordered scale | a feature whose values have an order, e.g. size, count |
| grade | one value of an ordered scale, e.g. "size has 4 grades"; never called a level |
| wrap-around | positions that continue from the last place to the first |
| ray count | the number of rays a field shows, 0–8; a count carried by rays |
| start ray | the ray at which the rays of a field begin to fill, clockwise or counterclockwise; a rule on it rotates the rays |
| fill order | the fixed sequence in which counted elements appear: a start corner and direction on a grid, a start ray and direction on rays |
| cycle | one full pass around the places of a wrap-around, e.g. "half a cycle"; never "lap" or "turn" |
| turn | one winding of a spiral |
| end | the inner end or the outer end of a spiral, each with its own progression |
| two-ended spiral | a spiral whose outer end and inner end each have their own rule; like a feature bundle, one layer with two features |
| teardrop | the closed shape with one tip, 1 on the corner scale; never "drop" |
| directional shape | a shape whose 8 rotation steps of 45° all look different: teardrop, arrow, dart, triangle; the only shapes a rotation (rule or noise) may use. The triangle is isosceles with a tip of 50°, less plain than that of the others, so its direction is harder to read; polygons with more corners are never directional, even when their rotations differ |
| noise | random features that carry no rule |
| hidden features | counted, not drawn: intersections, total corners, enclosed areas, free line ends |

**Rules**

| Term | Meaning |
|---|---|
| rule toolkit | the set of allowed rules |
| rule level | the first level on which a layer's rule appears |
| rule type | the novelty group that wins a rule's level; after a wrong answer the next puzzle avoids it |
| by row / by column | the direction of a layer's rule |
| step | the change per field in a progression |
| set operation | XOR, AND, OR, NOR, NAND, XNOR, erasure, NOT, implication on places |
| erasure | the set operation that keeps the places of one field, minus those the other field also has; "difference" means a subtraction: of counts, filled sectors, symbol values or side as sign |
| offset | a fixed number from −3 to 3 added to the result of a sum, difference or absolute difference |
| post-processing | a step applied after an operation, e.g. mirroring |
| place-wise form | a line rule that holds group by group, each group being one place of each field; the solver searches it group by group |
| inversion | NOT: color inversion or place complement |
| inverse problem | the "?" on field 1 or 2 of an invertible operation |
| novelty | one entry of a level in "New on each level": a rule or a structure that first appears on that level; never "new thing" |
| structure | a novelty that arranges the layers instead of giving them a rule: second layer, different directions, feature bundle, nesting, third layer |
| arithmetic with symbol values | per place, empty counts 0 and the two symbols 1 and 2, modulo 3; never "computing with symbol values" |
| side as sign | the two sides of a line count as plus and minus |
| occlusion | an element disappears when it lands on another one |
| coupling | one feature determines another |
| build-up and break-down | a figure grows or shrinks stroke by stroke |

**Options and verification**

| Term | Meaning |
|---|---|
| options | the choices A, B, … shown below the matrix |
| solution | the correct content of the "?" field, and the option that shows it |
| correct / wrong | whether an answer, option or value fits the rules; never "right", which also names a side |
| distractor | a wrong option showing a typical reasoning error |
| answer | what the user picks; in the verifier JSON, the index of the correct option |
| option combinations | the 2×4 or 2×2×2 combination of correct and wrong values across the options; not called a matrix |
| reasoning error | the mistake a distractor represents |
| verifier | the checks in `tools/gauntlet`, run by the generator on every draft and by `gauntlet.mjs verify` |
| generator | `gauntlet.mjs generate`: draws a blueprint, field values and options, runs the verifier, draws again until it passes |
| stage | a step of a draft that can fail before any check does: values (none found), options (none found) or search (the verifier's search grows too large); counted beside the failed checks |
| work | the solver's assignments in one run of `generate`, a matrix assignment weighted more than a line assignment; the same for a request on every machine |
| work budget | the most work one run of `generate` may use; set so the slowest seeds stay well within the cutoff |
| cutoff | the time limit that stops a run on a machine far slower than the reference; a safety net, never part of a seed's outcome on a normal machine |
| blueprint | what the generator draws before any value: novelty, arrangement, layers with rule and carrier, "?", hidden field, noise, anchor |
| draft | one draw of field values for a blueprint, shared by its option attempts; the checks of the matrix run once per draft |
| pin | a part of the blueprint fixed from the command line, e.g. `--layer`, for tests and replays |
| scene | the resolved picture `generate` prints: every element of every field and option, with center and radius in px |
| shape, position | how explanations say a place: they name the shape that sits there, else say "shape" or "position", never "place" |
| solution block | the structured facts `generate` prints for the explanation; never shown before the answer |
| template | a fixed sentence for one kind of fact of an explanation, filled from the solution block |
| axis | one dimension of a rule family's variants, e.g. the step of a progression; each value has a level, a difficulty and a novelty group |
| novelty group | the kind of novelty a contribution brings, e.g. a rule family or a structure; the rule type is the group that wins the rule level |
| puzzle feature | a part of the puzzle outside its rules that adds difficulty: field class of the "?", hidden field, noise |
| difficulty | hand-tuned sum of weights of rules (family, axes, carrier, scope) and puzzle features; "easier" means lower difficulty |
| counter-rule | an alternative rule the verifier found that leads to another option |
| shortcut | a lower-level rule that alone leads to the solution |

**Website pool**

| Term | Meaning |
|---|---|
| export | `gauntlet.mjs export`: generates puzzles per level offline and writes one pool record each |
| stock | every puzzle an export produced; the pool is drawn from it |
| pool | the puzzles the website serves; the active pool is the part a run draws from |
| pool record | one puzzle as the website stores it: definition, picking columns, SVGs, and the private answer, blueprint and solution block |
| generator version | the hash of the compiled `gauntlet.mjs` that drew a puzzle; equal version, level and seed give the same puzzle |
| solved matrix | the matrix drawn after the answer: the solution in the "?" field, framed, and the hidden field's content, hatched only along its frame |

**Website**

| Term | Meaning |
|---|---|
| start page | the page at the site's address: the daily puzzles and the run, each with the player's state |
| menu | the button in the top right corner of every page and what it opens: the links to the start page and the privacy page |
| run attempt | an attempt of a run puzzle; it may time out without a selected option being submitted |
| time limit | the time a run puzzle may take, one value per level |
| timeout | a run attempt whose time limit passed without an answer; it costs a life |
| active pool | the puzzles a run draws from: 30 per level since the last pool renewal |
| pool renewal | drawing a new active pool from the stock, automatically each month; never "rotation", which only turns shapes |
| daily puzzle | one of the 4 puzzles everyone gets on one day |
| daily set | the 4 daily puzzles of one day, levels I, III, V and VII, drawn automatically |
| daily play | one player's pass through one daily set; not stored, derived from the attempts |
| player | an anonymous visitor, known only by a random id |
| session | the server-side record behind the cookie that ties a browser to its player |
| attempt | one puzzle served to a player and, once given, the answer |
| rating | a player's optional 1–5 answer to "How much thinking did it take?" for one puzzle, given on the rating step |
| explanation view | the fact that a player unfolded a puzzle's explanation |
| selected option | the option a player tapped but has not yet submitted; nothing is stored before Submit |
| rating step | the page after an answer and before its feedback, where the player may select a grade and write a comment; "See solution" sends both, closes the step and is final, with or without them |
| comment | a player's optional free text about a puzzle or the site, tied to one attempt and written on the rating step or with the feedback, the same text on both; never "feedback", which is what the site shows after the rating step |
| badge | the round ✓ or ✗ on the top right corner of a marked option |

**Easily confused**
- *difficulty* (hand-tuned weight sum, what "easier" means) vs. *description length* (how obvious a rule is, for counter-rules) vs. *level* (where a run is, only an indication of difficulty).
- *work* (solver effort of one run of `generate`) vs. *difficulty* (how hard the puzzle is for the user); *work budget* (deterministic, ends a run the same way everywhere) vs. *cutoff* (time, depends on the machine).
- *matrix* (the whole puzzle, 3×3 fields) vs. *grid* (2×2 or 3×3 places inside one field).
- *field* (a position in the matrix) vs. *place* (a position inside a field).
- *hidden field* (the covered field) vs. *hidden features* (counted properties).
- *inversion* (NOT on colors or places) vs. *inverse problem* (solving for field 1 or 2).
- *solution* (the correct option) vs. *answer* (the user's pick) vs. *explanation* (what follows the answer).
- *correct* (the solution, a value that fits the rule) vs. *right* (only the side, as in "right-hand field").
- *level* (the puzzle level I–X) vs. *grade* (a value of an ordered scale) vs. *step* (the change per field in a progression).
- *inner figure* (a figure inside another figure) vs. *inner end* (the end of a spiral nearest the center).
- *cycle* (one full pass around the places of a wrap-around) vs. *turn* (one winding of a spiral).
- *coincidence* (equal elements of overlaid layers on the same place) vs. *overlap* (shapes lying on top of each other) vs. *occlusion* (the level IX rule: an element disappears under another).
- *row* and *column* (only of the matrix) vs. *places across* and *bands of dots* (inside a field).
- *selected option* (tapped, not yet submitted) vs. *answer* (what the player submitted).
- *comment* (what the player writes) vs. *feedback* (what the site shows after the rating step) vs. *rating* (the 1–5 grade).
- *rating step* (the page where the player rates) vs. *step* (the change per field in a progression).
